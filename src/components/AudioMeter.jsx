import { useEffect, useRef } from 'react'
import { level } from '../audio/AudioEngine.js'
export default function AudioMeter({ id, side = 'L', segments = 12 }) {
  const ref = useRef(null)
  useEffect(() => {
    let frame, last = 0
    const tick = (now = 0) => {
      frame = requestAnimationFrame(tick)
      if (now - last < 30) return
      last = now
      const db = level(id, side)
      ;[...ref.current.children].forEach((el, i) => { el.style.opacity = db > -i * (60 / segments) - 3 ? 1 : 0.18 })
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [id, side, segments])
  return (<div ref={ref} className="flex flex-col gap-[2px]">
    {Array.from({ length: segments }, (_, i) => <i key={i} className={`block h-[4px] w-[8px] ${i < 1 ? 'bg-red-500' : i < 4 ? 'bg-yellow-400' : 'bg-green-500'}`} />)}
  </div>)
}
