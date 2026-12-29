import useDrag from '../useDrag.js'
import { fmtDb } from '../units.js'
export default function Fader({ value, onChange, label }) {
  const drag = useDrag(value, onChange, 0.75, 116)
  return (<div {...drag} aria-label={label} title={fmtDb(value)} className="track">
    <div className="cap" style={{ top: `${(1 - value) * 116}px` }} /></div>)
}
