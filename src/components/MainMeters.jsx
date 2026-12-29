import { useEffect, useRef } from 'react'
import { level } from '../audio/AudioEngine.js'
// [label, ambang dB]. Baris CLIP menyala mulai -1 dB
const STEPS = [['CLIP', -1], ...[-3, -6, -9, -12, -15, -18, -21, -24, -30, -36, -42, -48, -60].map(d => [d, d])]
const METERS = [['MIC', 'mic'], ['L', 'main', 'L'], ['R', 'main', 'R']]
const color = db => db >= -3 ? 'bg-red-500' : db >= -15 ? 'bg-yellow-300' : 'bg-green-500'
export default function MainMeters() {
  const ref = useRef(null)
  useEffect(() => {
    const hold = {}
    const t = setInterval(() => METERS.forEach(([name, id, side]) => {
      const db = level(id, side), now = performance.now()
      // baris tertinggi yang tercapai ditahan 1,5 detik; CLIP 3 detik
      const row = STEPS.findIndex(([, at]) => db >= at)
      const h = hold[name]
      if (row >= 0 && (!h || row <= h.row || now > h.until)) hold[name] = { row, until: now + (row === 0 ? 3000 : 1500) }
      ref.current.querySelectorAll(`[data-m="${name}"]`).forEach(el => {
        const i = +el.dataset.row, held = hold[name] && now < hold[name].until && hold[name].row === i
        el.style.opacity = db >= STEPS[i][1] || held ? 1 : 0.18
      })
    }), 30)
    return () => clearInterval(t)
  }, [])
  return (<div ref={ref} className="grid grid-cols-[auto_repeat(3,14px)] content-start items-center gap-x-1 gap-y-[3px] text-[9px] text-gray-300">
    <span>dB</span>{METERS.map(([n]) => <b key={n} className="text-center">{n}</b>)}
    {STEPS.map(([label, db], row) => [<span key={label} className={`text-right ${row === 0 ? 'text-red-400' : ''}`}>{label}</span>,
      ...METERS.map(([n]) => <i key={n + label} data-m={n} data-row={row} style={{ opacity: 0.18 }} className={`block h-[9px] ${color(db)}`} />)])}
  </div>)
}
