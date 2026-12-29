import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { useMixer, BANDS } from '../store/mixerStore.js'
import useGroupMuted from '../useGroupMuted.js'
import useFader from '../useFader.js'
import { level, setTalk } from '../audio/AudioEngine.js'
import { fmtDb, fmtPan, fmtHz, gainDb, eqDb } from '../units.js'

let orbit
function Orbit() {
  const { camera, gl } = useThree()
  useEffect(() => {
    orbit = new OrbitControls(camera, gl.domElement)
    orbit.minDistance = 5; orbit.maxDistance = 45
    return () => orbit.dispose()
  }, [camera, gl])
  return null
}
const drag = (value, onChange) => e => {
  e.stopPropagation()
  orbit.enabled = false
  const y = e.clientY
  const move = ev => onChange(Math.min(1, Math.max(0, value + (y - ev.clientY) / 150)))
  const up = () => { orbit.enabled = true; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
}
function useCanvas(w, h, draw, key) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    return t
  }, [w, h])
  useEffect(() => { draw(tex.image.getContext('2d')); tex.needsUpdate = true }, [key])
  useEffect(() => () => tex.dispose(), [tex])
  return tex
}
function Label({ text, position, width = 0.9 }) {
  const map = useCanvas(256, 64, g => {
    g.clearRect(0, 0, 256, 64); g.fillStyle = '#eee'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText(text, 128, 44, 250)
  }, text)
  return <mesh position={position} rotation-x={-Math.PI / 2}><planeGeometry args={[width, width / 4]} /><meshBasicMaterial map={map} transparent /></mesh>
}
const Box = ({ size, color, metal = 0.2, rough = 0.6, ...p }) => <mesh castShadow receiveShadow {...p}><boxGeometry args={size} /><meshStandardMaterial color={color} metalness={metal} roughness={rough} /></mesh>
function Button({ position, on, color = '#f3a526', label, onClick }) {
  return <group position={position} onClick={e => { e.stopPropagation(); onClick() }}>
    <mesh position-y={on ? 0.05 : 0.1} castShadow><boxGeometry args={[0.55, 0.14, 0.32]} /><meshStandardMaterial color={on ? color : '#b9bcb6'} emissive={color} emissiveIntensity={on ? 0.7 : 0} /></mesh>
    <Label text={label} position={[0, 0.02, 0.32]} width={0.75} /></group>
}
function Knob({ position, value, onChange, label }) {
  return <group position={position}>
    <group rotation-y={-(value * 270 - 135) * Math.PI / 180} onPointerDown={drag(value, onChange)}>
      <mesh position-y={0.2} castShadow><cylinderGeometry args={[0.3, 0.36, 0.4, 24]} /><meshStandardMaterial color="#b3261e" roughness={0.35} /></mesh>
      <Box size={[0.06, 0.03, 0.26]} color="#fff" position={[0, 0.42, -0.16]} /></group>
    <Label text={label} position={[0, 0.02, 0.62]} width={1.3} /></group>
}
function Leds({ id, side, position }) {
  const ref = useRef()
  useFrame(() => {
    const d = level(id, side)
    ref.current.children.forEach((m, i) => { m.material.emissiveIntensity = d > i * 6 - 60 ? 1.6 : 0.05 })
  })
  return <group ref={ref} position={position}>{Array.from({ length: 10 }, (_, i) => {
    const c = i > 8 ? '#ff3020' : i > 6 ? '#ffd020' : '#20e060'
    return <mesh key={i} position={[0, 0.03, -i * 0.16]}><boxGeometry args={[0.2, 0.05, 0.1]} /><meshStandardMaterial color="#222" emissive={c} /></mesh>
  })}</group>
}
function Strip({ id, x }) {
  const c = useMixer(s => s.ch[id]), sel = useMixer(s => s.sel === id)
  const { set, update } = useMixer.getState()
  const [level3d, setLevel, send] = useFader(id)
  const grouped = useGroupMuted(id)
  // fader bermotor: bergeser halus menuju posisi baru
  const cap = useRef()
  useFrame((_, dt) => { const p = cap.current.position; p.z += (6.4 - level3d * 2.4 - p.z) * Math.min(1, dt * 9) })
  return <group position={[x, 0, 0]}>
    <Button position={[0, 0, -0.4]} label="SEL" on={sel} color="#3fd06a" onClick={() => set({ sel: id })} />
    <Leds id={id} position={[0, 0, 1.7]} />
    <Button position={[0, 0, 2.15]} label="SOLO" on={c.solo} color="#f4dc45" onClick={() => update(id, { solo: !c.solo })} />
    <Box size={[0.65, 0.06, 0.4]} color={c.color} position={[0, 0.03, 2.95]} />
    <Label text={c.name || c.label} position={[0, 0.07, 2.95]} width={0.8} />
    <Box size={[0.08, 0.04, 2.6]} color="#000" position={[0, 0.02, 5.25]} />
    <group ref={cap} onPointerDown={drag(level3d, setLevel)}>
      <Box size={[0.5, 0.4, 0.55]} color={send ? '#e0a020' : '#c9ccd0'} metal={0.4} rough={0.3} position-y={0.22} />
      <Box size={[0.52, 0.02, 0.06]} color="#111" position-y={0.43} /></group>
    <Button position={[0, 0, 3.45]} label="MUTE" on={c.mute || grouped} color="#e0332a" onClick={() => update(id, { mute: !c.mute })} />
  </group>
}
function Screen() {
  const c = useMixer(s => s.ch[s.sel])
  const map = useCanvas(512, 256, g => {
    g.fillStyle = '#07131f'; g.fillRect(0, 0, 512, 256)
    g.fillStyle = '#8fd8ff'; g.font = 'bold 26px Arial'; g.fillText(`${c.label} ${c.name}`, 16, 34)
    g.font = '20px Arial'
    ;[`Fader ${fmtDb(c.fader)}`, `Gain ${gainDb(c.gain).toFixed(1)} dB`, `Pan ${fmtPan(c.pan)}`, `Gate ${c.gateOn ? 'ON' : 'off'}`, `Comp ${c.compOn ? 'ON' : 'off'}`, `EQ ${c.eqOn ? 'ON' : 'off'}`].forEach((t, i) => g.fillText(t, 16 + (i % 3) * 170, 68 + Math.floor(i / 3) * 28))
    c.eq.forEach((b, i) => { g.fillText(`${BANDS[i]} ${fmtHz(b.f)}`, 16 + i * 124, 220); g.fillText(`${eqDb(b.g).toFixed(1)} dB`, 16 + i * 124, 244) })
  }, c)
  return <group position={[1.5, 1, -3.6]} rotation-x={0.6}>
    <Box size={[6.4, 3.4, 0.2]} color="#050505" />
    <mesh position-z={0.11}><planeGeometry args={[6, 3]} /><meshBasicMaterial map={map} toneMapped={false} /></mesh></group>
}
function Extras() {
  const s = useMixer()
  const knob = (label, value, onChange, position) => <Knob key={label} label={label} value={value} onChange={onChange} position={position} />
  return <group>
    {['monitor', 'phones', 'talk'].map((k, i) => knob(k.toUpperCase(), s[k], v => s.set({ [k]: v }), [9.6 + i * 1.6, 0, -4.4]))}
    {[['mono', 'MONO'], ['dim', 'DIM']].map(([k, l], i) => <Button key={k} label={l} on={s[k]} position={[9.6 + i, 0, -2.8]} onClick={() => s.set({ [k]: !s[k] })} />)}
    {['talkA', 'talkB'].map((k, i) => <Button key={k} label={i ? 'TALK B' : 'TALK A'} on={s[k]} color="#e0332a" position={[11.8 + i, 0, -2.8]} onClick={() => setTalk(k, !s[k]).catch(() => {})} />)}
    {[['rev', 'REVERB'], ['dly', 'DELAY'], ['dtime', 'TIME'], ['fb', 'FEEDBACK']].map(([k, l], i) => knob(l, s.fx[k], v => s.set({ fx: { ...s.fx, [k]: v } }), [12.9 + (i % 2) * 1.5, 0, -0.8 + Math.floor(i / 2) * 1.6]))}
    <Button label="SEND FDR" on={s.sof} position={[3.68, 0, 2.5]} onClick={() => s.set({ sof: !s.sof })} />
  </group>
}
function Controls() {
  const sel = useMixer(s => s.sel), c = useMixer(s => s.ch[s.sel]), band = useMixer(s => s.band), layer = useMixer(s => s.layer)
  const { set, update } = useMixer.getState()
  const up = p => update(sel, p)
  const b = c.eq[band]
  const eq = p => up({ eq: c.eq.map((e, i) => i === band ? { ...e, ...p } : e) })
  const send = i => v => up({ send: c.send.map((x, j) => j === i ? v : x) })
  const knobs = [['GAIN', c.gain, v => up({ gain: v })], ['LOW CUT', c.lowcut, v => up({ lowcut: v })], ['GATE', c.gate, v => up({ gate: v })], ['COMP', c.comp, v => up({ comp: v })], ['PAN', c.pan, v => up({ pan: v })],
    ['EQ FREQ', b.f, f => eq({ f })], ['EQ GAIN', b.g, g => eq({ g })], ['EQ Q', b.q, q => eq({ q })], ['REVERB 13', c.send[12], send(12)], ['DELAY 14', c.send[13], send(13)]]
  return <group>
    {knobs.map(([label, v, fn], i) => <Knob key={label} label={label} value={v} onChange={fn} position={[-8.6 + (i % 5) * 1.5, 0, -4.6 + Math.floor(i / 5) * 1.6]} />)}
    {[['GATE', 'gateOn'], ['COMP', 'compOn'], ['EQ', 'eqOn']].map(([l, k], i) => <Button key={k} label={l} on={c[k]} position={[-8.6 + i, 0, -1.6]} onClick={() => up({ [k]: !c[k] })} />)}
    {BANDS.map((l, i) => <Button key={l} label={l.toUpperCase()} on={band === i} color="#4aa8ff" position={[-5 + i, 0, -1.6]} onClick={() => set({ band: i })} />)}
    {[['ch1', '1-16'], ['ch17', '17-32'], ['aux', 'AUX/FX'], ['bus', 'BUS']].map(([id, l], i) => <Button key={id} label={l} on={layer === id} position={[-10.6, 0, 0.6 + i * 1.1]} onClick={() => set({ layer: id })} />)}
  </group>
}
export default function Mixer3D() {
  const layer = useMixer(s => s.layer), group = useMixer(s => s.group), muteOn = useMixer(s => s.muteOn)
  const [prefix, offset] = { ch1: ['ch', 0], ch17: ['ch', 16], aux: ['aux', 0], bus: ['bus', 0] }[layer]
  return <div className="h-[80vh] w-full touch-none">
    <Canvas shadows camera={{ position: [1, 15, 14], fov: 45 }}>
      <color attach="background" args={['#0c0d0f']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[6, 14, 8]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={10} shadow-camera-bottom={-10} />
      <pointLight position={[-10, 6, -6]} intensity={60} />
      <Box size={[27.6, 0.8, 13]} color="#131416" metal={0.4} position={[2.4, -0.45, 0.9]} />
      <Box size={[27, 0.1, 12.4]} color="#2f3338" position={[2.4, -0.06, 0.9]} />
      <Screen /><Controls /><Extras />
      {Array.from({ length: 16 }, (_, i) => <Strip key={i} id={prefix + (offset + i + 1)} x={-9.4 + i * 0.82} />)}
      {Array.from({ length: 8 }, (_, i) => { const id = group === 'dca' ? `dca${i + 1}` : `bus${(group === 'bus8' ? 8 : 0) + i + 1}`; return <Strip key={i} id={id} x={4.5 + i * 0.82} /> })}
      {[['dca', 'DCA'], ['bus0', 'BUS 1-8'], ['bus8', 'BUS 9-16']].map(([id, l], i) => <Button key={id} label={l} on={group === id} position={[3.68, 0, 3.6 + i * 0.9]} onClick={() => useMixer.getState().set({ group: id })} />)}
      {muteOn.map((v, i) => <Button key={i} label={`MG ${i + 1}`} on={v} color="#e0332a" position={[12.7 + (i % 2) * 0.8, 0, 3.6 + Math.floor(i / 2)]} onClick={() => useMixer.getState().set({ muteOn: muteOn.map((x, j) => j === i ? !x : x) })} />)}
      <Strip id="main" x={11.5} />
      <Leds id="mic" position={[7.1, 0, -2]} /><Label text="MIC" position={[7.1, 0.03, -1.6]} width={0.5} /><Label text="L" position={[7.6, 0.03, -1.6]} width={0.5} /><Label text="R" position={[8, 0.03, -1.6]} width={0.5} />
      <Leds id="main" side="L" position={[7.6, 0, -2]} /><Leds id="main" side="R" position={[8, 0, -2]} />
      <Orbit />
    </Canvas>
  </div>
}
