import { useMixer, BANDS } from './store/mixerStore.js'
import { fmtDb, fmtHz, fmtPan, gainDb, lowCutHz, eqDb, qVal } from './units.js'
import { GATE, COMP, val } from './dynParams.js'
import { TYPES, typeOf } from './eqMath.js'
// 6 knob yang fungsinya mengikuti halaman layar, seperti X32
export default function useSoftKnobs() {
  const c = useMixer(s => s.ch[s.sel]), page = useMixer(s => s.page), band = useMixer(s => s.band)
  const { update, set } = useMixer.getState()
  const up = p => update(c.id, p)
  const k = (label, value, text, onChange, def = 0.5) => ({ label, value, text, onChange, def })
  const prop = (label, key, text, def = 0) => k(label, c[key], text, v => up({ [key]: v }), def)
  const range = p => k(p[1], (val(c, p) - p[2]) / (p[3] - p[2]), `${(+val(c, p)).toFixed(p[0] === 'ratio' ? 1 : 0)} ${p[5]}`, v => up({ [p[0]]: p[2] + v * (p[3] - p[2]) }), (p[4] - p[2]) / (p[3] - p[2]))
  const lowcut = prop('LoCut', 'lowcut', c.lowcut ? `${Math.round(lowCutHz(c.lowcut))} Hz` : 'off')
  const gate = prop('Threshold', 'gate', `${Math.round(c.gate * 80 - 80)} dB`)
  const comp = prop('Threshold', 'comp', `${Math.round(-c.comp * 60)} dB`)
  if (page === 'GATE') return [gate, ...GATE.map(range), lowcut]
  if (page === 'DYNAMICS') return [comp, ...['ratio', 'attack', 'release', 'makeup', 'mix'].map(key => range(COMP.find(p => p[0] === key)))]
  if (page === 'EQ') {
    const b = c.eq[band], eq = p => up({ eq: c.eq.map((e, i) => i === band ? { ...e, ...p } : e) })
    const t = TYPES.indexOf(typeOf(b, band))
    return [lowcut, k('Freq', b.f, fmtHz(b.f), f => eq({ f })), k('Gain', b.g, `${eqDb(b.g).toFixed(1)} dB`, g => eq({ g })), k('Q', b.q, qVal(b.q).toFixed(1), q => eq({ q }), 0.3),
      k('Mode', t / 5, TYPES[t], v => eq({ t: TYPES[Math.round(v * 5)] }), 0.4), k('Select', band / 3, BANDS[band].toUpperCase(), v => set({ band: Math.round(v * 3) }), 0)]
  }
  return [prop('Gain', 'gain', `${gainDb(c.gain).toFixed(1)} dB`, 1 / 6), lowcut, prop('Pan', 'pan', fmtPan(c.pan), 0.5), gate, comp, prop('Level', 'fader', fmtDb(c.fader), 0.75)]
}
