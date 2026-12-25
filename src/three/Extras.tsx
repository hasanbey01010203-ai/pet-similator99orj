import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DEFAULT_LOOK, type DollLook } from '../data/looks'
import { NPCS } from '../data/quests'
import { ZONES } from '../data/worlds'
import { LANDMARKS, LM_AT, SIDE_PARTS, SIDE_X, type Part } from '../game/landmarks'
import { ARENA, LAYOUTS, npcPos, RACE_POS, TOWER_POS, WHEEL_POS } from '../game/layout'
import { goalPos } from '../game/goal'
import { npcReady, npcState } from '../game/progress'
import { rt } from '../game/runtime'
import { useGame } from '../store/game'
import { useUI } from '../store/ui'
import { dollFace, useDoll } from './Doll'
import { ball, box, cone, cyl, GB, pillow, star, torus, type Built, type V3 } from './geo'
import { pegTex } from './textures'
import { Model, Sign } from './World'

const PI = Math.PI
const dummy = new THREE.Object3D()
export function addParts(b: GB, parts: Part[]) {
  for (const { s, p, d, c, r, glow } of parts) {
    const up: V3 = s === 'ball' || s === 'ring' ? p : [p[0], p[1] + d[1] / 2, p[2]]
    const g = s === 'box' ? box(...d) : s === 'cyl' ? cyl(d[0], d[2], d[1], 14) : s === 'cone' ? cone(d[0], d[1], d[0] < 1 ? 5 : 10) : s === 'ball' ? ball(d[0], 5) : torus(d[0], d[1], 6, 22)
    // eğik kutular (değirmen kanadı) tabanından döner
    if (r && s === 'box') {
      g.translate(0, d[1] / 2, 0)
      b.add(g, c, p, r, 1, glow)
    } else b.add(g, c, up, r, s === 'ball' ? [1, d[1] / d[0], 1] : 1, glow)
  }
  return b
}
const built = new Map<string, Built>()
const once = (k: string, f: () => GB) => {
  if (!built.has(k)) built.set(k, f().build())
  return built.get(k)!
}
function Spinner({ g, p, axis, speed, bob = 0 }: { g: Built; p: V3; axis: 'x' | 'y' | 'z'; speed: number; bob?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    ref.current!.rotation[axis] = rt.t * speed
    ref.current!.position.y = p[1] + Math.sin(rt.t * 1.6) * bob
  })
  return <group ref={ref} position={p}><Model g={g} /></group>
}
const padGeo = (c: string) =>
  once('pad' + c, () => new GB().add(cyl(1, 1.1, 0.3, 20), '#ffffff', [0, 0.15, 0]).add(cyl(0.86, 0.86, 0.12, 20), c, [0, 0.32, 0], [0, 0, 0], 1, true).add(cone(0.4, 0.3, 4), '#ffffff', [0, 0.46, 0], [0, PI / 4, 0], 1, true))
const liftGeo = (c: string, hx: number, hz: number) => once(['lift', c, hx, hz].join(), () => new GB().add(box(hx * 2, 0.35, hz * 2), '#c9d4ea', [0, -0.18, 0]).add(box(hx * 2 + 0.16, 0.14, hz * 2 + 0.16), c, [0, -0.08, 0], [0, 0, 0], 1, true))
const balloonGeo = () =>
  once('balloon', () => {
    const b = new GB().add(box(3.6, 0.35, 3.6), '#c98a4e', [0, -0.18, 0])
    for (const [x, z, w, d] of [[1.72, 0, 0.16, 3.6], [-1.72, 1.2, 0.16, 1.2], [-1.72, -1.2, 0.16, 1.2], [0, -1.72, 3.6, 0.16]]) b.add(box(w, 0.9, d), '#a9673a', [x, 0.4, z])
    for (const x of [-1.6, 1.6]) for (const z of [-1.6, 1.6]) b.add(cyl(0.05, 0.05, 4.4, 5), '#fff0d6', [x, 2.6, z])
    for (let i = 0; i < 8; i++) b.add(pillow(1.25, 3.3, 1.25, 2.2, 5), i % 2 ? '#ff5fa8' : '#ffe14d', [Math.cos(i * 0.785) * 2.1, 8, Math.sin(i * 0.785) * 2.1])
    b.add(ball(2.9, 6), '#ff8fc7', [0, 8.2, 0], [0, 0, 0], [1, 1.12, 1])
    b.add(cone(0.4, 1.1, 8), '#ffb52e', [0, 4, 0], [0, 0, 0], 1, true)
    return b
  })
