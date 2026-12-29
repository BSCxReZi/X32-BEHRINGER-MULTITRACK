import { useEffect, useState } from 'react'
import { startRecording } from '../audio/AudioEngine.js'
export default function Recorder() {
  const [rec, setRec] = useState(null), [file, setFile] = useState(null), [sec, setSec] = useState(0), [error, setError] = useState('')
  useEffect(() => {
    if (!rec) return
    const t = setInterval(() => setSec(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [rec])
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url) }, [file])
  const toggle = async () => {
    setError('')
    try {
      if (rec) { setFile(await rec.stop()); setRec(null) } else { setSec(0); setRec(await startRecording()) }
    } catch (e) { setError(e.message) }
  }
  return (<div className="panel flex items-center gap-3 text-xs">
    <b>USB RECORDER</b>
    <button className={`btn ${rec ? 'red' : ''}`} onClick={toggle}>{rec ? '■ STOP' : '● REC'}</button>
    <span>{String(Math.floor(sec / 60)).padStart(2, '0')}:{String(sec % 60).padStart(2, '0')}</span>
    {file && !rec && <a className="btn amber" href={file.url} download={file.name}>Unduh rekaman</a>}
    <span role="alert" className="text-red-400">{error}</span>
  </div>)
}
