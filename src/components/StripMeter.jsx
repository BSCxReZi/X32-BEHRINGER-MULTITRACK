import { useEffect, useRef } from 'react'
import { level, dynState } from '../audio/AudioEngine.js'
import { useMixer } from '../store/mixerStore.js'
// urutan seperti panel X32: COMP, CLIP, angka dB, PRE
const ROWS = [['COMP', null, 'bg-yellow-300'], ['CLIP', -1, 'bg-red-500'], ['-6', -6, 'bg-yellow-300'], ['-12', -12, 'bg-green-500'], ['-18', -18, 'bg-green-500'], ['-30', -30, 'bg-green-500'], ['-60', -60, 'bg-green-500'], ['PRE', -90, 'bg-green-500']]
export default function StripMeter({ id }) {
  const ref = useRef(null), compOn = useMixer(s => s.ch[id].compOn)
  useEffect(() => {
    const t = setInterval(() => {
      const db = level(id), reducing = compOn && dynState(id).comp < -0.5
      ref.current.querySelectorAll('i').forEach((el, i) => {
        const at = ROWS[i][1]
        el.style.opacity = (at === null ? reducing : db >= at) ? 1 : 0.18
      })
    }, 40)
    return () => clearInterval(t)
  }, [id, compOn])
  return (<div ref={ref} className="flex flex-col gap-[1px] text-[7px] leading-[8px] text-gray-300">
    {ROWS.map(([label, , color]) => <div key={label} className="flex items-center gap-[3px]"><i style={{ opacity: 0.18 }} className={`block h-[6px] w-[7px] ${color}`} /><span className="w-[20px]">{label}</span></div>)}
  </div>)
}
