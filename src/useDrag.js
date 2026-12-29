const clamp = v => Math.min(1, Math.max(0, v))
export default function useDrag(value, onChange, def, range) {
  return {
    role: 'slider', tabIndex: 0, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(value * 100),
    onPointerDown: e => {
      e.preventDefault()
      const el = e.currentTarget
      el.dataset.drag = '1'
      const y = e.clientY
      const move = ev => onChange(clamp(value + (y - ev.clientY) / range))
      const up = () => { delete el.dataset.drag; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    },
    onDoubleClick: () => onChange(def),
    onKeyDown: e => {
      const d = { ArrowUp: 0.01, ArrowRight: 0.01, ArrowDown: -0.01, ArrowLeft: -0.01 }[e.key]
      if (d) { e.preventDefault(); onChange(clamp(value + d)) }
    },
  }
}
