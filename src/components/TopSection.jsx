import { TYPES, typeOf } from '../eqMath.js'
import RotaryKnob from './RotaryKnob.jsx'
import AudioMeter from './AudioMeter.jsx'
import { useMixer } from '../store/mixerStore.js'
import { fmtDb, fmtHz, fmtPan, gainDb, lowCutHz, eqDb, qVal } from '../units.js'
const Btn = ({ on, children, ...p }) => <button className={`btn ${on ? 'amber' : on === false ? 'off' : ''}`} aria-pressed={on} {...p}>{children}</button>
const Cell = ({ children }) => <div className="flex flex-col items-center gap-2">{children}</div>

export default function TopSection() {
  const s = useMixer(), c = s.ch[s.sel], b = c.eq[s.band]
  const up = patch => s.update(s.sel, patch)
  const eq = patch => up({ eq: c.eq.map((e, i) => i === s.band ? { ...e, ...patch } : e) })
  const K = p => <RotaryKnob red {...p} />
  const view = p => <Btn on={s.page === p} onClick={() => s.set({ page: p })}>VIEW</Btn>
  const input = /^(ch|aux)/.test(s.sel)
  return (<>
    <div className="hw grid grid-cols-2 grid-rows-[auto_1fr] gap-2">
      <div className="panel col-span-2"><div className="title">Config / Preamp</div>
        <div className="flex items-start justify-around">
          <Cell>{K({ label: 'GAIN', value: c.gain, def: 1 / 6, text: `${gainDb(c.gain).toFixed(1)} dB`, onChange: gain => up({ gain }) })}
            <div className="flex gap-2"><Btn disabled title="Phantom power diatur di audio interface">48V</Btn><Btn on={c.phase} onClick={() => up({ phase: !c.phase })}>Ø</Btn></div></Cell>
          <Cell><AudioMeter id={s.sel} segments={8} /><span>LEVEL</span></Cell>
          <Cell>{K({ label: 'FREQUENCY', value: c.lowcut, def: 0, text: c.lowcut ? `${Math.round(lowCutHz(c.lowcut))} Hz` : 'off', onChange: lowcut => up({ lowcut }) })}
            <div className="flex gap-2"><Btn on={c.lowcut > 0} onClick={() => up({ lowcut: c.lowcut ? 0 : 0.46 })}>LOW CUT</Btn>{view('CONFIG')}</div></Cell>
        </div></div>
      <div className="panel"><div className="title">Gate</div><Cell>
        {K({ label: 'THRESHOLD', value: c.gate, def: 0, text: `${Math.round(c.gate * 80 - 80)} dB`, onChange: gate => up({ gate }) })}
        <Btn on={c.gateOn} onClick={() => up({ gateOn: !c.gateOn })}>GATE</Btn>{view('GATE')}</Cell></div>
      <div className="panel"><div className="title">Dynamics</div><Cell>
        {K({ label: 'THRESHOLD', value: c.comp, def: 0, text: `${Math.round(-c.comp * 60)} dB`, onChange: comp => up({ comp }) })}
        <Btn on={c.compOn} onClick={() => up({ compOn: !c.compOn })}>COMP</Btn>{view('DYNAMICS')}</Cell></div>
    </div>

    <div className="hw panel flex flex-col"><div className="title">Equalizer</div>
      <div className="flex flex-1 items-center justify-between">
        <Btn title="Ganti tipe filter band terpilih" onClick={() => eq({ t: TYPES[(TYPES.indexOf(typeOf(b, s.band)) + 1) % TYPES.length] })}>MODE: {typeOf(b, s.band)}</Btn>
        <div className="grid grid-cols-2 items-center gap-x-4">
          <div className="col-span-2 justify-self-center">{K({ label: 'Q', value: b.q, def: 0.3, text: qVal(b.q).toFixed(1), onChange: q => eq({ q }) })}</div>
          <div className="mt-12">{K({ label: 'GAIN', value: b.g, text: `${eqDb(b.g).toFixed(1)} dB`, onChange: g => eq({ g }) })}</div>
          {K({ label: 'FREQ', value: b.f, def: [0.2, 0.4, 0.65, 0.82][s.band], text: fmtHz(b.f), onChange: f => eq({ f }) })}
        </div>
        <div className="flex flex-col gap-6">{[[3, 'HIGH'], [2, 'HIGH MID'], [1, 'LOW MID'], [0, 'LOW']].map(([i, l]) => <Btn key={i} on={s.band === i} onClick={() => s.set({ band: i })}>{l}</Btn>)}</div>
      </div>
      <div className="flex justify-between"><Btn on={c.eqOn} onClick={() => up({ eqOn: !c.eqOn })}>EQUALIZER</Btn>{view('EQ')}</div></div>

    <div className="hw panel flex flex-col justify-between"><div className="title">Bus sends</div>
      {[0, 1, 2, 3].map(i => { const n = s.bank * 4 + i; return <div key={i} className="flex items-center justify-between">
        {K({ label: `${n + 1}`, value: c.send[n], def: 0, text: fmtDb(c.send[n]), onChange: v => up({ send: c.send.map((x, j) => j === n ? v : x) }) })}
        <Btn on={s.bank === i} onClick={() => s.set({ bank: i })}>{['1-4', '5-8', '9-12', '13-16'][i]}</Btn></div> })}
      <div className="self-end">{view('SENDS')}</div></div>

    <div className="hw panel flex flex-col items-center justify-between"><div className="title w-full">Main bus</div>
      {K({ label: 'LEVEL', value: c.fader, def: 0.75, text: fmtDb(c.fader), onChange: fader => up({ fader }) })}
      <Btn disabled title="Mono bus belum tersedia">MONO BUS</Btn>
      {K({ label: 'PAN/BAL', value: c.pan, text: fmtPan(c.pan), onChange: pan => up({ pan }) })}
      <Btn on={input ? c.lr !== false : true} disabled={!input} onClick={() => up({ lr: c.lr === false })}>STEREO BUS</Btn>
      {view('MAIN')}</div>
  </>)
}
