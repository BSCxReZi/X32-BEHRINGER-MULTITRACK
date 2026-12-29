import StripMeter from './StripMeter.jsx'
import useGroupMuted from '../useGroupMuted.js'
import useFader from '../useFader.js'
import Fader from './Fader.jsx'
import AudioMeter from './AudioMeter.jsx'
import { useMixer } from '../store/mixerStore.js'
import { fmtDb } from '../units.js'
export default function ChannelStrip({ id }) {
  const c = useMixer(s => s.ch[id]), selected = useMixer(s => s.sel === id)
  const { set, update } = useMixer.getState()
  const [level, setLevel, send] = useFader(id)
  const grouped = useGroupMuted(id)
  return (<div className="flex w-[50px] flex-col items-center gap-2">
    <button className={`btn ${selected ? 'green' : 'off'}`} onClick={() => set({ sel: id })}>SEL</button>
    {id === 'main' ? <div className="flex gap-1"><AudioMeter id="main" /><AudioMeter id="main" side="R" /></div> : <StripMeter id={id} />}
    <button className={`btn ${c.solo ? 'yellow' : 'off'}`} aria-pressed={c.solo} onClick={() => update(id, { solo: !c.solo })}>SOLO</button>
    <div className="flex h-9 w-full flex-col items-center justify-center rounded-sm font-bold text-white" style={{ background: c.color }}>
      <span>{c.label}</span><span className="max-w-full truncate">{c.name}</span></div>
    <button className={`btn ${c.mute || grouped ? 'red' : 'off'}`} aria-pressed={c.mute || grouped} title={grouped ? 'Di-mute oleh grup' : undefined} onClick={() => update(id, { mute: !c.mute })}>MUTE</button>
    <div className={send ? 'sof' : ''}><Fader label={`${c.label} ${send ? 'send' : 'fader'}`} value={level} onChange={setLevel} /></div>
    <span className={send ? 'text-amber-300' : ''}>{fmtDb(level)}</span>
  </div>)
}
