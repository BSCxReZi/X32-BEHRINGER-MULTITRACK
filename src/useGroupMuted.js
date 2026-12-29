import { useMixer } from './store/mixerStore.js'
// true bila channel dibisukan oleh mute group atau DCA-nya
export default function useGroupMuted(id) {
  return useMixer(s => { const c = s.ch[id]; return !!((c.mg && s.muteOn[c.mg - 1]) || (c.dca && s.ch['dca' + c.dca].mute)) })
}
