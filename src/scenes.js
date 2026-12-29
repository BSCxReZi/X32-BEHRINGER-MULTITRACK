import { useMixer, defaults } from './store/mixerStore.js'
const KEY = 'x32-scenes'
export const snapshot = () => { const { ch, fx, limiter, monitor, phones, muteOn } = useMixer.getState(); return { ch, fx, limiter, monitor, phones, muteOn } }
export const listScenes = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
export const writeScenes = all => localStorage.setItem(KEY, JSON.stringify(all))
export function applyScene(data) {
  if (!data?.ch) throw new Error('File scene tidak valid')
  const s = useMixer.getState()
  const ch = Object.fromEntries(Object.entries(defaults.ch).map(([id, d]) => [id, { ...d, ...data.ch[id] }]))
  // channel yang sedang punya input mempertahankan status mute agar tidak feedback
  for (const id of Object.keys(s.sources)) ch[id].mute = s.ch[id].mute
  s.set({ ...defaults, ...data, ch })
}
const eq = (...g) => [[0.23, 0], [0.4, 1], [0.7, 2], [0.85, 3]].map(([f, i]) => ({ f, g: 0.5 + g[i] / 30, q: 0.3 }))
// [low cut, comp (0..1 = 0..-60 dB), gate, gain EQ low/lomid/himid/high dalam dB]
export const PRESETS = {
  Vocal: [0.54, 0.3, 0.25, eq(-2, -3, 3, 2)],
  Music: [0, 0.15, 0, eq(2, -1, 1, 2)],
  Speech: [0.6, 0.35, 0.3, eq(-4, -2, 4, 0)],
  Broadcast: [0.46, 0.4, 0.25, eq(1, -3, 2, 3)],
  'Live Performance': [0.5, 0.25, 0.3, eq(0, -3, 2, 1)],
}
export function applyPreset(id, name) {
  const [lowcut, comp, gate, bands] = PRESETS[name]
  useMixer.getState().update(id, { lowcut, comp, gate, eq: bands, eqOn: true, compOn: comp > 0, gateOn: gate > 0 })
}
