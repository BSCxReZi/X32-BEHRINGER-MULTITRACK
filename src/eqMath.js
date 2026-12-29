import { hz, eqDb, qVal } from './units.js'
export const TYPES = ['LCUT', 'LSHV', 'PEQ', 'VEQ', 'HSHV', 'HCUT']
const NODE = { LCUT: 'highpass', LSHV: 'lowshelf', PEQ: 'peaking', VEQ: 'peaking', HSHV: 'highshelf', HCUT: 'lowpass' }
export const typeOf = (b, i) => b.t || ['LSHV', 'PEQ', 'PEQ', 'HSHV'][i]
// pengaturan BiquadFilterNode untuk satu band; VEQ: makin besar gain, makin sempit
export function params(b, i) {
  const t = typeOf(b, i), gain = eqDb(b.g), q = qVal(b.q)
  return { type: NODE[t], f: hz(b.f), gain, q: t === 'PEQ' ? q : t === 'VEQ' ? q * (0.5 + Math.abs(gain) / 8) : -3.01 }
}
// respons (dB) memakai rumus yang sama dengan Web Audio, supaya grafik cocok dengan suara
export function response({ type, f, gain, q }, at, fs = 48000) {
  const w = 2 * Math.PI * Math.min(f, fs / 2 - 1) / fs, c = Math.cos(w), s = Math.sin(w), A = 10 ** (gain / 40)
  let b, a
  if (type === 'peaking') { const al = s / (2 * q); b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A] }
  else if (type === 'highpass' || type === 'lowpass') {
    const al = s / (2 * 10 ** (q / 20)), k = type === 'highpass' ? 1 + c : 1 - c
    b = [k / 2, type === 'highpass' ? -k : k, k / 2]; a = [1 + al, -2 * c, 1 - al]
  } else {
    const d = type === 'lowshelf' ? 1 : -1, r = Math.sqrt(2 * A) * s
    b = [A * (A + 1 - d * (A - 1) * c + r), d * 2 * A * (A - 1 - d * (A + 1) * c), A * (A + 1 - d * (A - 1) * c - r)]
    a = [A + 1 + d * (A - 1) * c + r, -d * 2 * (A - 1 + d * (A + 1) * c), A + 1 + d * (A - 1) * c - r]
  }
  const x = 2 * Math.PI * at / fs
  const mag = k => Math.hypot(k[0] + k[1] * Math.cos(x) + k[2] * Math.cos(2 * x), k[1] * Math.sin(x) + k[2] * Math.sin(2 * x))
  return 20 * Math.log10(mag(b) / mag(a) + 1e-9)
}
// [tipe, Hz, dB, Q]
const band = ([t, f, g, q]) => ({ t, f: Math.log(f / 20) / Math.log(1000), g: 0.5 + g / 30, q: Math.log(q / 0.3) / Math.log(10 / 0.3) })
export const EQ_PRESETS = Object.fromEntries(Object.entries({
  'Vokal mantap': [['LCUT', 90, 0, 0.7], ['PEQ', 300, -3, 1.2], ['PEQ', 3200, 3, 1], ['HSHV', 10000, 3, 0.7]],
  'MC / Speech': [['LCUT', 120, 0, 0.7], ['PEQ', 400, -3, 1], ['PEQ', 2500, 4, 0.9], ['HSHV', 8000, 1, 0.7]],
  'Musik punch': [['LSHV', 90, 4, 0.7], ['PEQ', 350, -2, 1], ['PEQ', 3000, 1, 0.8], ['HSHV', 9000, 3, 0.7]],
  Krenyes: [['LSHV', 100, 1, 0.7], ['PEQ', 350, -3, 1], ['PEQ', 3500, 2, 0.8], ['HSHV', 9000, 4, 0.7]],
  Flat: [['LSHV', 100, 0, 0.9], ['PEQ', 320, 0, 0.9], ['PEQ', 2500, 0, 0.9], ['HSHV', 7000, 0, 0.9]],
}).map(([k, v]) => [k, v.map(band)]))
