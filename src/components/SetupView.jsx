import { useEffect, useState } from 'react'
import { useMixer } from '../store/mixerStore.js'
import { audioInfo } from '../audio/AudioEngine.js'
export default function SetupView() {
  const setup = useMixer(s => s.setup), [info, setInfo] = useState(audioInfo), [confirm, setConfirm] = useState(false)
  useEffect(() => { const t = setInterval(() => setInfo(audioInfo()), 1000); return () => clearInterval(t) }, [])
  const change = patch => {
    const next = { ...useMixer.getState().setup, ...patch }
    useMixer.getState().set({ setup: next })
    try { localStorage.setItem('x32-setup', JSON.stringify(next)) } catch { /* penyimpanan diblokir: berlaku sampai refresh */ }
  }
  const factory = () => {
    if (!confirm) return setConfirm(true)
    // muat ulang tanpa sempat menyimpan lagi
    Storage.prototype.setItem = () => {}
    ;['x32-autosave', 'x32-setup', 'x32-scenes'].forEach(k => localStorage.removeItem(k))
    location.reload()
  }
  return <div className="flex flex-col gap-2">
    <label className="flex gap-2">Nama acara<input className="flex-1 border border-sky-800 bg-black px-1" maxLength={24} value={setup.name} onChange={e => change({ name: e.target.value })} /></label>
    <label className="flex gap-2">Terang layar<input type="range" className="flex-1" min="0.5" max="1.5" step="0.05" value={setup.bright} onChange={e => change({ bright: +e.target.value })} /></label>
    <label className="flex gap-2">Buffer audio<select className="flex-1 bg-black" value={setup.buf} onChange={e => change({ buf: e.target.value })}>
      <option value="0.01">Paling cepat (bisa pecah)</option><option value="0.03">Normal (disarankan)</option><option value="0.05">Sedang (kalau suara pecah atau putus)</option><option value="0.15">Besar (paling stabil, jeda terasa)</option></select></label>
    <p>Buffer baru berlaku setelah refresh.</p>
    <b>Pemrosesan mic oleh browser (berlaku saat Pasang mic berikutnya)</b>
    <div className="flex gap-2">{[['echo', 'Echo cancel'], ['noise', 'Noise suppression'], ['agc', 'Auto gain']].map(([k, l]) => <button key={k} className={`btn ${setup[k] ? 'amber' : 'off'}`} aria-pressed={setup[k]} onClick={() => change({ [k]: !setup[k] })}>{l}</button>)}</div>
    <div className="border border-sky-800 p-1">{info ? `Audio ${info.state}, ${info.rate / 1000} kHz, latensi sekitar ${info.latency} ms` : 'Audio belum dimulai (pasang input dulu)'}</div>
    <button className={`btn self-start ${confirm ? 'red' : ''}`} onClick={factory}>{confirm ? 'Klik lagi: semua setting dan scene dihapus' : 'Reset pabrik'}</button>
  </div>
}
