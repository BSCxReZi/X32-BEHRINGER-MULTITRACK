import ConfigView from './ConfigView.jsx'
import DynView from './DynView.jsx'
import { TYPES, EQ_PRESETS, typeOf } from '../eqMath.js'
import Equalizer from './Equalizer.jsx'
import { useMixer, BANDS } from '../store/mixerStore.js'
import { fmtDb, fmtHz, fmtPan, gainDb, lowCutHz, eqDb, qVal } from '../units.js'
export const VIEWS = ['CONFIG', 'GATE', 'DYNAMICS', 'EQ', 'SENDS', 'MAIN']
const Row = ({ label, value, text, onChange }) => <label className="flex items-center gap-2"><span className="w-20">{label}</span>
  <input className="flex-1" type="range" min="0" max="1" step="0.005" value={value} onChange={e => onChange(+e.target.value)} /><span className="w-20 text-right">{text}</span></label>
const Toggle = ({ on, label, onClick }) => <button className={`btn self-start ${on ? 'amber' : 'off'}`} aria-pressed={on} onClick={onClick}>{label}</button>
export default function SectionView({ page, channel: c }) {
  const cmp = useMixer(s => s.cmp), sources = useMixer(s => s.sources)
  const update = useMixer(s => s.update), toggleLink = useMixer(s => s.toggleLink)
  const up = patch => update(c.id, patch)
  const band = (i, patch) => up({ eq: useMixer.getState().ch[c.id].eq.map((b, j) => j === i ? { ...b, ...patch } : b) })
  return <div className="flex flex-col gap-1">
    {page === 'CONFIG' && <ConfigView channel={c} />}
    {page === 'GATE' && <DynView key="gate" channel={c} gate />}
    {page === 'DYNAMICS' && <DynView key="comp" channel={c} />}
    {page === 'EQ' && <div className="x-page">
      <Equalizer channel={c} onBand={band} />
      <div className="mt-1 grid grid-cols-5 gap-1 text-center">
        <div className="x-box"><b>LOW CUT</b><div className="x-val">{c.lowcut ? `${Math.round(lowCutHz(c.lowcut))} Hz` : 'off'}</div>
          <button className={`btn mx-auto ${c.slope === 24 ? 'amber' : 'off'}`} onClick={() => up({ slope: c.slope === 24 ? 12 : 24 })}>{c.slope === 24 ? 24 : 12} dB/okt</button></div>
        {c.eq.map((b, i) => <div key={i} className="x-box" onClick={() => useMixer.getState().set({ band: i })}><b style={{ color: ['#f77', '#fd6', '#7e9', '#8bf'][i] }}>{i + 1} {BANDS[i].toUpperCase()}</b>
          <div className="x-val">{fmtHz(b.f)}</div><div className="x-val">{eqDb(b.g).toFixed(2)} dB</div><div className="x-val">Q {qVal(b.q).toFixed(1)}</div>
          <select aria-label={`Tipe ${BANDS[i]}`} className="w-full bg-black text-white" value={typeOf(b, i)} onChange={e => band(i, { t: e.target.value })}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></div>)}
      </div>
      <div className="mt-1 flex flex-wrap gap-1">{Object.entries(EQ_PRESETS).filter(([n]) => n !== 'Krenyes').map(([n, eq]) => <button key={n} className="btn" onClick={() => up({ eq, eqOn: true })}>{n}</button>)}
        <Toggle on={c.eqOn} label="EQ" onClick={() => up({ eqOn: !c.eqOn })} />
        <button className="btn amber" onClick={() => up({ eq: EQ_PRESETS.Krenyes, eqOn: true, crisp: 0.35, crispHz: 4000 })}>✨ Krenyes</button>
        <button className="btn amber" onClick={() => up({ eq: EQ_PRESETS.Krenyes, eqOn: true, crisp: 0.25, crispHz: 5000, boom: 0.4, boomHz: 90 })}>Dentum + Jernih</button></div>
      <label className="x-box mt-1 flex items-center gap-2">Bandingkan dengan
        <select className="flex-1 bg-black text-white" value={cmp} onChange={e => useMixer.getState().set({ cmp: e.target.value })}><option value="">tidak</option>
          {Object.keys(sources).filter(id => id !== c.id).map(id => <option key={id} value={id}>{useMixer.getState().ch[id].label} {useMixer.getState().ch[id].name}</option>)}</select></label>
      <div className="x-box mt-1">{[['boom', 'Dentuman', 0, 1, 0.01, c.boom || 0, `${Math.round((c.boom || 0) * 100)}%`], ['boomHz', 'Di bawah', 50, 160, 5, c.boomHz || 90, `${c.boomHz || 90} Hz`], ['crisp', 'Krenyes', 0, 1, 0.01, c.crisp || 0, `${Math.round((c.crisp || 0) * 100)}%`], ['crispHz', 'Mulai dari', 2000, 9000, 100, c.crispHz || 4000, `${((c.crispHz || 4000) / 1000).toFixed(1)} kHz`]].map(([k, label, min, max, step, value, text]) =>
        <label key={k} className="flex items-center gap-2"><span className="w-20">{label}</span><input className="flex-1" type="range" min={min} max={max} step={step} value={value} onChange={e => up({ [k]: +e.target.value })} /><span className="w-14 text-right">{text}</span></label>)}</div>
    </div>}
    {page === 'SENDS' && (/^(ch|aux)/.test(c.id)
      ? <div className="grid grid-cols-2 gap-x-3">{c.send.map((v, i) => <Row key={i} label={i === 12 ? '13 Reverb' : i === 13 ? '14 Delay' : `Bus ${i + 1}`} value={v} text={fmtDb(v)} onChange={x => up({ send: c.send.map((y, j) => j === i ? x : y) })} />)}</div>
      : <p>Bus sends hanya untuk channel input dan AUX.</p>)}
    {page === 'MAIN' && <>
      <Row label="Pan" value={c.pan} text={fmtPan(c.pan)} onChange={pan => up({ pan })} />
      <Row label="Level" value={c.fader} text={fmtDb(c.fader)} onChange={fader => up({ fader })} />
      <Toggle on={c.mute} label="MUTE" onClick={() => up({ mute: !c.mute })} /></>}
  </div>
}
