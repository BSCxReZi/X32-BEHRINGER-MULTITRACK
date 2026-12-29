const P = { gateOn: 0, gateTh: -80, range: 60, gAtt: 0.002, hold: 0.05, gRel: 0.15, compOn: 0, compTh: 0, ratio: 4, attack: 0.008, release: 0.15, makeup: 0, knee: 0, mix: 100, ceiling: 100 }
const toDb = g => 20 * Math.log10(g + 1e-9)
class Dynamics extends AudioWorkletProcessor {
  static get parameterDescriptors() { return Object.entries(P).map(([name, defaultValue]) => ({ name, defaultValue, automationRate: 'k-rate' })) }
  env = 0
  watch = 0
  constructor() {
    super()
    // meter hanya dikirim selama halamannya sedang dilihat
    if (this.port) this.port.onmessage = () => { this.watch = sampleRate / 2 }
  }
  gate = 1
  comp = 1
  held = 0
  count = 0
  peak = 0
  process([input], [output], p) {
    if (!input.length) return true
    const idle = !p.gateOn[0] && !p.compOn[0] && p.ceiling[0] >= 100 && this.watch <= 0
    if (idle) {
      for (let n = 0; n < input.length; n++) output[n].set(input[n])
      return true
    }
    this.watch -= input[0].length
    const v = k => p[k][0], coef = t => Math.exp(-1 / (t * sampleRate))
    const att = coef(v('attack')), rel = coef(v('release')), det = coef(0.03), gAtt = coef(v('gAtt')), gRel = coef(v('gRel'))
    const ceil = 10 ** (v('ceiling') / 20), floor = 10 ** (-v('range') / 20), makeup = v('compOn') ? 10 ** (v('makeup') / 20) : 1
    const wet = v('compOn') ? v('mix') / 100 : 1
    for (let i = 0; i < input[0].length; i++) {
      let peak = 0
      for (const ch of input) peak = Math.max(peak, Math.abs(ch[i]))
      this.peak = Math.max(this.peak, peak)
      this.env = Math.max(peak, this.env * det)
      const db = toDb(this.env)
      if (db >= v('gateTh')) this.held = v('hold') * sampleRate
      else if (this.held > 0) this.held--
      const g = !v('gateOn') || this.held > 0 ? 1 : floor
      this.gate = g + (this.gate - g) * (g > this.gate ? gAtt : gRel)
      const over = db - v('compTh')
      const knee = v('knee'), slope = 1 - 1 / v('ratio')
      const cut = 2 * Math.abs(over) < knee ? slope * (over + knee / 2) ** 2 / (2 * knee) : over > 0 ? slope * over : 0
      const c = v('compOn') ? 10 ** (-cut / 20) : 1
      this.comp = c + (this.comp - c) * (c < this.comp ? att : rel)
      for (let n = 0; n < input.length; n++) output[n][i] = Math.max(-ceil, Math.min(ceil, input[n][i] * this.gate * (1 - wet + wet * this.comp * makeup)))
    }
    if ((this.count += input[0].length) >= 768) {
      if (this.watch > 0) this.port?.postMessage([toDb(this.peak), toDb(this.gate), toDb(this.comp)])
      this.count = this.peak = 0
    }
    return true
  }
}
registerProcessor('dynamics', Dynamics)

// limiter lookahead: gain sudah turun sebelum puncak keluar, tanpa memotong gelombang
const LOOK = 144, CEIL = 0.966 // sekitar 3 ms, -0,3 dB
class Limiter extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'on', defaultValue: 1, automationRate: 'k-rate' }] }
  audio = [new Float32Array(LOOK), new Float32Array(LOOK)]
  target = new Float32Array(LOOK).fill(1)
  smooth = new Float32Array(LOOK).fill(1)
  sum = LOOK
  held = 1
  pos = 0
  process([input], [output], p) {
    const on = p.on[0], release = 1 - Math.exp(-1 / (0.08 * sampleRate))
    for (let i = 0; i < output[0].length; i++) {
      const l = input[0]?.[i] || 0, r = input[1]?.[i] ?? l, peak = Math.max(Math.abs(l), Math.abs(r))
      const at = this.pos, next = (at + 1) % LOOK
      this.audio[0][at] = l; this.audio[1][at] = r
      this.target[at] = on && peak > CEIL ? CEIL / peak : 1
      let min = 1
      for (let k = 0; k < LOOK; k++) if (this.target[k] < min) min = this.target[k]
      this.held = min < this.held ? min : this.held + (min - this.held) * release
      this.sum += this.held - this.smooth[at]
      this.smooth[at] = this.held
      const gain = Math.min(1, this.sum / LOOK)
      output[0][i] = this.audio[0][next] * gain
      if (output[1]) output[1][i] = this.audio[1][next] * gain
      this.pos = next
    }
    return true
  }
}
registerProcessor('limiter', Limiter)
