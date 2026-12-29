import { create } from 'zustand'
export const BANDS = ['low', 'lomid', 'himid', 'high']
const strip = (id, label, name, color) => ({ id, label, name, color, fader: 0.75, mute: false, solo: false,
  gain: 1 / 6, lowcut: 0, highcut: 1, gate: 0, comp: 0, pan: 0.5, send: Array(16).fill(0),
  eq: [0.2, 0.4, 0.65, 0.82].map(f => ({ f, g: 0.5, q: 0.3 })),
  dca: 0, mg: 0, v48: false, phase: false, link: false, gateOn: false, compOn: false, eqOn: true })
const make = (prefix, n, label, color) => Array.from({ length: n }, (_, i) =>
  strip(prefix + (i + 1), label(i), '', color))
const all = [
  ...make('ch', 32, i => `CH ${i + 1}`, '#1f6fd6'),
  ...make('aux', 16, i => i < 8 ? `AUX ${i + 1}` : `FX ${i - 7}`, '#1f9d55'),
  ...make('bus', 16, i => `BUS ${i + 1}`, '#178f96'),
  ...make('dca', 8, i => `DCA ${i + 1}`, '#6a35b8'),
  strip('main', 'MAIN', 'LR', '#1f6fd6')]
all.find(c => c.id === 'bus13').name = 'Reverb'
all.find(c => c.id === 'bus14').name = 'Delay'
const setupDefaults = { name: '', bright: 1, buf: '0.03', echo: false, noise: false, agc: false }
const loadSetup = () => { try { return { ...setupDefaults, ...JSON.parse(localStorage.getItem('x32-setup')) } } catch { return setupDefaults } }
export const useMixer = create(set => ({
  muteOn: Array(6).fill(false),
  ch: Object.fromEntries(all.map(c => [c.id, c])),
  sources: {}, cmp: '', osc: { on: false, type: 'pink', dest: 'main', db: -30, freq: 1000 }, setup: loadSetup(), phonesOn: false, outSrc: 'main', outTap: 'post', outDelay: 0, sof: false, mono: false, dim: false, talk: 0.5, group: 'dca', limiter: true, fx: { time: 0.35, rev: 0.7, dtime: 0.3, fb: 0.35, dly: 0.7 }, sel: 'ch1', layer: 'ch1', band: 0, bank: 0, page: 'HOME', talkA: false, talkB: false, phones: 0.5, monitor: 0.5,
  set: patch => set(patch),
  update: (id, patch) => set(s => {
    const ch = { ...s.ch, [id]: { ...s.ch[id], ...patch } }
    const m = id.match(/^(ch|aux|bus)(\d+)$/)
    if (m && s.ch[id].link) {
      const other = m[1] + (+m[2] % 2 ? +m[2] + 1 : +m[2] - 1)
      const { name, color, pan, link, solo, ...shared } = patch
      ch[other] = { ...ch[other], ...shared }
    }
    return { ch }
  }),
  toggleLink: id => set(s => {
    const [, p, n] = id.match(/^(\D+)(\d+)$/)
    const other = p + (n % 2 ? +n + 1 : n - 1), link = !s.ch[id].link
    return { ch: { ...s.ch, [id]: { ...s.ch[id], link }, [other]: { ...s.ch[other], link } } }
  }),
  clearSolo: () => set(s => ({ ch: Object.fromEntries(Object.entries(s.ch).map(([k, c]) => [k, { ...c, solo: false }])) })),
}))

const { ch, fx, limiter, monitor, phones, muteOn } = useMixer.getState()
export const defaults = { ch, fx, limiter, monitor, phones, muteOn }
