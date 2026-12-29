import { useRef, useState } from 'react'
import { useMixer } from '../store/mixerStore.js'
// delayTime di engine = 0,05 + dtime × 0,95 detik
const toDtime = ms => Math.min(1, Math.max(0, (ms / 1000 - 0.05) / 0.95))
export default function TapDelay({ compact }) {
  const fx = useMixer(s => s.fx), set = useMixer(s => s.set)
  const taps = useRef([]), [beat, setBeat] = useState(0), [div, setDiv] = useState(1)
  const ms = Math.round(50 + fx.dtime * 950)
  const apply = (b, d) => set({ fx: { ...useMixer.getState().fx, dtime: toDtime(b * d) } })
  const tap = () => {
    const now = performance.now(), list = taps.current
    if (list.length && now - list[list.length - 1] > 2000) list.length = 0
    list.push(now)
    if (list.length > 5) list.shift()
    if (list.length < 2) return
    const b = (now - list[0]) / (list.length - 1)
    setBeat(b); apply(b, div)
  }
  return (<div className="flex flex-wrap items-center justify-center gap-2">
    <button className="btn red" onPointerDown={tap} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) tap() }}>TAP</button>
    <i key={ms} className="tap-led" style={{ animationDuration: `${ms}ms` }} />
    <span>{ms} ms</span>
    {!compact && <>{beat > 0 && <span>({Math.round(60000 / beat)} BPM)</span>}
      {[[1, '1/4'], [0.75, '1/8 titik'], [0.5, '1/8']].map(([d, l]) => <button key={l} className={`btn ${div === d ? 'amber' : 'off'}`} aria-pressed={div === d} onClick={() => { setDiv(d); if (beat) apply(beat, d) }}>{l}</button>)}</>}
  </div>)
}
