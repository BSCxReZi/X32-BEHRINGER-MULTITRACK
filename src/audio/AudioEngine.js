import { useMixer } from '../store/mixerStore.js'
import { db, gainDb, lowCutHz, hz, eqDb, qVal } from '../units.js'
import { params } from '../eqMath.js'
import { GATE, COMP, val } from '../dynParams.js'
const amp = d => 10 ** (d / 20)
const faderAmp = c => (c.mute || c.fader <= 0 ? 0 : amp(db(c.fader)))
let ctx, bus
const strips = {}
const smooth = (param, v) => param.setTargetAtTime(v, ctx.currentTime, 0.015)
const analyser = () => { const a = ctx.createAnalyser(); a.fftSize = 1024; a.smoothingTimeConstant = 0.4; return a }
const chain = (...n) => n.reduce((a, b) => (a.connect(b), b))

let ready
const dynamics = () => {
  const node = new AudioWorkletNode(ctx, 'dynamics')
  node.port.onmessage = e => { node.state = { in: e.data[0], gate: e.data[1], comp: e.data[2], at: performance.now() } }
  return node
}
const idle = { in: -Infinity, gate: 0, comp: 0 }
export function dynState(id) {
  const node = strips[id]?.dyn
  node?.port.postMessage(1)
  const d = node?.state
  return d && performance.now() - d.at < 250 ? d : idle
}
const par = (node, name, v) => smooth(node.parameters.get(name), v)
async function setup() {
  ctx = new AudioContext({ latencyHint: +useMixer.getState().setup.buf || 0.03 })
  await ctx.audioWorklet.addModule('/dynamics-worklet.js')
  const sum = ctx.createGain(), split = ctx.createChannelSplitter(2), limiter = new AudioWorkletNode(ctx, 'limiter', { outputChannelCount: [2] })
  const solo = ctx.createGain(), mainOut = ctx.createGain(), soloOut = ctx.createGain(), out = ctx.createGain()
  const L = analyser(), R = analyser()
  const outDelay = ctx.createDelay(0.5)
  bus = { outDelay, outFrom: limiter, sum, solo, mainOut, soloOut, out, L, R, limiter }
  chain(limiter, mainOut, out, outDelay, ctx.destination)
  chain(solo, soloOut, out)
  limiter.connect(split); split.connect(L, 0); split.connect(R, 1)
  strips.main = Object.assign(makeStrip(limiter), { source: true })
  sum.connect(strips.main.input)
  // BUS 13 = reverb, BUS 14 = delay
  const reverb = ctx.createConvolver(), revOut = ctx.createGain()
  const delay = ctx.createDelay(2), fb = ctx.createGain(), dlyOut = ctx.createGain()
  chain(reverb, revOut, sum); chain(delay, dlyOut, sum); const damp = ctx.createBiquadFilter(), thin = ctx.createBiquadFilter()
  damp.type = 'lowpass'; damp.frequency.value = 4500; damp.Q.value = -3.01
  thin.type = 'highpass'; thin.frequency.value = 150; thin.Q.value = -3.01
  chain(delay, damp, thin, fb, delay)
  Object.assign(bus, { reverb, revOut, delay, fb, dlyOut })
  for (let i = 1; i <= 16; i++) strips['bus' + i] = Object.assign(makeStrip(i === 13 ? reverb : i === 14 ? delay : sum), { source: true })
  const phSolo = ctx.createGain(), phMain = ctx.createGain(), phones = ctx.createGain(), phDest = ctx.createMediaStreamDestination()
  phones.gain.value = 0
  chain(solo, phSolo, phones, phDest); chain(limiter, phMain, phones)
  Object.assign(bus, { phSolo, phMain, phones, phDest })
  useMixer.subscribe(apply)
  apply()
}
async function init() {
  await (ready ||= setup())
  await ctx.resume()
}
// ruang buatan: pre-delay 20 ms, peluruhan eksponensial, nada tinggi makin redup
function makeImpulse(seconds) {
  const rate = ctx.sampleRate, pre = Math.round(rate * 0.02)
  const b = ctx.createBuffer(2, pre + Math.ceil(rate * seconds), rate)
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c)
    let low = 0
    for (let i = pre; i < d.length; i++) {
      const t = (i - pre) / (d.length - pre)
      low += (Math.random() * 2 - 1 - low) * (0.75 - 0.6 * t)
      d[i] = low * Math.exp(-6.9 * t) * Math.min(1, (i - pre) / (rate * 0.005))
    }
  }
  return b
}
function makeStrip(dest) {
  const delay = ctx.createDelay(0.5), hpf2 = ctx.createBiquadFilter()
  hpf2.type = 'allpass'; hpf2.Q.value = 2.32
  const input = ctx.createGain(), hpf = ctx.createBiquadFilter(), lpf = ctx.createBiquadFilter(), meter = analyser()
  const eq = ['lowshelf', 'peaking', 'peaking', 'highshelf'].map(type => Object.assign(ctx.createBiquadFilter(), { type }))
  const dyn = dynamics(), solo = ctx.createGain(), fader = ctx.createGain(), pan = ctx.createStereoPanner()
  hpf.type = 'highpass'; hpf.Q.value = -3.01; lpf.type = 'lowpass'; lpf.Q.value = -3.01
  solo.gain.value = 0; fader.gain.value = 0
  chain(input, meter)
  const dry = chain(input, delay, hpf, hpf2, lpf, dyn, ...eq), last = ctx.createGain()
  dry.connect(last)
  const post = analyser()
  chain(last, post)
  chain(last, solo, bus.solo)
  const lr = ctx.createGain()
  chain(last, fader, pan, lr, dest)
  return { dry, hpf2, delay, tap: last, post, lr, input, hpf, lpf, dyn, eq, meter, solo, fader, pan }
}
// exciter: nada tinggi diberi harmonik baru lalu dicampur paralel dengan suara asli
function makeExciter(from, to) {
  const hp = ctx.createBiquadFilter(), shaper = ctx.createWaveShaper(), gain = ctx.createGain()
  hp.type = 'highpass'; hp.frequency.value = 4000; hp.Q.value = -3.01
  shaper.curve = Float32Array.from({ length: 2048 }, (_, i) => Math.tanh(4 * (i / 1023.5 - 1)) / 2)
  shaper.oversample = '4x'
  gain.gain.value = 0
  chain(from, hp, shaper, gain, to)
  return { hp, gain }
}
// dentuman: bass disaring, diberi harmonik (supaya terasa juga di speaker kecil), dicampur paralel
function makeBass(from, to) {
  const lp = ctx.createBiquadFilter(), shaper = ctx.createWaveShaper(), hp = ctx.createBiquadFilter(), gain = ctx.createGain()
  lp.type = 'lowpass'; lp.frequency.value = 90; lp.Q.value = -3.01
  hp.type = 'highpass'; hp.frequency.value = 35; hp.Q.value = -3.01
  shaper.curve = Float32Array.from({ length: 2048 }, (_, i) => Math.tanh(2.5 * (i / 1023.5 - 1)) / 1.6)
  shaper.oversample = '2x'
  gain.gain.value = 0
  chain(from, lp, shaper, hp, gain, to)
  return { lp, gain }
}
function makeSends(fader) {
  return Array.from({ length: 16 }, (_, i) => {
    const g = ctx.createGain()
    g.gain.value = 0
    chain(fader, g, strips['bus' + (i + 1)].input)
    return g
  })
}
let revTime
function apply() {
  const s = useMixer.getState()
  let anySolo = false
  for (const [id, n] of Object.entries(strips)) {
    const c = s.ch[id]
    smooth(n.input.gain, amp(gainDb(c.gain)) * (c.phase ? -1 : 1))
    smooth(n.hpf.frequency, c.lowcut ? lowCutHz(c.lowcut) : 10)
    smooth(n.lpf.frequency, c.highcut < 1 ? Math.min(hz(c.highcut), ctx.sampleRate / 2) : ctx.sampleRate / 2)
    par(n.dyn, 'gateOn', +c.gateOn); par(n.dyn, 'gateTh', c.gate * 80 - 80)
    par(n.dyn, 'compOn', +c.compOn); par(n.dyn, 'compTh', -c.comp * 60)
    for (const p of [...GATE, ...COMP]) par(n.dyn, p[0], val(c, p) / (p[5] === 'ms' ? 1000 : 1))
    n.eq.forEach((node, i) => {
      const p = params(c.eq[i], i)
      node.type = p.type
      smooth(node.frequency, p.f); smooth(node.Q, p.q); smooth(node.gain, p.gain)
      if (!c.eqOn) { node.type = 'peaking'; smooth(node.gain, 0) }
    })
    const steep = c.slope === 24 && c.lowcut > 0
    smooth(n.hpf.Q, steep ? -5.33 : -3.01)
    smooth(n.hpf2.frequency, steep ? lowCutHz(c.lowcut) : 1)
    n.hpf2.type = steep ? 'highpass' : 'allpass'
    const dca = c.dca ? faderAmp(s.ch['dca' + c.dca]) : 1
    smooth(n.fader.gain, c.mg && s.muteOn[c.mg - 1] ? 0 : faderAmp(c) * dca)
    smooth(n.pan.pan, c.pan * 2 - 1)
    smooth(n.lr.gain, c.lr === false ? 0 : 1)
    smooth(n.delay.delayTime, (c.delay || 0) / 1000)
    if (c.crisp > 0 && !n.ex) n.ex = makeExciter(n.dry, n.tap)
    if (c.boom > 0 && !n.bass) n.bass = makeBass(n.dry, n.tap)
    if (n.bass) { smooth(n.bass.gain.gain, (c.boom || 0) * 1.2); smooth(n.bass.lp.frequency, c.boomHz || 90) }
    if (n.ex) { smooth(n.ex.gain.gain, c.crisp || 0); smooth(n.ex.hp.frequency, c.crispHz || 4000) }
    n.sends?.forEach((g, i) => {
      const pre = !!s.ch['bus' + (i + 1)].pre
      if (pre === !!g.pre) return
      ;(g.pre ? n.tap : n.fader).disconnect(g)
      ;(pre ? n.tap : n.fader).connect(g)
      g.pre = pre
    })
    smooth(n.solo.gain, c.solo ? 1 : 0)
    n.sends?.forEach((g, i) => smooth(g.gain, c.send[i] > 0 ? amp(db(c.send[i])) : 0))
    anySolo ||= c.solo
  }
  const picked = strips[s.outSrc] && s.outSrc !== 'main' ? strips[s.outSrc][s.outTap === 'pre' ? 'tap' : 'fader'] : bus.limiter
  if (picked !== bus.outFrom) {
    bus.outFrom.disconnect(bus.mainOut)
    picked.connect(bus.mainOut)
    bus.outFrom = picked
  }
  smooth(bus.outDelay.delayTime, s.outDelay / 1000)
  const { fx } = s, lim = bus.limiter
  if (revTime !== fx.time) { revTime = fx.time; bus.reverb.buffer = makeImpulse(0.3 + fx.time * 4.7) }
  smooth(bus.revOut.gain, fx.rev)
  smooth(bus.delay.delayTime, 0.05 + fx.dtime * 0.95)
  smooth(bus.fb.gain, fx.fb * 0.85)
  smooth(bus.dlyOut.gain, fx.dly)
  par(lim, 'on', +s.limiter)
  // dengan headphone terpisah, speaker tetap mengeluarkan Main saat SOLO ditekan
  const cue = anySolo && !s.phonesOn
  smooth(bus.mainOut.gain, cue ? 0 : 1)
  smooth(bus.soloOut.gain, cue ? s.phones * 2 : 0)
  smooth(bus.phones.gain, s.phonesOn ? s.phones * 2 : 0)
  smooth(bus.phSolo.gain, anySolo ? 1 : 0)
  smooth(bus.phMain.gain, anySolo ? 0 : 1)
  smooth(bus.out.gain, s.monitor * 2 * (s.dim ? 0.1 : 1))
  bus.out.channelCountMode = 'explicit'
  bus.out.channelCount = s.mono ? 1 : 2
  for (const t of Object.values(talks)) smooth(t.gain.gain, s.talk * 2)
}
export function disconnect(id) {
  const n = strips[id]
  if (!n?.source) return
  n.stop(); n.source.disconnect(); n.source = null
  const { [id]: _, ...sources } = useMixer.getState().sources
  useMixer.getState().set({ sources })
}
function attach(id, source, name, stop) {
  disconnect(id)
  const n = (strips[id] ||= makeStrip(bus.sum))
  n.sends ||= makeSends(n.fader)
  source.connect(n.input)
  Object.assign(n, { source, stop, mic: false })
  useMixer.getState().set({ sources: { ...useMixer.getState().sources, [id]: name } })
  apply()
}
function attachStream(id, stream, name) {
  // mute dulu agar tidak terjadi feedback
  useMixer.getState().update(id, { mute: true })
  attach(id, ctx.createMediaStreamSource(stream), name, () => stream.getTracks().forEach(t => t.stop()))
  stream.getAudioTracks()[0].onended = () => disconnect(id)
}
const raw = { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
const micOptions = () => { const { echo, noise, agc } = useMixer.getState().setup; return { echoCancellation: echo, noiseSuppression: noise, autoGainControl: agc } }
export async function addMic(id, deviceId) {
  await init()
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { ...micOptions(), latency: 0, ...(deviceId && { deviceId: { exact: deviceId } }) } })
  attachStream(id, stream, stream.getAudioTracks()[0].label || 'Mic')
  strips[id].mic = true
}
export async function addSystem(id) {
  await init()
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { ...raw, suppressLocalAudioPlayback: true } })
  if (!stream.getAudioTracks().length) { stream.getTracks().forEach(t => t.stop()); throw new Error('Tidak ada audio. Pilih tab browser dan centang "Bagikan audio tab".') }
  attachStream(id, stream, 'Audio sistem')
}
export async function addFile(id, file) {
  await init()
  const source = ctx.createBufferSource()
  source.buffer = await ctx.decodeAudioData(await file.arrayBuffer())
  source.loop = true
  attach(id, source, file.name, () => source.stop())
  source.start()
}
export async function setOutput(deviceId) {
  await init()
  await ctx.setSinkId(deviceId)
}
const buf = new Float32Array(1024)
export function level(id, side) {
  // 'mic' = level tertinggi dari semua channel yang memakai mic (sebelum fader/mute)
  if (id === 'mic') return Math.max(-Infinity, ...Object.keys(strips).filter(k => strips[k].mic && strips[k].source).map(k => level(k)))
  const a = id === 'main' ? bus?.[side] : strips[id]?.source && strips[id].meter
  if (!a) return -Infinity
  a.getFloatTimeDomainData(buf)
  let peak = 0
  for (const v of buf) peak = Math.max(peak, Math.abs(v))
  return 20 * Math.log10(peak)
}
export function spectrum(id) {
  if (!bus) return null
  const a = id ? strips[id]?.post : bus.L
  if (!a) return null
  const data = new Float32Array(a.frequencyBinCount)
  a.getFloatFrequencyData(data)
  return { data, binHz: ctx.sampleRate / a.fftSize }
}
export async function startRecording() {
  await init()
  const dest = ctx.createMediaStreamDestination(), recorder = new MediaRecorder(dest.stream), parts = []
  bus.limiter.connect(dest)
  recorder.ondataavailable = e => parts.push(e.data)
  recorder.start()
  return {
    stop: () => new Promise(resolve => {
      recorder.onstop = () => {
        bus.limiter.disconnect(dest)
        const type = recorder.mimeType, ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'
        resolve({ url: URL.createObjectURL(new Blob(parts, { type })), name: `x32-mix-${Date.now()}.${ext}` })
      }
      recorder.stop()
    }),
  }
}
const talks = {}
export async function setTalk(key, on) {
  await init()
  if (on) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const source = ctx.createMediaStreamSource(stream), gain = ctx.createGain()
    gain.gain.value = useMixer.getState().talk * 2
    chain(source, gain, key === 'talkA' ? strips.main.input : bus.out)
    talks[key] = { stream, source, gain }
  } else if (talks[key]) {
    talks[key].stream.getTracks().forEach(t => t.stop())
    talks[key].source.disconnect(); talks[key].gain.disconnect()
    delete talks[key]
  }
  useMixer.getState().set({ [key]: on })
}
const elements = new WeakMap()
export async function connectElement(id, element) {
  await init()
  if (!elements.has(element)) elements.set(element, ctx.createMediaElementSource(element))
  attach(id, elements.get(element), 'Pemutar', () => element.pause())
}
const headphone = new Audio()
export async function setPhones(deviceId) {
  await init()
  if (deviceId) {
    headphone.srcObject = bus.phDest.stream
    await headphone.setSinkId(deviceId)
    await headphone.play()
  } else headphone.pause()
  useMixer.getState().set({ phonesOn: !!deviceId })
}
export const audioInfo = () => ctx && { state: ctx.state === 'running' ? 'aktif' : ctx.state, rate: ctx.sampleRate, latency: Math.round((ctx.baseLatency + (ctx.outputLatency || 0)) * 1000) }
let tone
function noise(pink) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    if (!pink) { d[i] = w; continue }
    // filter pink noise (Paul Kellet, versi ringkas)
    b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913
    d[i] = (b0 + b1 + b2 + w * 0.1848) / 4
  }
  return Object.assign(ctx.createBufferSource(), { buffer: b, loop: true })
}
export async function setOscillator(osc) {
  useMixer.getState().set({ osc })
  await init()
  const now = useMixer.getState().osc
  const key = now.on && `${now.type}:${now.dest}`
  if (tone && tone.key !== key) { tone.source.stop(); tone.gain.disconnect(); tone = null }
  if (!key) return
  if (!tone) {
    const source = now.type === 'sine' ? ctx.createOscillator() : noise(now.type === 'pink'), gain = ctx.createGain()
    gain.gain.value = 0
    chain(source, gain, now.dest === 'main' ? strips.main.input : bus.out)
    source.start()
    tone = { key, source, gain }
  }
  if (now.type === 'sine') smooth(tone.source.frequency, now.freq)
  smooth(tone.gain.gain, amp(now.db))
}