function MoverView({ world, i }: { world: number; i: number }) {
  const m = LAYOUTS[world].movers[i]
  const ref = useRef<THREE.Group>(null)
  useFrame(() => void (ref.current!.position.y = m.floor.y))
  return <group ref={ref} position={[m.x, m.y0, m.z]}><Model g={m.kind === 'balloon' ? balloonGeo() : liftGeo(m.c, m.hx, m.hz)} /></group>
}
/** Bölgenin simge yapısı, yan parkuru, minderleri ve kasabalısı */
export function ZoneExtras({ zone }: { zone: number }) {
  const z = ZONES[zone]
  const L = LAYOUTS[z.world]
  const [lx, lz] = LM_AT(zone)
  const cz = lz + 20
  const mark = LANDMARKS[zone]
  const inZone = (o: { z: number }) => Math.abs(o.z - cz) < 46
  return (
    <group>
      <Model g={once('lm' + zone, () => addParts(new GB(), mark.parts))} position={[lx, 0, lz]} />
      {mark.spins.map((s, i) => <group key={i} position={[lx, 0, lz]}><Spinner g={once(`sp${zone}.${i}`, () => addParts(new GB(), s.parts))} {...s} /></group>)}
      {SIDE_PARTS[zone].length > 0 && <Model g={once('side' + zone, () => addParts(new GB(), SIDE_PARTS[zone]))} position={[SIDE_X, 0, cz]} />}
      {L.pads.map((p, i) => inZone(p) && !p.hidden && <Model key={i} g={padGeo(p.c)} position={[p.x, p.y - 0.25, p.z]} scale={[p.r, 1, p.r]} />)}
      {L.movers.map((m, i) => inZone(m) && <MoverView key={i} world={z.world} i={i} />)}
      <NpcView zone={zone} />
    </group>
  )
}

const markGeo = (k: '!' | '?') =>
  once('mark' + k, () => {
    const b = new GB()
    const c = k === '!' ? '#ffd23f' : '#5fe07a'
    if (k === '!') b.add(cone(0.26, 1, 8), c, [0, 0.75, 0], [PI, 0, 0], 1, true)
    else b.add(star(0.62), c, [0, 0.75, 0], [0, 0, 0], 1, true)
    return k === '!' ? b.add(ball(0.2, 4), c, [0, -0.02, 0], [0, 0, 0], 1, true) : b
  })
export function DollView({ look, wave = 0 }: { look: DollLook; wave?: number }) {
  const d = useDoll(look)
  const arm = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  useFrame(() => {
    const t = rt.t + wave
    arm.current!.rotation.z = -0.15 - Math.max(0, Math.sin(t * 0.7)) * (2.3 + Math.sin(t * 9) * 0.25)
    head.current!.rotation.y = Math.sin(t * 0.8) * 0.2
    body.current!.position.y = 0.86 + Math.abs(Math.sin(t * 2)) * 0.05
  })
  return (
    <group ref={body} position-y={0.86}>
      <Model g={d.torso} />
      {d.back && <Model g={d.back} />}
      <group ref={head} position-y={1}>
        <Model g={d.head} />
        <mesh geometry={d.face} material={dollFace()} position-y={0.44} />
      </group>
      <Model g={d.arm} position={[0.6, 0.86, 0]} rotation={[0, 0, 0.12]} />
      <group ref={arm} position={[-0.6, 0.86, 0]}><Model g={d.arm} /></group>
      <Model g={d.leg} position={[0.23, 0, 0]} />
      <Model g={d.leg} position={[-0.23, 0, 0]} />
    </group>
  )
}
function NpcView({ zone }: { zone: number }) {
  const n = NPCS[zone]
  const [x, z] = npcPos(zone)
  const ready = useGame((s) => npcReady(s, zone))
  const fresh = useGame((s) => !npcState(s, zone).on && npcState(s, zone).i < n.quests.length)
  const root = useRef<THREE.Group>(null)
  const mark = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const near = Math.hypot(rt.pos.x - x, rt.pos.z - z) < 14
    const want = near ? Math.atan2(rt.pos.x - x, rt.pos.z - z) : -PI / 2
    const g = root.current!
    g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 5)
    if (mark.current) {
      mark.current.position.y = 3.9 + Math.sin(rt.t * 3) * 0.15
      mark.current.rotation.y = rt.t * 1.5
    }
  })
  return (
    <group position={[x, 0, z]} scale={n.size ?? 1.1}>
      <mesh rotation-x={-PI / 2} position-y={0.05}>
        <circleGeometry args={[1.5, 24]} />
        <meshBasicMaterial color={ZONES[zone].theme.edge} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <group ref={root}><DollView look={n.look} wave={zone * 2} /></group>
      {(ready || fresh) && <group ref={mark} position-y={3.9}><Model g={markGeo(ready ? '?' : '!')} /></group>}
    </group>
  )
}

