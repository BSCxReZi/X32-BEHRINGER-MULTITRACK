import { useEffect, useRef } from 'react'
import AudioMeter from './AudioMeter.jsx'
import NoiseLearn from './NoiseLearn.jsx'
import { useMixer } from '../store/mixerStore.js'
import { dynState } from '../audio/AudioEngine.js'
import { GATE, COMP, val } from '../dynParams.js'
const clamp = d => Math.max(-80, Math.min(0, d))
const y = d => -clamp(d) * 1.5
export default function DynView({ channel: c, gate }) {
  const update = useMixer(s => s.update)
  const up = patch => update(c.id, patch)
  const list = gate ? GATE : COMP
  const th = gate ? c.gate * 80 - 80 : -c.comp * 60
  const on = gate ? c.gateOn : c.compOn
  const [range, ratio, makeup, knee, mix] = [val(c, GATE[0]), val(c, COMP[0]), val(c, COMP[3]), val(c, COMP[4]), val(c, COMP[5])]
  const map = x => {
    if (!on) return x
    if (gate) return x < th ? x - range : x
    const o = x - th, sl = 1 - 1 / ratio, cut = 2 * Math.abs(o) < knee ? sl * (o + knee / 2) ** 2 / (2 * knee) : o > 0 ? sl * o : 0
    return x + 20 * Math.log10(1 - mix / 100 + mix / 100 * 10 ** ((makeup - cut) / 20))
  }
  const dot = useRef(), canvas = useRef(), bar = useRef(), text = useRef()
  useEffect(() => {
    let frame
    const g = canvas.current.getContext('2d'), hist = []
    const tick = () => {
      const d = dynState(c.id), red = -(gate ? d.gate : d.comp)
      hist.push([d.in, red]); if (hist.length > 200) hist.shift()
      dot.current.setAttribute('cx', (clamp(d.in) + 80) * 2.5)
      dot.current.setAttribute('cy', y(d.in + d.gate + d.comp + (c.compOn ? makeup : 0)))
      dot.current.style.opacity = d.in > -80 ? 1 : 0
      bar.current.style.height = `${Math.min(100, red / (gate ? 80 : 30) * 100)}%`
      text.current.textContent = `${d.in > -80 ? d.in.toFixed(0) : '-∞'} dB masuk, ditahan ${red.toFixed(1)} dB${gate && on ? (red > 3 ? ' (TERTUTUP)' : ' (TERBUKA)') : ''}`
      g.clearRect(0, 0, 400, 120)
      hist.forEach(([level, r], i) => {
        g.fillStyle = '#e8c81e'; g.fillRect(i * 2, y(level), 2, 120 - y(level))
        g.fillStyle = '#fff6b0'; g.fillRect(i * 2, y(level - r), 2, 2)
        g.fillStyle = '#e0332a'; g.fillRect(i * 2, 0, 2, Math.min(120, r * 1.5))
      })
      g.fillStyle = '#ffc83d'; g.fillRect(0, y(th), 400, 1)
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [c.id, gate, on, th, makeup, c.compOn])
  const points = Array.from({ length: 81 }, (_, i) => `${i * 5},${y(map(i - 80))}`).join(' ')
  return (<div className="x-page">
    <div className="flex gap-1">
      <div className="x-box flex flex-col items-center"><span>INPUT</span><AudioMeter id={c.id} segments={22} /></div>
      <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="h-[150px] w-[40%] bg-black" aria-label="Kurva input ke output">
        {[1, 2, 3, 4, 5, 6, 7].map(i => <path key={i} d={`M${i * 25} 0V120M0 ${i * 15}H200`} stroke="#35506b" />)}
        <polyline points={points.replace(/(\d+),/g, (_, x) => `${x / 2},`)} fill="none" stroke="#f4e38a" strokeWidth="2" />
        <circle ref={dot} r="4" fill="#fff" /></svg>
      <div className="x-box flex flex-col items-center"><span>GR</span><div className="relative h-[134px] w-3 bg-black"><div ref={bar} className="absolute inset-x-0 top-0 bg-red-500" /></div></div>
      <div className="x-box min-w-0 flex-1">
        <div className="grid grid-cols-2 gap-1 text-center">{list.map(p => <div key={p[0]}><div>{p[1]}</div><div className="x-val">{(+val(c, p)).toFixed(p[0] === 'ratio' ? 1 : 0)} {p[5]}</div></div>)}
          <div><div>Thresh</div><div className="x-val">{Math.round(th)} dB</div></div></div>
        {!gate && <label className="mt-1 flex items-center gap-1">Knee<input className="min-w-0 flex-1" type="range" min="0" max="12" step="0.5" value={knee} onChange={e => up({ knee: +e.target.value })} /></label>}
      </div>
    </div>
    <canvas ref={canvas} width="400" height="120" className="mt-1 h-[55px] w-full bg-black" aria-label="Riwayat sinyal" />
    <div className="flex items-center justify-between gap-2"><span ref={text} />
      <button className={`btn ${on ? 'amber' : 'off'}`} aria-pressed={on} onClick={() => up({ [gate ? 'gateOn' : 'compOn']: !on })}>{gate ? 'GATE' : 'COMP'} {on ? 'ACTIVE' : 'OFF'}</button></div>
    {gate && <NoiseLearn id={c.id} />}
  </div>)
}
