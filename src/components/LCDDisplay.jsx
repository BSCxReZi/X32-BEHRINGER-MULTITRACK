import TapDelay from './TapDelay.jsx'
import SoftKnobs from './SoftKnobs.jsx'
import SetupView from './SetupView.jsx'
import OscView from './OscView.jsx'
import LCDHeader from './LCDHeader.jsx'
import OutputView from './OutputView.jsx'
import SectionView, { VIEWS } from './SectionView.jsx'
import Library from './Library.jsx'
import Spectrum from './Spectrum.jsx'
import Equalizer from './Equalizer.jsx'
import { useMixer } from '../store/mixerStore.js'
import { fmtDb, fmtPan, gainDb, lowCutHz } from '../units.js'
export default function LCDDisplay() {
  const c = useMixer(s => s.ch[s.sel]), page = useMixer(s => s.page), ch = useMixer(s => s.ch)
  const sources = useMixer(s => s.sources)
  const fx = useMixer(s => s.fx), set = useMixer(s => s.set)
  const muteOn = useMixer(s => s.muteOn)
  const bright = useMixer(s => s.setup.bright)
  const update = useMixer(s => s.update)
  const on = v => v ? 'ON' : 'off'
  const list = Object.values(ch).filter(x => x.id.startsWith(c.id.replace(/\d+|main/, '') || 'ch'))
  return (<div className="lcd overflow-auto" style={{ filter: `brightness(${bright})` }}>
    <LCDHeader />
    <div className="mb-1 flex items-center justify-between gap-2 border-b border-sky-800 pb-1">
      
      <input aria-label="Nama channel" placeholder="Nama channel" maxLength={12} value={c.name} onChange={e => update(c.id, { name: e.target.value })} className="w-28 border border-sky-800 bg-black px-1" />
      <input aria-label="Warna channel" type="color" value={c.color} onChange={e => update(c.id, { color: e.target.value })} className="h-5 w-8" />
      {/^(ch|aux)/.test(c.id) && ['dca', 'mg'].map(k => <select key={k} aria-label={k} className="bg-black" value={c[k]} onChange={e => update(c.id, { [k]: +e.target.value })}>
        {Array.from({ length: k === 'dca' ? 9 : 7 }, (_, i) => <option key={i} value={i}>{k === 'dca' ? 'DCA' : 'MG'} {i || '-'}</option>)}</select>)}
      </div>
    {page === 'OUTPUT' && <OutputView />}
    {page === 'SETUP' && <SetupView />}
    {page === 'OSC' && <OscView />}
    {VIEWS.includes(page) && <SectionView page={page} channel={c} />}
    {page === 'LIBRARY' && <Library />}
    {page === 'MUTE GRP' && <div><p className="mb-2">Pilih MG di bagian atas layar untuk memasukkan channel ke grup.</p><div className="flex gap-2">{muteOn.map((v, i) => <button key={i} className={`btn ${v ? 'red' : ''}`} aria-pressed={v} onClick={() => set({ muteOn: muteOn.map((x, j) => j === i ? !x : x) })}>MG {i + 1}</button>)}</div></div>}
    {page === 'HOME' && <><Equalizer channel={c} onBand={(i, patch) => update(c.id, { eq: useMixer.getState().ch[c.id].eq.map((b, j) => j === i ? { ...b, ...patch } : b) })} />
      <p className="mt-1">Gain {gainDb(c.gain).toFixed(1)} dB, low cut {c.lowcut ? Math.round(lowCutHz(c.lowcut)) + ' Hz' : 'off'}, 48V {on(c.v48)}, fase {c.phase ? 'dibalik' : 'normal'}, link {on(c.link)}</p>
      <p>Gate {on(c.gateOn)} ({Math.round(c.gate * 80 - 80)} dB), comp {on(c.compOn)} ({Math.round(-c.comp * 60)} dB), EQ {on(c.eqOn)}, pan {fmtPan(c.pan)}</p></>}
    {page === 'EFFECTS' && <div className="flex flex-col gap-2">
      <p>Kirim channel ke Send 13 (reverb) atau Send 14 (delay).</p>
      <TapDelay />
      {[['time', 'Reverb decay'], ['rev', 'Reverb return'], ['dtime', 'Delay time'], ['fb', 'Delay feedback'], ['dly', 'Delay return']].map(([k, t]) =>
        <label key={k} className="flex justify-between">{t}<input type="range" min="0" max="1" step="0.01" value={fx[k]} onChange={e => set({ fx: { ...fx, [k]: +e.target.value } })} /></label>)}
    </div>}
    {page === 'METERS' && <><Spectrum /><p className="mb-1">Spectrum Main LR dan posisi fader:</p><div className="grid grid-cols-4 gap-x-3">{list.map(x => <div key={x.id} className="flex justify-between"><span>{x.label}</span><span>{x.mute ? 'MUTE' : fmtDb(x.fader)}</span></div>)}</div></>}
    {page === 'ROUTING' && <div className="grid grid-cols-2 gap-x-3">{list.map(x => <div key={x.id}>{x.label} {x.name} [{sources[x.id] || 'kosong'}] → {x.mute ? 'mute' : x.lr === false ? 'bus saja' : `Main LR (${fmtPan(x.pan)})`}{x.send.some(v => v > 0) && ' + bus'}</div>)}</div>}
    {['GATE', 'DYNAMICS', 'EQ'].includes(page) && <SoftKnobs boxes />}
  </div>)
}
