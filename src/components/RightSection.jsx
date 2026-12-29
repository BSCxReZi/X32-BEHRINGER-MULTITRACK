import { useState } from 'react'
import TapDelay from './TapDelay.jsx'
import RotaryKnob from './RotaryKnob.jsx'
import { useMixer } from '../store/mixerStore.js'
import { setTalk } from '../audio/AudioEngine.js'
import { listScenes, applyScene, snapshot } from '../scenes.js'
import { fmtDb, fmtPan, gainDb } from '../units.js'
const B = ({ on, color = 'amber', children, ...p }) => <button className={`btn ${on ? color : on === false ? 'off' : ''}`} aria-pressed={on} {...p}>{children}</button>
const pct = v => `${Math.round(v * 100)}%`
const Jack = ({ label }) => <div className="flex flex-col items-center gap-1"><i className="jack" /><span>{label}</span></div>

export function MonitorSection() {
  const s = useMixer()
  const [error, setError] = useState('')
  const talk = async key => { setError(''); try { await setTalk(key, !s[key]) } catch (e) { setError(e.message) } }
  const K = (k, label) => <RotaryKnob key={k} label={label} value={s[k]} text={pct(s[k])} onChange={v => s.set({ [k]: v })} />
  return (<div className="grid grid-cols-2 gap-2">
    <div className="panel flex flex-col items-center gap-3"><div className="title w-full">Monitor</div>
      {K('monitor', 'Level')}{K('phones', 'Phones')}
      <B on={s.mono} onClick={() => s.set({ mono: !s.mono })}>MONO</B><B on={s.dim} onClick={() => s.set({ dim: !s.dim })}>DIM</B>
      <B on={s.limiter} onClick={() => s.set({ limiter: !s.limiter })}>LIMITER</B></div>
    <div className="panel flex flex-col items-center gap-3"><div className="title w-full">Talkback</div>
      <Jack label="EXT MIC" />{K('talk', 'Talk level')}
      <B on={s.talkA} color="red" title="Mic default ke Main LR" onClick={() => talk('talkA')}>TALK A</B>
      <B on={s.talkB} color="red" title="Mic default ke monitor saja" onClick={() => talk('talkB')}>TALK B</B>
      <span role="alert" className="text-red-400">{error}</span></div>
  </div>)
}

export function AssignSection() {
  const s = useMixer(), c = s.ch[s.sel]
  const [set, setSet] = useState('A'), [index, setIndex] = useState(0), [undo, setUndo] = useState(null)
  const scenes = Object.entries(listScenes()), scene = scenes[index % (scenes.length || 1)]
  const step = d => setIndex((index + d + scenes.length) % (scenes.length || 1))
  const up = patch => s.update(s.sel, patch)
  const fx = (k, label) => [label, s.fx[k], v => s.set({ fx: { ...s.fx, [k]: v } }), pct(s.fx[k])]
  const send = (i, label) => [label, c.send[i], v => up({ send: c.send.map((x, j) => j === i ? v : x) }), fmtDb(c.send[i])]
  const dca = n => [`DCA ${n}`, s.ch['dca' + n].fader, v => s.update('dca' + n, { fader: v }), fmtDb(s.ch['dca' + n].fader)]
  const knobs = {
    A: [fx('rev', 'Reverb'), fx('dly', 'Delay'), fx('dtime', 'Time'), fx('fb', 'Feedback')],
    B: [send(12, 'Send 13'), send(13, 'Send 14'), ['Pan', c.pan, pan => up({ pan }), fmtPan(c.pan)], ['Gain', c.gain, gain => up({ gain }), `${gainDb(c.gain).toFixed(0)} dB`]],
    C: [1, 2, 3, 4].map(dca),
  }[set]
  const flag = (k, label) => [label, c[k], () => up({ [k]: !c[k] })]
  const buttons = [flag('gateOn', 'GATE'), flag('compOn', 'COMP'), flag('eqOn', 'EQ'), ['LO CUT', c.lowcut > 0, () => up({ lowcut: c.lowcut ? 0 : 0.46 })],
    flag('phase', 'Ø'), ['REV OFF', s.fx.rev === 0, () => s.set({ fx: { ...s.fx, rev: s.fx.rev ? 0 : 0.7 } })], ['DLY OFF', s.fx.dly === 0, () => s.set({ fx: { ...s.fx, dly: s.fx.dly ? 0 : 0.7 } })], flag('solo', 'SOLO')]
  return (<div className="panel flex w-[270px] flex-col gap-2">
    <div className="title">Scene: {scene ? scene[0] : 'belum ada'}</div>
    <div className="flex justify-between">
      <B disabled={!scene} onClick={() => step(-1)}>PREV</B><B disabled={!scene} onClick={() => step(1)}>NEXT</B>
      <B disabled={!undo} onClick={() => { applyScene(undo); setUndo(null) }}>UNDO</B>
      <B color="red" disabled={!scene} onClick={() => { setUndo(snapshot()); applyScene(scene[1]) }}>GO</B></div>
    <div className="title mt-2">Assign {set}</div>
    <div className="grid grid-cols-4 gap-1">{knobs.map(([label, value, onChange, text]) => <div key={label} className="flex flex-col items-center gap-1">
      <RotaryKnob red label="" value={value} onChange={onChange} />
      <div className="w-full rounded-sm bg-green-700 text-center text-white"><div>{label}</div><div>{text}</div></div></div>)}</div>
    <div className="grid grid-cols-4 gap-2">{buttons.map(([label, on, fn]) => <B key={label} on={on} onClick={fn}>{label}</B>)}</div>
    <TapDelay compact />
    <div className="flex justify-center gap-3">{['A', 'B', 'C'].map(x => <B key={x} on={set === x} onClick={() => setSet(x)}>SET {x}</B>)}</div>
    <div className="title mt-2">Mute groups</div>
    <div className="flex gap-2"><div className="grid grid-cols-2 gap-2">{s.muteOn.map((v, i) => <B key={i} on={v} color="red" onClick={() => s.set({ muteOn: s.muteOn.map((x, j) => j === i ? !x : x) })}>MG {i + 1}</B>)}</div>
      <div className="flex flex-1 items-end justify-center rounded-md bg-black pb-2 text-base">behringer</div></div>
  </div>)
}
