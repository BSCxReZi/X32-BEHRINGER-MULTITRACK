import { useMixer } from '../store/mixerStore.js'
import { useEffect, useRef } from 'react'
import { spectrum } from '../audio/AudioEngine.js'
import { eqDb, hz, lowCutHz } from '../units.js'
import { params, response } from '../eqMath.js'
const COLORS = ['#f55', '#fc4', '#5d7', '#59f']
const cuts = (c, f) => (c.lowcut > 0 ? (c.slope === 24 ? [-5.33, 2.32] : [-3.01]).reduce((t, q) => t + response({ type: 'highpass', f: lowCutHz(c.lowcut), gain: 0, q }, f), 0) : 0)
  + (c.highcut < 1 ? response({ type: 'lowpass', f: hz(c.highcut), gain: 0, q: -3.01 }, f) : 0)
const path = fn => Array.from({ length: 241 }, (_, i) => `${i ? 'L' : 'M'}${(i * 400 / 240).toFixed(1)} ${Math.max(0, Math.min(150, 75 - fn(hz(i / 240)) * 4)).toFixed(1)}`).join('')
const LIMIT = 30 // garis batas pada spektrum, dalam piksel dari atas
function Live({ id }) {
  const ref = useRef(null)
  useEffect(() => {
    let frame
    const g = ref.current.getContext('2d'), peaks = Array(100).fill(0)
    const tick = () => {
      frame = requestAnimationFrame(tick)
      g.clearRect(0, 0, 400, 150)
      const s = spectrum(id)
      if (!s) return
      // warna mengikuti ketinggian: biru-hijau, kuning, lalu merah di atas batas
      const grad = g.createLinearGradient(0, 0, 0, 150)
      ;[[0, '#ff2a1a'], [LIMIT / 150, '#ff5a1a'], [LIMIT / 150 + 0.01, '#ffe11f'], [0.45, '#d8f03a'], [0.65, '#35d860'], [1, '#10b8d8']].forEach(([at, c]) => grad.addColorStop(at, c))
      g.fillStyle = grad
      for (let x = 0; x < 100; x++) {
        const h = Math.max(0, (s.data[Math.min(s.data.length - 1, Math.round(hz(x / 99) / s.binHz))] + 85) / 62 * 150)
        g.fillRect(x * 4, 150 - h, 3, h)
      }
      // puncak yang turun perlahan, dan perbandingan dengan channel lain
      const other = useMixer.getState().cmp, o = other && other !== id ? spectrum(other) : null
      const clash = []
      for (let x = 0; x < 100; x++) {
        const bin = Math.min(s.data.length - 1, Math.round(hz(x / 99) / s.binHz)), mine = s.data[bin]
        peaks[x] = Math.max((mine + 85) / 62 * 150, peaks[x] - 1.2, 0)
        g.fillStyle = '#fff'
        if (peaks[x] > 2) g.fillRect(x * 4, 150 - peaks[x], 3, 2)
        if (!o) continue
        g.fillStyle = '#ff4df0'
        g.fillRect(x * 4, 150 - Math.max(0, (o.data[bin] + 85) / 62 * 150), 4, 2)
        if (mine > -55 && o.data[bin] > -55 && Math.abs(mine - o.data[bin]) < 12) clash.push(x)
      }
      ref.current.dataset.clash = clash.length
      if (clash.length) {
        g.fillStyle = `rgba(255,30,30,${0.3 + 0.25 * Math.sin(performance.now() / 120)})`
        clash.forEach(x => g.fillRect(x * 4, 0, 4, 150))
        g.fillStyle = '#fff'
        g.font = 'bold 11px Arial'
        g.fillText(`BENTROK sekitar ${Math.round(hz(clash[clash.length >> 1] / 99))} Hz`, 220, 14)
      }
      g.fillStyle = 'rgba(255,60,40,.8)'
      g.fillRect(0, LIMIT, 400, 1)
      {
      }
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [id])
  return <canvas ref={ref} width="400" height="150" className="pointer-events-none absolute inset-0 h-full w-full" />
}
export default function Equalizer({ channel, onBand }) {
  const clamp = v => Math.min(1, Math.max(0, v))
  const start = i => e => {
    e.preventDefault()
    const box = e.currentTarget.parentElement.getBoundingClientRect()
    const move = ev => {
      const x = clamp((ev.clientX - box.left) / box.width), at = hz(x)
      const target = (75 - (ev.clientY - box.top) / box.height * 150) / 4
      // hitung gain supaya titik tetap berada di bawah kursor, di atas garis kurva
      const c = useMixer.getState().ch[channel.id]
      const others = cuts(c, at) + c.eq.reduce((t, b, j) => j === i ? t : t + response(params(b, j), at), 0)
      const type = params({ ...c.eq[i], f: x }, i).type
      if (type === 'highpass' || type === 'lowpass') return onBand(i, { f: x })
      onBand(i, { f: x, g: clamp(0.5 + (target - others) * (type.endsWith('shelf') ? 2 : 1) / 30) })
    }
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
  }
  const bands = channel.eqOn ? channel.eq.map(params) : []
  const d = path(f => cuts(channel, f) + bands.reduce((t, p) => t + response(p, f), 0))
  return (<div className="relative"><Live id={channel.id} /><svg viewBox="0 0 400 150" preserveAspectRatio="none" className="block h-[180px] w-full bg-black/40">
    {[15, 10, 5, -5, -10, -15].map(v => <g key={v}><line x1="0" x2="400" y1={75 - v * 4} y2={75 - v * 4} stroke="#24405c" /><text x="2" y={73 - v * 4} fill="#9ab" fontSize="7">{v > 0 ? '+' + v : v}</text></g>)}
    {[40, 60, 200, 400, 600, 2000, 4000, 6000].map(f => <line key={f} x1={Math.log(f / 20) / Math.log(1000) * 400} x2={Math.log(f / 20) / Math.log(1000) * 400} y1="0" y2="150" stroke="#1c3148" />)}
    {[100, 1000, 10000].map(f => { const x = Math.log(f / 20) / Math.log(1000) * 400; return <g key={f}><line x1={x} x2={x} y1="0" y2="150" stroke="#163650" /><text x={x + 2} y="147" fill="#567" fontSize="9">{f < 1000 ? f : f / 1000 + 'k'}</text></g> })}
    <line x1="0" x2="400" y1="75" y2="75" stroke="#163650" />
    {bands.map((p, i) => <path key={i} d={`${path(f => response(p, f))}L400 75L0 75Z`} fill={COLORS[i]} opacity="0.18" />)}
    <path d={`${d}L400 150L0 150Z`} fill="#ffe11f" opacity="0.28" />
    <path d={d} stroke="#ffc83d" strokeWidth="2" fill="none" />
  </svg>
    {bands.map((p, i) => {
      const x = channel.eq[i].f, db = cuts(channel, hz(x)) + bands.reduce((t, q) => t + response(q, hz(x)), 0)
      return <div key={i} role="button" aria-label={`Titik EQ ${i + 1}`} onPointerDown={start(i)} className="eq-dot" style={{ left: `${x * 100}%`, top: `${Math.max(0, Math.min(100, (75 - db * 4) / 1.5))}%`, background: COLORS[i] }}>{i + 1}</div>
    })}
  </div>)
}
