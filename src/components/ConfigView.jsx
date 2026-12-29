import AudioMeter from './AudioMeter.jsx'
import { useMixer } from '../store/mixerStore.js'
import { gainDb, lowCutHz } from '../units.js'
const Row = ({ label, text, ...p }) => <label className="flex items-center gap-2"><span className="w-16">{label}</span><input type="range" className="min-w-0 flex-1" {...p} /><span className="w-36 text-right">{text}</span></label>
export default function ConfigView({ channel: c }) {
  const update = useMixer(s => s.update), toggleLink = useMixer(s => s.toggleLink), source = useMixer(s => s.sources[c.id])
  const up = p => update(c.id, p)
  const isBus = /^bus/.test(c.id), ms = c.delay || 0, m = ms * 0.343
  const chain = [['GAIN', true], ['DELAY', ms > 0], ['LO CUT', c.lowcut > 0], ['GATE', c.gateOn], ['COMP', c.compOn], ['EQ', c.eqOn], ['FADER', !c.mute]]
  return <div className="flex gap-3">
    <div className="flex gap-1"><div className="flex flex-col justify-between text-[9px]">{['clip', -6, -12, -18, -24, -30, -36, -42, -48, -54].map(t => <span key={t}>{t}</span>)}</div><AudioMeter id={c.id} segments={20} /></div>
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1" aria-label="Alur sinyal">In{chain.map(([n, on]) => <span key={n} className={`border px-1 ${on ? 'border-sky-300 bg-sky-900' : 'border-gray-600 text-gray-500'}`}>→ {n}</span>)}</div>
      <p>Source: {isBus ? 'Channel sends' : source || 'OFF (pasang input di panel atas)'}</p>
      <Row label="Gain" min="0" max="1" step="0.005" value={c.gain} onChange={e => up({ gain: +e.target.value })} text={`${gainDb(c.gain).toFixed(1)} dB`} />
      <Row label="Lo Cut" min="0" max="1" step="0.005" value={c.lowcut} onChange={e => up({ lowcut: +e.target.value })} text={c.lowcut ? `${Math.round(lowCutHz(c.lowcut))} Hz` : 'off'} />
      <Row label="Delay" min="0" max="500" step="0.1" value={ms} onChange={e => up({ delay: +e.target.value })} text={`${ms.toFixed(1)} ms / ${m.toFixed(1)} m / ${(m * 3.281).toFixed(1)} ft`} />
      <div className="flex gap-2">
        <button className="btn" disabled title="Phantom power diatur di audio interface">48V</button>
        <button className={`btn ${c.phase ? 'amber' : 'off'}`} onClick={() => up({ phase: !c.phase })}>Ø Reverse</button>
        {/^(ch|aux|bus)/.test(c.id) && <button className={`btn ${c.link ? 'amber' : 'off'}`} onClick={() => toggleLink(c.id)}>Link</button>}
      </div>
      {isBus && <div className="flex items-center gap-2">Channel send diambil dari:
        {[[false, 'Post Fader'], [true, 'Pre Fader']].map(([v, l]) => <button key={l} className={`btn ${!!c.pre === v ? 'amber' : 'off'}`} onClick={() => up({ pre: v })}>{l}</button>)}</div>}
    </div>
  </div>
}
