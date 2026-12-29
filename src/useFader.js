import { useMixer } from './store/mixerStore.js'
// Sends on Fader: bus terpilih -> fader input jadi send; channel terpilih -> fader bus jadi send
export default function useFader(id) {
  const send = useMixer(s => {
    if (!s.sof) return null
    const input = /^(ch|aux)\d+$/, bus = /^bus\d+$/
    const [from, to] = bus.test(s.sel) && input.test(id) ? [id, s.sel] : input.test(s.sel) && bus.test(id) ? [s.sel, id] : []
    return from ? `${from}:${to.slice(3) - 1}` : null
  })
  const [from, index] = send ? send.split(':') : []
  const level = useMixer(s => send ? s.ch[from].send[index] : s.ch[id].fader)
  const setLevel = v => {
    const { ch, update } = useMixer.getState()
    if (send) update(from, { send: ch[from].send.map((x, j) => j === +index ? v : x) })
    else update(id, { fader: v })
  }
  return [level, setLevel, !!send]
}
