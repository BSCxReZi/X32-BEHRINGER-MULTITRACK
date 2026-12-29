import { useMixer } from '../store/mixerStore.js'
import { setOscillator } from '../audio/AudioEngine.js'
export default function OscView() {
  const osc = useMixer(s => s.osc)
  const change = p => setOscillator({ ...useMixer.getState().osc, ...p })
  const Pick = (k, items) => <div className="flex gap-2">{items.map(([v, l]) => <button key={v} className={`btn ${osc[k] === v ? 'amber' : 'off'}`} aria-pressed={osc[k] === v} onClick={() => change({ [k]: v })}>{l}</button>)}</div>
  return <div className="flex flex-col gap-2">
    <b>OSCILLATOR (sinyal tes). Kecilkan volume speaker dulu.</b>
    {Pick('type', [['pink', 'Pink noise'], ['white', 'White noise'], ['sine', 'Sine']])}
    {Pick('dest', [['main', 'Ke Main LR'], ['monitor', 'Ke monitor saja']])}
    <label className="flex gap-2">Level<input type="range" className="flex-1" min="-60" max="-6" step="1" value={osc.db} onChange={e => change({ db: +e.target.value })} />{osc.db} dB</label>
    {osc.type === 'sine' && <label className="flex gap-2">Frekuensi<input type="range" className="flex-1" min="0" max="1" step="0.005" value={Math.log(osc.freq / 20) / Math.log(1000)} onChange={e => change({ freq: Math.round(20 * 1000 ** +e.target.value) })} />{osc.freq} Hz</label>}
    <button className={`btn self-start ${osc.on ? 'red' : ''}`} aria-pressed={osc.on} onClick={() => change({ on: !osc.on })}>{osc.on ? 'MATIKAN' : 'NYALAKAN'}</button>
  </div>
}
