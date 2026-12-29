import { useMixer } from '../store/mixerStore.js'
export default function OutputView() {
  const ch = useMixer(s => s.ch), src = useMixer(s => s.outSrc), tap = useMixer(s => s.outTap), ms = useMixer(s => s.outDelay), set = useMixer(s => s.set)
  const List = ({ title, items, value, onPick }) => <div className="min-w-0 flex-1"><b>{title}</b><div className="h-[150px] overflow-auto border border-sky-800">
    {items.map(([id, l]) => <button key={id} aria-pressed={value === id} onClick={() => onPick(id)} className={`block w-full px-1 text-left ${value === id ? 'bg-sky-700 text-white' : ''}`}>{l}</button>)}</div></div>
  return <div className="flex flex-col gap-2">
    <p>Pilih sinyal yang keluar ke speaker/headphone.</p>
    <div className="flex gap-2">
      {List({ title: 'Sumber output', value: src, onPick: outSrc => set({ outSrc }), items: [['main', 'Main LR'], ...Array.from({ length: 16 }, (_, i) => [`bus${i + 1}`, `Mix Bus ${i + 1} ${ch[`bus${i + 1}`].name}`])] })}
      {List({ title: 'Signal tap (bus)', value: tap, onPick: outTap => set({ outTap }), items: [['pre', 'Pre Fader'], ['post', 'Post Fader']] })}
    </div>
    <label className="flex items-center gap-2">Delay<input type="range" className="flex-1" min="0" max="500" step="0.5" value={ms} onChange={e => set({ outDelay: +e.target.value })} /><span>{ms} ms</span></label>
  </div>
}
