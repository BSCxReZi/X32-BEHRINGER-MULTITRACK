import ChannelStrip from './components/ChannelStrip.jsx'
import RotaryKnob from './components/RotaryKnob.jsx'
import { MonitorSection, AssignSection } from './components/RightSection.jsx'
import Recorder from './components/Recorder.jsx'
import MainMeters from './components/MainMeters.jsx'
import SoftKnobs from './components/SoftKnobs.jsx'
import TopSection from './components/TopSection.jsx'
import LCDDisplay from './components/LCDDisplay.jsx'
import { lazy, Suspense, useState } from 'react'
import AudioPanel from './components/AudioPanel.jsx'
import MasterSection from './components/MasterSection.jsx'
import { useMixer, BANDS } from './store/mixerStore.js'
import { fmtDb, fmtHz, fmtPan, gainDb, lowCutHz, eqDb, qVal } from './units.js'

const Btn = ({ on, children, ...p }) => <button className={`btn ${on ? 'amber' : on === false ? 'off' : ''}`} aria-pressed={on} {...p}>{children}</button>
const LAYERS = [['ch1', 'CH 1-16', 'ch', 0], ['ch17', 'CH 17-32', 'ch', 16], ['aux', 'AUX / FX', 'aux', 0], ['bus', 'BUS MST', 'bus', 0]]

const Mixer3D = lazy(() => import('./components/Mixer3D.jsx'))

export default function App() {
  const [view3d, setView3d] = useState(false)
  const s = useMixer(), c = s.ch[s.sel], b = c.eq[s.band]
  const up = patch => s.update(s.sel, patch)
  const upEq = patch => up({ eq: c.eq.map((e, i) => i === s.band ? { ...e, ...patch } : e) })
  const knob = (label, key, text, def, extra) => <RotaryKnob key={label} label={label} value={c[key]} def={def} text={text} onChange={v => up({ [key]: v })} {...extra} />
  const toggle = (key, label) => <Btn on={c[key]} onClick={() => up({ [key]: !c[key] })}>{label}</Btn>
  const eqKnobs = red => [
    <RotaryKnob red={red} key="q" label="Q" def={0.3} value={b.q} text={qVal(b.q).toFixed(1)} onChange={q => upEq({ q })} />,
    <RotaryKnob red={red} key="f" label="Freq" def={[0.2, 0.4, 0.65, 0.82][s.band]} value={b.f} text={fmtHz(b.f)} onChange={f => upEq({ f })} />,
    <RotaryKnob red={red} key="g" label="EQ gain" value={b.g} text={`${eqDb(b.g).toFixed(1)} dB`} onChange={g => upEq({ g })} />]
  const gain = red => knob('Gain', 'gain', `${gainDb(c.gain).toFixed(1)} dB`, 1 / 6, { red })
  const pan = red => knob('Pan', 'pan', fmtPan(c.pan), 0.5, { red })
  const view = p => <Btn on={s.page === p} onClick={() => s.set({ page: p })}>VIEW</Btn>
  const [, , prefix, offset] = LAYERS.find(l => l[0] === s.layer)
  const toggle3d = <button className="btn amber mx-auto mt-2" onClick={() => setView3d(!view3d)}>{view3d ? 'Tampilan 2D' : 'Tampilan 3D'}</button>
  if (view3d) return <div><div className="overflow-x-auto"><AudioPanel /></div>{toggle3d}<div className="mx-auto mt-2 w-fit"><Recorder /></div><Suspense fallback={<p className="text-center">Memuat 3D…</p>}><Mixer3D /></Suspense></div>
  return (<div className="overflow-x-auto"><AudioPanel />{toggle3d}<main className="desk select-none">
    <header className="mb-2 flex items-center gap-10 text-lg font-bold"><span className="text-2xl">behringer</span><span className="text-4xl italic">X32</span><span className="text-xs font-normal">digital mixer simulator</span><i className="grille" /><Recorder /></header>
    <div className="mb-3 grid grid-cols-[270px_330px_140px_100px_1fr_220px] gap-2">
      <TopSection />
      <div className="flex gap-2 rounded-lg bg-black p-2">
        <div className="min-w-0 flex-1"><LCDDisplay />
          <div className="flex justify-center gap-2">{[['◀', -1], ['▶', 1]].map(([t, d]) => <Btn key={t} aria-label={d < 0 ? 'Halaman sebelumnya' : 'Halaman berikutnya'} onClick={() => { const P = ['HOME', 'METERS', 'ROUTING', 'EFFECTS', 'LIBRARY', 'MUTE GRP', 'SETUP']; s.set({ page: P[(P.indexOf(s.page) + d + P.length) % P.length] }) }}>{t}</Btn>)}</div>
          <SoftKnobs /></div>
        <MainMeters />
        <div className="flex flex-col gap-3">{['HOME', 'METERS', 'ROUTING', 'EFFECTS', 'LIBRARY', 'MUTE GRP'].map(p => <Btn key={p} on={s.page === p} onClick={() => s.set({ page: p })}>{p}</Btn>)}
          <Btn on={s.page === 'SETUP'} onClick={() => s.set({ page: 'SETUP' })}>SETUP</Btn><Btn disabled>UTILITY</Btn></div>
      </div>
      <MonitorSection />
    </div>
    <div className="flex gap-2">
      <div className="flex w-16 flex-col justify-end gap-2 pb-10">{LAYERS.map(([id, label]) => <Btn key={id} on={s.layer === id} onClick={() => s.set({ layer: id })}>{label}</Btn>)}</div>
      <div className="panel flex gap-[3px]">{Array.from({ length: 16 }, (_, i) => <ChannelStrip key={i} id={prefix + (offset + i + 1)} />)}</div>
      <div className="panel flex w-16 flex-col justify-end gap-2 pb-10"><button className={`btn ${s.sof ? 'amber' : 'off'}`} aria-pressed={s.sof} onClick={() => s.set({ sof: !s.sof })} style={{ height: 34, whiteSpace: 'normal' }}>SENDS ON FADER</button>
        <div className="flex-1" />
        {[['dca', 'DCA'], ['bus0', 'BUS 1-8'], ['bus8', 'BUS 9-16']].map(([id, l]) => <Btn key={id} on={s.group === id} onClick={() => s.set({ group: id })}>{l}</Btn>)}
        <Btn disabled title="Butuh output fisik terpisah">MATRIX</Btn></div>
      <div className="panel flex gap-[3px]">{Array.from({ length: 8 }, (_, i) => { const id = s.group === 'dca' ? `dca${i + 1}` : `bus${(s.group === 'bus8' ? 8 : 0) + i + 1}`; return <ChannelStrip key={i} id={id} /> })}</div>
      <MasterSection />
      <AssignSection />
    </div>
  </main></div>)
}
