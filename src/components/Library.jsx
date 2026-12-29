import { useState } from 'react'
import { useMixer } from '../store/mixerStore.js'
import { PRESETS, applyPreset, applyScene, listScenes, snapshot, writeScenes } from '../scenes.js'
export default function Library() {
  const sel = useMixer(s => s.sel), label = useMixer(s => s.ch[s.sel].label)
  const [scenes, setScenes] = useState(listScenes), [name, setName] = useState(''), [msg, setMsg] = useState('')
  const run = (fn, ok) => { try { fn(); setMsg(ok) } catch (e) { setMsg(e.message) } }
  const store = all => { writeScenes(all); setScenes(all) }
  const exportFile = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot())], { type: 'application/json' }))
    a.download = `${name || 'scene'}.json`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const importFile = async e => {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    try { applyScene(JSON.parse(await f.text())); setMsg('Scene dimuat') } catch (err) { setMsg(err.message) }
  }
  return (<div className="flex flex-col gap-2">
    <div>Preset untuk {label}:</div>
    <div className="flex flex-wrap gap-2">{Object.keys(PRESETS).map(p => <button key={p} className="btn" disabled={sel.startsWith('dca')} onClick={() => run(() => applyPreset(sel, p), `Preset ${p} diterapkan`)}>{p}</button>)}</div>
    <div className="flex gap-2"><input aria-label="Nama scene" placeholder="Nama scene" value={name} onChange={e => setName(e.target.value)} className="border border-sky-800 bg-black px-1" />
      <button className="btn" disabled={!name.trim()} onClick={() => run(() => store({ ...scenes, [name.trim()]: snapshot() }), 'Tersimpan')}>Simpan</button>
      <button className="btn" onClick={() => run(() => applyScene({ ch: {} }), 'Mixer direset')}>Reset mixer</button></div>
    {Object.entries(scenes).map(([n, data]) => <div key={n} className="flex items-center gap-2"><span className="flex-1">{n}</span>
      <button className="btn" onClick={() => run(() => applyScene(data), `${n} dimuat`)}>Muat</button>
      <button className="btn" onClick={() => { const { [n]: _, ...rest } = scenes; run(() => store(rest), `${n} dihapus`) }}>Hapus</button></div>)}
    <div className="flex items-center gap-2"><button className="btn" onClick={exportFile}>Ekspor file</button><label>Impor: <input type="file" accept=".json" onChange={importFile} /></label></div>
    <p role="status">{msg}</p>
  </div>)
}
