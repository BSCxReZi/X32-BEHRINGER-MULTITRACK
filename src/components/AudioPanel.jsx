import Player from './Player.jsx'
import { useEffect, useState } from 'react'
import { useMixer } from '../store/mixerStore.js'
import * as engine from '../audio/AudioEngine.js'
let lastPhones = ''
export default function AudioPanel() {
  const sel = useMixer(s => s.sel), label = useMixer(s => s.ch[s.sel].label), source = useMixer(s => s.sources[s.sel])
  const [phones, setPhones] = useState(lastPhones), [devices, setDevices] = useState([]), [mic, setMic] = useState(''), [error, setError] = useState('')
  const refresh = async () => setDevices(await navigator.mediaDevices?.enumerateDevices() ?? [])
  useEffect(() => { refresh() }, [])
  const run = fn => async () => { setError(''); try { await fn(); await refresh() } catch (e) { setError(e.message) } }
  const pick = kind => devices.filter(d => d.kind === kind && d.deviceId)
  const usable = /^(ch|aux)/.test(sel)
  return (<><div className="panel mx-auto mt-3 flex w-[1400px] items-center gap-3 text-xs">
    <b>Input {label}: {source || 'kosong'}</b>
    <select aria-label="Perangkat input" className="max-w-48 bg-black" value={mic} onChange={e => setMic(e.target.value)}>
      <option value="">Mic default</option>{pick('audioinput').map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Input ${i + 1}`}</option>)}</select>
    <button className="btn" disabled={!usable} onClick={run(() => engine.addMic(sel, mic))}>Pasang mic</button>
    <button className="btn" disabled={!usable} onClick={run(() => engine.addSystem(sel))}>Audio sistem</button>
    <button className="btn" disabled={!source} onClick={() => engine.disconnect(sel)}>Lepas</button>
    <select aria-label="Perangkat output" className="ml-auto max-w-48 bg-black" disabled={!window.AudioContext?.prototype.setSinkId} onChange={e => run(() => engine.setOutput(e.target.value))()}>
      <option value="">Output default</option>{pick('audiooutput').filter(d => d.deviceId !== 'default').map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Output ${i + 1}`}</option>)}</select>
    <select aria-label="Output headphone (SOLO)" className="max-w-48 bg-black" disabled={!window.HTMLMediaElement?.prototype.setSinkId} value={phones} onChange={e => { const id = e.target.value; run(async () => { await engine.setPhones(id); lastPhones = id; setPhones(id) })() }}>
      <option value="">Headphone: tidak dipakai</option>{pick('audiooutput').filter(d => d.deviceId !== 'default').map((d, i) => <option key={d.deviceId} value={d.deviceId}>Headphone: {d.label || `Output ${i + 1}`}</option>)}</select>
    <span role="alert" className="text-red-400">{error}</span>
  </div><Player /></>)
}
