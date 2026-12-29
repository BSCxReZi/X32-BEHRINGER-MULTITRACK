import RotaryKnob from './RotaryKnob.jsx'
import useSoftKnobs from '../softKnobs.js'
export default function SoftKnobs({ boxes }) {
  const list = useSoftKnobs()
  return <div className={boxes ? 'mt-1 grid grid-cols-6 gap-1' : 'mt-2 flex justify-around'}>{list.map((k, i) => boxes
    ? <div key={i} className="x-box flex items-center gap-1 overflow-hidden"><RotaryKnob label="" value={k.value} def={k.def} onChange={k.onChange} />
        <div className="min-w-0 text-center"><div>{k.label}</div><div className="x-val">{k.text}</div></div></div>
    : <RotaryKnob key={i} label={k.label} value={k.value} def={k.def} onChange={k.onChange} />)}</div>
}
