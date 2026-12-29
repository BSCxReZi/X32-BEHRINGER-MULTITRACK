import { useEffect, useRef } from 'react'
import { spectrum } from '../audio/AudioEngine.js'
export default function Spectrum() {
  const ref = useRef(null)
  useEffect(() => {
    let frame
    const g = ref.current.getContext('2d')
    const tick = () => {
      g.clearRect(0, 0, 400, 140)
      const s = spectrum()
      if (s) for (let x = 0; x < 100; x++) {
        const bin = Math.min(s.data.length - 1, Math.round(20 * 1000 ** (x / 99) / s.binHz))
        const h = Math.max(0, (s.data[bin] + 90) / 80 * 140)
        g.fillStyle = '#20e0a0'; g.fillRect(x * 4, 140 - h, 3, h)
      }
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [])
  return <canvas ref={ref} width="400" height="140" className="w-full bg-black/40" aria-label="Spectrum analyzer Main LR" />
}
