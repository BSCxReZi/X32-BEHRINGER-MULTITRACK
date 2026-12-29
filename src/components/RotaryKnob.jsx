import useDrag from '../useDrag.js'
export default function RotaryKnob({ label, value, onChange, def = 0.5, text, red }) {
  const drag = useDrag(value, onChange, def, 150)
  return (<div className="flex flex-col items-center gap-1">
    <div {...drag} aria-label={label} title={text} className={`knob ${red ? 'red' : ''}`} style={{ '--a': `${value * 270 - 135}deg` }} />
    <span>{label}</span>{text && <span className="text-sky-300">{text}</span>}</div>)
}