// ---------------------------------------------------------------- yıldızlar
const starGeo = () => once('star', () => new GB().add(star(0.85), '#ffe14d', [0, 0, 0.1], [0, 0, 0], 1, true).add(star(0.85), '#ffe14d', [0, 0, -0.1], [0, PI, 0], 1, true).add(star(0.55), '#fffbd0', [0, 0, 0.14], [0, 0, 0], 1, true).add(star(0.55), '#fffbd0', [0, 0, -0.14], [0, PI, 0], 1, true))
export function Stars({ world }: { world: number }) {
  const got = useGame((s) => s.stars)
  const list = LAYOUTS[world].stars.filter((s) => !got.includes(s.id))
  const ref = useRef<THREE.Group>(null)
  useFrame(() =>
    ref.current?.children.forEach((c, i) => {
      c.rotation.y = rt.t * 2 + i
      c.visible = Math.abs(c.position.z - rt.pos.z) < 90
    }),
  )
  return <group ref={ref}>{list.map((s) => <group key={s.id} position={[s.x, s.y, s.z]}><Model g={starGeo()} /></group>)}</group>
}

// ---------------------------------------------------------------- meydandaki kule ve çark, arena
const towerGeo = () =>
  once('tower', () => {
    const b = new GB()
    for (let i = 0; i < 6; i++) {
      const r = 2.7 - i * 0.28
      b.add(cyl(r, r + 0.12, 2, 10), i % 2 ? '#6a5bb0' : '#7d6cc9', [0, 1 + i * 2, 0])
      b.add(cyl(r + 0.25, r + 0.25, 0.3, 10), '#ffd23f', [0, 2 + i * 2, 0])
      if (i) for (let k = 0; k < 4; k++) b.add(box(0.5, 0.8, 0.12), '#ffe88a', [Math.sin(k * 1.57) * r, 1 + i * 2, Math.cos(k * 1.57) * r], [0, k * 1.57, 0], 1, true)
    }
    b.add(cone(2, 2.8, 10), '#ff5f8a', [0, 13.4, 0])
    b.add(ball(0.4, 4), '#ffe14d', [0, 15, 0], [0, 0, 0], 1, true)
    b.add(box(1.8, 2.6, 0.3), '#2a1840', [0, 1.3, -2.75])
    return b.add(torus(1, 0.22, 6, 16, PI), '#ffd23f', [0, 2.2, -2.8])
  })
export const WHEEL_COLORS = ['#ffc533', '#4fc3ff', '#ff5f6d', '#ff9f1c', '#2f8fe0', '#5fd068', '#b45cff', '#ff4fa8']
const wheelGeo = () =>
  once('wheel', () => {
    const b = new GB()
    WHEEL_COLORS.forEach((c, i) => {
      const g = new THREE.CylinderGeometry(3, 3, 0.4, 6, 1, false, (i * PI) / 4, PI / 4)
      b.add(g, c, [0, 0, 0], [PI / 2, 0, 0])
    })
    for (let i = 0; i < 16; i++) b.add(ball(0.16, 3), '#fffbe0', [Math.sin(i * 0.3927) * 2.95, Math.cos(i * 0.3927) * 2.95, 0], [0, 0, 0], 1, true)
    return b.add(torus(3.05, 0.2, 6, 28), '#ffd23f').add(cyl(0.6, 0.6, 0.8, 14), '#ffffff', [0, 0, 0], [PI / 2, 0, 0])
  })
