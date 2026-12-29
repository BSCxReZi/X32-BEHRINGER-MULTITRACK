import { useMixer } from '../store/mixerStore.js'
import { usePlayer, play, pause, stop, seek, step, addFiles, moveTo } from '../audio/player.js'
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export default function Player() {
  const p = usePlayer(), sel = useMixer(s => s.sel), ch = useMixer(s => s.ch)
  const none = !p.tracks.length
  return (<div className="panel mx-auto mt-2 flex w-[1400px] items-center gap-2 text-xs">
    <b>PEMUTAR → {p.channel ? ch[p.channel].label : 'channel terpilih'}</b>
    <label>Tambah lagu: <input type="file" accept="audio/*" multiple onChange={e => { addFiles(e.target.files); e.target.value = '' }} /></label>
    <button className="btn" aria-label="Sebelumnya" disabled={none} onClick={() => step(-1)}>⏮</button>
    <button className="btn" disabled={none} onClick={() => p.playing ? pause() : play()}>{p.playing ? '❚❚ Pause' : '▶ Play'}</button>
    <button className="btn" disabled={none} onClick={stop}>■ Stop</button>
    <button className="btn" aria-label="Berikutnya" disabled={none} onClick={() => step(1)}>⏭</button>
    <button className={`btn ${p.repeat ? 'amber' : 'off'}`} aria-pressed={p.repeat} onClick={() => usePlayer.setState({ repeat: !p.repeat })}>Ulangi</button>
    <input aria-label="Posisi lagu" type="range" className="flex-1" min="0" max={p.length || 0} step="0.1" value={p.time} onChange={e => seek(+e.target.value)} />
    <span>{mmss(p.time)} / {mmss(p.length || 0)}</span>
    <select aria-label="Daftar lagu" className="w-48 bg-black" disabled={none} value={p.index} onChange={e => play(+e.target.value)}>
      {p.tracks.map((t, i) => <option key={t.url} value={i}>{i + 1}. {t.name}</option>)}</select>
    {p.channel && p.channel !== sel && /^(ch|aux)/.test(sel) && <button className="btn" onClick={() => moveTo(sel)}>Pindah ke {ch[sel].label}</button>}
    <span role="alert" className="text-red-400">{p.error}</span>
  </div>)
}
