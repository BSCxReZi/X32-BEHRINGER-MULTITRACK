import { useEffect, useState } from 'react'
import { useMixer } from '../store/mixerStore.js'
const TABS = [['HOME', 'home'], ['CONFIG', 'config'], ['GATE', 'gate'], ['DYNAMICS', 'dyn'], ['EQ', 'eq'], ['SENDS', 'sends'], ['MAIN', 'main'], ['OUTPUT', 'out'], ['OSC', 'osc']]
export default function LCDHeader() {
  const c = useMixer(s => s.ch[s.sel]), page = useMixer(s => s.page), set = useMixer(s => s.set)
  const name = useMixer(s => s.setup.name), [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])
  return <div className="mb-1">
    <div className="flex justify-between bg-slate-200 px-2 text-black"><b className="text-base">{c.label} {c.name}</b><span>{name || 'Web Audio'}</span><b className="text-base">{now.toLocaleTimeString('id-ID', { hour12: false })}</b></div>
    <div className="mt-1 flex gap-[2px]">{TABS.map(([p, l]) => <button key={p} onClick={() => set({ page: p })} className={`flex-1 rounded-t border border-sky-800 ${page === p ? 'bg-yellow-300 font-bold text-black' : ''}`}>{l}</button>)}</div>
  </div>
}