const standGeo = () => once('stand', () => new GB().add(box(4.6, 0.7, 2.6), '#ff5fa8', [0, 0.35, 0]).add(box(0.6, 4.4, 0.6), '#ffffff', [0, 2.4, 0.7]).add(cone(0.4, 0.8, 4), '#ff3f5f', [0, 7.5, -0.4], [PI, 0, 0]))
export function PlazaExtras() {
  return (
    <>
      <Model g={towerGeo()} position={[TOWER_POS[0], 0, TOWER_POS[1]]} rotation={[0, PI - 0.7, 0]} />
      <group position={[WHEEL_POS[0], 0, WHEEL_POS[1]]} rotation-y={0.7}>
        <Model g={standGeo()} />
        <Spinner g={wheelGeo()} p={[0, 4.4, 0]} axis="z" speed={0.5} />
      </group>
      <Tag at={[TOWER_POS[0], 9, TOWER_POS[1]]} title="Sonsuz Kule" sub="Kat kat yüksel" bg="#6a4fd1" />
      <Tag at={[WHEEL_POS[0], 9, WHEEL_POS[1]]} title="Şans Çarkı" sub="10 dakikada bir bedava" bg="#ff4fa8" />
    </>
  )
}
/** Kameraya dönen, çok yaklaşınca kaybolan tabela */
export function Tag({ at, w = 6, ...p }: { at: V3; w?: number; title: string; sub?: string; bg: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    const g = ref.current!
    g.rotation.y = rt.cam.yaw
    const d = Math.hypot(camera.position.x - at[0], camera.position.z - at[2])
    g.visible = d > 9
  })
  return <group ref={ref} position={at}><Sign {...p} w={w} /></group>
}
export function RaceStart({ world }: { world: number }) {
  const g = once('raceflag', () => {
    const b = new GB()
    for (const x of [-1.6, 1.6]) b.add(cyl(0.14, 0.14, 4.2, 8), '#ffffff', [x, 2.1, 0])
    for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) b.add(box(0.42, 0.42, 0.1), (i + k) % 2 ? '#2b2030' : '#ffffff', [-1.47 + i * 0.42, 3.6 + k * 0.42, 0])
    return b.add(cyl(1.9, 2, 0.2, 20), '#4fc3ff', [0, 0.1, 0])
  })
  return <Model key={world} g={g} position={[RACE_POS[0], 0, RACE_POS[1]]} rotation={[0, -0.8, 0]} />
}
const hoop = (on: boolean) => once('hoop' + on, () => new GB().add(torus(4, 0.4, 8, 28), on ? '#ffe14d' : '#4fc3ff', [0, 0, 0], [0, 0, 0], 1, true).add(torus(4, 0.16, 6, 28), '#ffffff', [0, 0, 0.36], [0, 0, 0], 1, true))
export function RaceView() {
  const race = useUI((s) => s.race)
  if (!race || !rt.race) return null
  const r = rt.race.rings
  return (
    <>
      {r.slice(race.i, race.i + 3).map(([x, z], k) => {
        const [px, pz] = r[race.i + k - 1] ?? [0, 34]
        return <Model key={race.i + k} g={hoop(k === 0)} position={[x, 3.4, z]} rotation={[0, Math.atan2(x - px, z - pz), 0]} scale={k ? 0.9 : 1} />
      })}
    </>
  )
}
export function Arena() {
  const on = useUI((s) => s.tower !== null)
  const map = useMemo(() => {
    const t = pegTex(['#4a3a7e', '#58469a', '#3e3070', '#6552ad']).clone()
    t.repeat.set(4, 4)
    t.needsUpdate = true
    return t
  }, [])
  const walls = once('arena', () => {
    const b = new GB()
    for (let i = 0; i < 28; i++) {
      const s = i % 4
      const k = (Math.floor(i / 4) - 3) * 5.6
      const p: V3 = s === 0 ? [k, 4, -20] : s === 1 ? [k, 4, 20] : s === 2 ? [-20, 4, k] : [20, 4, k]
      b.add(box(5.4, 8 + (i % 3), 2), i % 3 ? '#6a5bb0' : '#7d6cc9', p, [0, s > 1 ? PI / 2 : 0, 0])
      b.add(box(1, 1.6, 2.2), '#ffd84f', [p[0], 5, p[2]], [0, s > 1 ? PI / 2 : 0, 0], 1, true)
    }
    b.add(cyl(6.6, 7, 0.3, 30), '#ffd23f', [0, 0.05, -4])
    return b.add(cyl(6, 6, 0.36, 30), '#6a4fd1', [0, 0.06, -4])
  })
  if (!on) return null
  return (
    <group position={[ARENA.x, 0, ARENA.z]}>
      <mesh rotation-x={-PI / 2} receiveShadow><planeGeometry args={[42, 42]} /><meshStandardMaterial map={map} roughness={0.9} /></mesh>
      <Model g={walls} />
    </group>
  )
}

