import { useEffect, useRef, useState } from 'react'
import { useMixer } from '../store/mixerStore.js'
import { level } from '../audio/AudioEngine.js'
export default function NoiseLearn({ id }) {
  const [msg, setMsg] = useState(''), timer = useRef()
  useEffect(() => () => clearInterval(timer.current), [id])
  const start = () => {
    clearInterval(timer.current)
    let peak = -Infinity, n = 0
    setMsg('Mengukur… jangan bicara')
    timer.current = setInterval(() => {
      peak = Math.max(peak, level(id))
      if (++n < 30) return
      clearInterval(timer.current)
      if (!Number.isFinite(peak)) return setMsg('Tidak ada sinyal. Pasang mic dulu.')
      if (peak > -20) return setMsg(`Terlalu keras (${peak.toFixed(0)} dB). Ulangi saat diam.`)
      const th = Math.max(-80, peak + 4)
      useMixer.getState().update(id, { gate: (th + 80) / 80, gateOn: true })
      setMsg(`Noise ${peak.toFixed(0)} dB, threshold diset ${th.toFixed(0)} dB`)
    }, 100)
  }
  return <div className="flex items-center gap-2"><button className="btn" onClick={start}>Ukur noise ruangan</button><span role="status">{msg}</span></div>
}
