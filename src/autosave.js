import { useMixer } from './store/mixerStore.js'
import { applyScene, snapshot } from './scenes.js'
const KEY = 'x32-autosave'
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved) applyScene(saved) } catch { /* data rusak: mulai dari default */ }
let timer
const save = () => { clearTimeout(timer); timer = null; try { localStorage.setItem(KEY, JSON.stringify(snapshot())) } catch { /* penyimpanan penuh atau diblokir */ } }
useMixer.subscribe(() => { clearTimeout(timer); timer = setTimeout(save, 400) })
addEventListener('pagehide', () => timer && save())