// ---------------------------------------------------------------- etkinlik görüntüleri
const THIEF: DollLook = { ...DEFAULT_LOOK, hair: '#2b2030', style: 'kel', outfit: 'gece', hat: 'kasket', back: 'canta', glasses: true }
const BAL = ['#ff5f7e', '#ffd23f', '#4fc3ff', '#5fd068', '#b45cff', '#ff9f1c']
const giftGeo = (i: number) =>
  once('gift' + i, () => new GB().add(ball(0.85, 5), BAL[i], [0, 1.2, 0], [0, 0, 0], [1, 1.15, 1]).add(cone(0.16, 0.24, 6), BAL[i], [0, 0.18, 0]).add(cyl(0.03, 0.03, 0.9, 4), '#ffffff', [0, -0.3, 0]).add(box(0.7, 0.6, 0.7), '#ffffff', [0, -1, 0]).add(box(0.74, 0.62, 0.18), BAL[(i + 2) % 6], [0, -1, 0]))
export function EventsView() {
  const ev = useUI((s) => s.event?.name)
  const thief = useRef<THREE.Group>(null)
  const bal = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    const h = rt.thief
    if (thief.current) {
      thief.current.visible = h.on
      thief.current.position.set(h.x, Math.abs(Math.sin(h.phase * 0.5)) * 0.5, h.z)
      thief.current.rotation.y = h.yaw
    }
    bal.current.forEach((g, i) => {
      const b = rt.balloons.find((o) => o.c === i)
      if (!g) return
      g.visible = !!b
      if (b) g.position.set(b.x, b.y + Math.sin(rt.t * 1.8 + b.ph) * 0.35, b.z)
    })
  })
  return (
    <>
      <group ref={thief} visible={false}>{ev === 'Coin Hırsızı' && <><DollView look={THIEF} /><mesh rotation-x={-PI / 2} position-y={0.1}><ringGeometry args={[1.6, 2.1, 28]} /><meshBasicMaterial color="#ff3f5f" toneMapped={false} /></mesh></>}</group>
      {ev === 'Hediye Balonları' && BAL.map((_, i) => <group key={i} ref={(g) => void (bal.current[i] = g)} visible={false}><Model g={giftGeo(i)} /></group>)}
    </>
  )
}

