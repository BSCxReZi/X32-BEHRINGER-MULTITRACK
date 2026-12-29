import ChannelStrip from './ChannelStrip.jsx'
import { useMixer } from '../store/mixerStore.js'
export default function MasterSection() {
  const any = useMixer(s => Object.values(s.ch).some(c => c.solo))
  return (<div className="panel flex w-[110px] flex-col items-center gap-2">
    <div className="title w-full">Main LR</div>
    <ChannelStrip id="main" />
    <button className={`btn ${any ? 'yellow' : 'off'}`} onClick={useMixer.getState().clearSolo}>CLR SOLO</button>
  </div>)
}
