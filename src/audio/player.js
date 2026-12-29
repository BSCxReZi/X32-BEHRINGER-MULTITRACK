import { create } from 'zustand'
import { useMixer } from '../store/mixerStore.js'
import { connectElement, disconnect } from './AudioEngine.js'
// di luar komponen supaya lagu tidak berhenti saat pindah 2D/3D
const audio = new Audio()
export const usePlayer = create(() => ({ tracks: [], index: 0, playing: false, time: 0, length: 0, repeat: true, channel: null, error: '' }))
const set = usePlayer.setState, get = usePlayer.getState
export async function play(index = get().index) {
  const t = get().tracks[index]
  if (!t) return
  try {
    let { channel } = get()
    const sel = useMixer.getState().sel
    if (!channel) channel = /^(ch|aux)/.test(sel) ? sel : 'ch1'
    if (audio.src !== t.url) audio.src = t.url
    if (useMixer.getState().sources[channel] !== 'Pemutar') await connectElement(channel, audio)
    set({ index, channel, error: '' })
    await audio.play()
  } catch (e) { set({ error: e.message }) }
}
export const pause = () => audio.pause()
export const stop = () => { audio.pause(); audio.currentTime = 0 }
export const seek = t => { audio.currentTime = t }
export const step = d => { const n = get().tracks.length; if (n) play((get().index + d + n) % n) }
export function addFiles(files) {
  const more = [...files].map(f => ({ name: f.name, url: URL.createObjectURL(f) }))
  if (more.length) set({ tracks: [...get().tracks, ...more] })
}
export function moveTo(channel) {
  const playing = !audio.paused
  if (get().channel) disconnect(get().channel)
  set({ channel })
  if (playing) play()
}
audio.onplay = () => set({ playing: true })
audio.onpause = () => set({ playing: false })
audio.ontimeupdate = () => set({ time: audio.currentTime })
audio.onloadedmetadata = () => set({ length: audio.duration })
audio.onended = () => { const { index, tracks, repeat } = get(); if (index + 1 < tracks.length) play(index + 1); else if (repeat) play(0) }