// ---------------------------------------------------------------- hedefi gösteren ok ve ışık
const arrowGeo = () => once('arrow', () => new GB().add(cone(0.5, 0.9, 4), '#ffe14d', [0, 0, 0.9], [PI / 2, 0, 0], 1, true).add(box(0.36, 0.36, 0.9), '#ffe14d', [0, 0, 0.1], [0, 0, 0], 1, true))
export function Guide() {
  const arrow = useRef<THREE.Group>(null)
  const beam = useRef<THREE.Mesh>(null)
  const at = useRef<{ p: V3 | null; t: number }>({ p: null, t: 0 })
  useFrame((_, dt) => {
    const o = at.current
    o.t -= dt
    if (o.t < 0) {
      o.t = 0.25
      o.p = goalPos()
    }
    const p = o.p
    const d = p ? Math.hypot(p[0] - rt.pos.x, p[2] - rt.pos.z) : 0
    const show = !!p && useUI.getState().hatch === null
    arrow.current!.visible = show && d > 7
    beam.current!.visible = show && d > 3
    if (!p) return
    arrow.current!.position.set(rt.pos.x, rt.pos.y + 4.9 + rt.rideY + Math.sin(rt.t * 4) * 0.12, rt.pos.z)
    arrow.current!.rotation.y = Math.atan2(p[0] - rt.pos.x, p[2] - rt.pos.z)
    beam.current!.position.set(p[0], p[1] + 15, p[2])
    ;(beam.current!.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(rt.t * 3) * 0.06
  })
  return (
    <>
      <group ref={arrow} visible={false}><Model g={arrowGeo()} cast={false} /></group>
      <mesh ref={beam} visible={false}>
        <cylinderGeometry args={[1.1, 1.5, 30, 14, 1, true]} />
        <meshBasicMaterial color="#ffe14d" transparent opacity={0.24} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </>
  )
}

// ---------------------------------------------------------------- hava: bulutlar ve uçuşan parçacıklar
const AIR: [string, number][] = [['#ffffff', 0.5], ['#fff0b8', 0.3], ['#8fe8ff', 0.7], ['#ffffff', -1.6], ['#ffb0e0', -0.9], ['#ffe6b0', 0.5], ['#ffffff', 0.4], ['#36ffe0', 1.4], ['#a8ffe8', 1], ['#ff8bf4', 1.8], ['#ffe88a', 0.6], ['#ffce7a', 0.8]]
const N = 70
export function Ambient() {
  const zone = useUI((s) => s.zone)
  const ref = useRef<THREE.InstancedMesh>(null)
  const seed = useMemo(() => Array.from({ length: N }, (_, i) => [(i * 0.6180339) % 1, (i * 0.7548776) % 1, (i * 0.5698402) % 1]), [])
  const [c, v] = AIR[zone]
  useFrame(() => {
    const m = ref.current!
    const w = (x: number, r: number) => x - Math.floor(x / r) * r
    seed.forEach(([a, b, e], i) => {
      // oyuncuyla birlikte sarmalanan kutu: parçacıklar hep çevrede
      const x = rt.pos.x - 26 + w(a * 52 + Math.sin(rt.t * 0.6 + i) * 2 - rt.pos.x, 52)
      const z = rt.pos.z - 26 + w(b * 52 + Math.cos(rt.t * 0.5 + i) * 2 - rt.pos.z, 52)
      dummy.position.set(x, w(e * 15 + rt.t * v, 15) + 0.4, z)
      dummy.rotation.set(rt.t + i, rt.t * 0.7, i)
      dummy.scale.setScalar(0.07 + (i % 4) * 0.025)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <octahedronGeometry args={[1]} />
      <meshBasicMaterial color={c} toneMapped={false} transparent opacity={0.85} />
    </instancedMesh>
  )
}
const cloudGeo = () => once('cloud', () => new GB().add(pillow(6, 1.6, 3.4, 4, 5), '#ffffff').add(pillow(3.4, 1.9, 2.6, 4, 5), '#ffffff', [-1, 1.6, 0]).add(pillow(2, 1.2, 2, 4, 4), '#ffffff', [3, 1, 0.4]))
export function Clouds() {
  const dark = useUI((s) => !!ZONES[s.zone].theme.stars)
  const ref = useRef<THREE.InstancedMesh>(null)
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, fog: false, toneMapped: false }), [])
  mat.color.set(dark ? '#5a4a8f' : '#ffffff')
  mat.opacity = dark ? 0.35 : 0.9
  useFrame(() => {
    for (let i = 0; i < 16; i++) {
      const x = ((i * 47 + rt.t * (1 + (i % 3) * 0.4)) % 360) - 180
      dummy.position.set(rt.pos.x + x, 44 + (i % 5) * 7, rt.pos.z - 170 + ((i * 83) % 340))
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1.1 + (i % 4) * 0.4)
      dummy.updateMatrix()
      ref.current!.setMatrixAt(i, dummy.matrix)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[cloudGeo().solid, mat, 16]} frustumCulled={false} />
}
