import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { EGG_BY_ID } from '../data/eggs'
import { fmt } from '../data/meta'
import { WORLDS, zoneCost, zoneCurrency, ZONES, type DecorKind } from '../data/worlds'
import { BANK_POS, eggPos, GATE_HALF, ISLAND, LAYOUTS, NEEDLE, OBBY, PANEL_POS, PATH_HALF, PLAZA, plazaRow, rng, WATERFALL, ZL, zoneCz, ZW, type DecorItem } from '../game/layout'
import { eggLocked } from '../game/actions'
import { rt } from '../game/runtime'
import { useGame } from '../store/game'
import { useUI } from '../store/ui'
import { Arena, PlazaExtras, RaceStart, Stars, Tag, ZoneExtras } from './Extras'
import { pillow, type Built } from './geo'
import { bankGeo, boothGeo, HOUSE_KINDS, houseGeo, decorGeo, eggShell, gateGeo, lockGeo, machineGeo, needleGeo, ringGeo, spoolGeo } from './models'
import { blockMat, glowMat } from './petModel'
import { canvasTex, glowTex, memoTex, pegTex, ribbonTex, signTex, swirlTex, veilTex } from './textures'

type V = [number, number, number]
export function Model({ g, cast = true, ...p }: { g: Built; cast?: boolean; position?: V; rotation?: V; scale?: number | V }) {
  return (
    <group {...p}>
      {g.solid && <mesh geometry={g.solid} material={blockMat()} castShadow={cast} receiveShadow />}
      {g.glow && <mesh geometry={g.glow} material={glowMat()} />}
    </group>
  )
}
const dummy = new THREE.Object3D()
const tint = new THREE.Color()
const NO_SHADOW = new Set<DecorKind>(['tuft', 'shell', 'flower', 'crystalStar'])
function DecorSet({ kind, items }: { kind: DecorKind; items: DecorItem[] }) {
  const g = decorGeo(kind)
  const a = useRef<THREE.InstancedMesh>(null)
  const b = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    for (const m of [a.current, b.current]) {
      if (!m) continue
      items.forEach((d, i) => {
        dummy.position.set(d.x, d.y, d.z)
        dummy.rotation.set(0, d.rot, 0)
        dummy.scale.setScalar(d.s)
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
        const v = 0.86 + ((i * 37) % 10) * 0.016
        if (m === a.current) m.setColorAt(i, kind === 'flower' ? tint.set(['#ffd1e6', '#fff3b0', '#ffffff', '#d6c4ff', '#ffb8a0'][i % 5]) : tint.setRGB(v, v, v))
      })
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [items, kind])
  const far = items[0]?.y !== 0
  return (
    <>
      {g.solid && <instancedMesh ref={a} args={[g.solid, blockMat(), items.length]} castShadow={!far && !NO_SHADOW.has(kind)} receiveShadow={!far} />}
      {g.glow && <instancedMesh ref={b} args={[g.glow, glowMat(), items.length]} />}
    </>
  )
}

const quilt = (pal: readonly string[], w: number, d: number) => {
  const t = pegTex(pal).clone()
  t.repeat.set(w / 10, d / 10)
  t.needsUpdate = true
  return t
}
function Slab({ x, z, hx, hz, y, pal, edge }: { x: number; z: number; hx: number; hz: number; y: number; pal: readonly string[]; edge: string }) {
  const map = useMemo(() => quilt(pal, hx * 2, hz * 2), [pal, hx, hz])
  return (
    <group position={[x, y, z]}>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[hx * 2, hz * 2]} />
        <meshStandardMaterial map={map} roughness={0.95} envMapIntensity={0.3} />
      </mesh>
      <mesh position-y={-1.55}>
        <boxGeometry args={[hx * 2 + 0.6, 3, hz * 2 + 0.02]} />
        <meshStandardMaterial color={edge} roughness={1} />
      </mesh>
    </group>
  )
}
interface Block { x: number; y: number; z: number; w: number; h: number; d: number; c: string; k: number }
interface House { x: number; y: number; z: number; rot: number; s: number; v: number }
interface Wall { blocks: Block[]; houses: House[] }

/**
 * Dev duvar: kalın gövde, çıkıntılı ayaklar, taş kuşaklar, üstte mazgal.
 * Yüzündeki balkonlarda ve tepesinde evler durur. Duvar kendi +z yönüne bakar; ox/oz/rot ile yerine oturur.
 */
function bigWall(out: Wall, len: number, ox: number, oz: number, rot: number, seed: number, body: string, top: string, h = 20, faceHouses = true) {
  if (len < 1) return
  const r = rng(seed + 90)
  const turned = Math.abs(Math.sin(rot)) > 0.5
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  const put = (x: number, y: number, z: number, w: number, hh: number, d: number, col: string, k = 1) =>
    out.blocks.push({ x: ox + x * c + z * s, y, z: oz - x * s + z * c, w: turned ? d : w, h: hh, d: turned ? w : d, c: col, k })
  const home = (x: number, y: number, z: number, sc: number) =>
    out.houses.push({ x: ox + x * c + z * s, y, z: oz - x * s + z * c, rot, s: sc, v: Math.floor(r() * HOUSE_KINDS) })
  const n = Math.max(1, Math.round(len / 11.5))
  const w = len / n
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (i + 0.5) * w
    const hh = h + Math.floor(r() * 3) * 2
    put(x, hh / 2 - 1.5, -6, w, hh + 3, 12, body, 0.86 + (i % 2) * 0.07)
    put(x, hh + 0.4, -6, w + 0.1, 0.8, 12.8, top)
    put(x, 1, 0.15, w, 2, 0.5, body, 0.66)
    put(x, h * 0.42, 0.1, w, 0.7, 0.4, body, 0.66)
    // ayak
    put(x - w / 2, hh / 2, 0.2, 1.5, hh, 0.9, body, 0.72)
    // mazgal dişleri
    for (let q = 0; q < 3; q++) put(x - w / 3 + (q * w) / 3, hh + 1.4, 0, w / 6, 1.3, 0.9, top, 0.9)
    // yüzdeki balkonlu ev
    if (faceHouses && w > 7) {
      const y = 5.2 + (i % 2) * 3.4
      put(x, y - 0.3, 1, 7.4, 0.6, 3.4, top, 0.95)
      for (const q of [-1, 1]) put(x + q * 2.6, y - 1.2, 0.6, 0.6, 1.4, 1.4, body, 0.6)
      home(x, y, 0.2, 1)
    }
    // tepedeki ev
    if (w > 7) home(x + (r() - 0.5) * 2, hh + 0.8, -4.6 - r() * 2, 1.45 + r() * 0.5)
  }
}
function WallView({ wall }: { wall: Wall }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const kinds = useMemo(() => Array.from({ length: HOUSE_KINDS }, (_, v) => wall.houses.filter((o) => o.v === v)), [wall])
  useLayoutEffect(() => {
    const m = ref.current!
    wall.blocks.forEach((o, i) => {
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(o.x, o.y, o.z)
      dummy.scale.set(o.w, o.h, o.d)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      m.setColorAt(i, tint.set(o.c).multiplyScalar(o.k))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [wall])
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, wall.blocks.length]} receiveShadow>
        <boxGeometry />
        <meshStandardMaterial roughness={0.75} />
      </instancedMesh>
      {kinds.map((o, v) => o.length > 0 && <Houses key={v} v={v} items={o} />)}
    </>
  )
}
function Houses({ v, items }: { v: number; items: House[] }) {
  const g = houseGeo(v)
  const a = useRef<THREE.InstancedMesh>(null)
  const b = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    for (const m of [a.current!, b.current!]) {
      items.forEach((o, i) => {
        dummy.position.set(o.x, o.y, o.z)
        dummy.rotation.set(0, o.rot, 0)
        dummy.scale.setScalar(o.s)
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
      })
      m.instanceMatrix.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [items])
  return (
    <>
      <instancedMesh ref={a} args={[g.solid, blockMat(), items.length]} />
      <instancedMesh ref={b} args={[g.glow, glowMat(), items.length]} />
    </>
  )
}
/** Sahanın iki yanındaki duvarlar; gap verilen yanda gizli geçit için açıklık bırakır */
function sideWalls(from: number, to: number, seed: number, body: string, top: string, gap?: { s: number; a: number; b: number }) {
  const out: Wall = { blocks: [], houses: [] }
  for (const s of [-1, 1]) {
    const parts = gap?.s === s ? [[from, gap.a], [gap.b, to]] : [[from, to]]
    for (const [a, b] of parts) bigWall(out, b - a, s * (ZW / 2), (a + b) / 2, s > 0 ? -Math.PI / 2 : Math.PI / 2, seed + s * 7 + Math.round(a), body, top)
  }
  return out
}
const pathPal = (g: string): [string, string] => {
  const m = (k: number) => '#' + new THREE.Color(g).lerp(new THREE.Color(new THREE.Color(g).getHSL({ h: 0, s: 0, l: 0 }).l > 0.25 ? '#fff0cf' : '#a9a4e6'), k).getHexString()
  return [m(0.72), m(0.6)]
}
function Path({ z, len, ground }: { z: number; len: number; ground: string }) {
  const map = useMemo(() => quilt(pathPal(ground), PATH_HALF * 2, len), [ground, len])
  return (
    <group position={[0, 0, z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03} receiveShadow>
        <planeGeometry args={[PATH_HALF * 2, len]} />
        <meshStandardMaterial map={map} roughness={0.8} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (PATH_HALF + 0.3), 0.1, 0]} receiveShadow>
          <boxGeometry args={[0.6, 0.3, len]} />
          <meshStandardMaterial color={pathPal(ground)[0]} roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

/** Sırt sırta iki yüz: tabela arkadan da düz okunur */
let signG: THREE.BufferGeometry | undefined
const signGeo = () => (signG ??= mergeGeometries([new THREE.PlaneGeometry().translate(0, 0, 0.01), new THREE.PlaneGeometry().rotateY(Math.PI).translate(0, 0, -0.01)]))
export function Sign({ title, sub = '', bg, w = 6, ...p }: { title: string; sub?: string; bg: string; w?: number; position?: V; rotation?: V }) {
  const t = signTex(title, sub, bg)
  return (
    <mesh {...p} geometry={signGeo()} scale={[w, w * 0.3125, 1]}>
      <meshBasicMaterial map={t} transparent toneMapped={false} alphaTest={0.1} />
    </mesh>
  )
}

function EggStand({ eggId, x, y, z }: { eggId: string; x: number; y: number; z: number }) {
  const egg = EGG_BY_ID[eggId]
  const locked = useGame((s) => eggLocked(eggId, s.maxZone))
  const ref = useRef<THREE.Group>(null)
  const face = useRef<THREE.Group>(null)
  const cols: [string, string] = locked ? ['#8d8599', '#5d5569'] : egg.colors
  useFrame(({ camera }) => {
    const o = ref.current
    if (!o || !face.current) return
    // kamera tabelanın dibindeyken ekranı kapatmasın
    face.current.visible = Math.hypot(camera.position.x - x, camera.position.z - z) > 8.5
    const near = !locked && Math.hypot(rt.pos.x - x, rt.pos.z - z) < 6
    o.position.y = 3.35 + (locked ? 0 : Math.sin(rt.t * 2 + x) * 0.12)
    o.rotation.y = locked ? 0 : rt.t * 0.6
    o.rotation.z = near ? Math.sin(rt.t * 14) * 0.07 : 0
    // tabela her yönden okunur
    face.current.rotation.y = rt.cam.yaw
  })
  return (
    <group position={[x, y, z]}>
      <Model g={spoolGeo(cols[1])} />
      <group ref={ref} scale={egg.secret ? 1.45 : 1.25}>
        <Model g={eggShell(true, ...cols)} />
        <Model g={eggShell(false, ...cols)} />
      </group>
      {!locked && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.05}>
          <planeGeometry args={[9, 9]} />
          <meshBasicMaterial map={glowTex()} color={egg.secret ? '#ffe14d' : egg.colors[1]} transparent opacity={0.6} depthWrite={false} />
        </mesh>
      )}
      <group ref={face}>
        {locked && <Model g={lockGeo()} position={[0, 2.9, 1.75]} />}
        <Sign position={[0, 6.4, 0]} title={egg.name} sub={locked ? `Kilitli: Bölge ${egg.zone + 1}` : `${fmt(egg.cost)} ${WORLDS[egg.world].currency}`} bg={locked ? '#6d6579' : egg.secret ? '#7a3fd1' : '#ff7a59'} />
      </group>
    </group>
  )
}

/** Meydan tabelası yalnızca uzaktan, önünden bakınca görünür; kameranın önünü kapatmaz */
function PlazaSign() {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    if (ref.current) ref.current.visible = camera.position.z < PLAZA.z0 - 12 && rt.pos.z < PLAZA.z0 - 2
  })
  return (
    <group ref={ref}>
      <Sign position={[0, 9.4, PLAZA.z0 + 0.1]} rotation={[0, Math.PI, 0]} w={17} title="YUMURTA MEYDANI" sub="Tüm yumurtalar burada" bg="#ff7a59" />
    </group>
  )
}

/** Başlangıcın arkasındaki basamaklı meydan: oyundaki 12 bölge yumurtası burada */
function Plaza({ world }: { world: number }) {
  const first = WORLDS[world].zones[0]
  const th = ZONES[first].theme
  const visible = useUI((s) => s.zone === first)
  const walls = useMemo(() => {
    const o = sideWalls(PLAZA.z0, PLAZA.z1, first + 30, th.edge, th.ground[1])
    bigWall(o, ZW, 0, PLAZA.z1 + 0.4, Math.PI, first + 60, th.edge, th.ground[1], 22)
    return o
  }, [first, th])
  const wall = useMemo(() => quilt(th.ground, 25, 10), [th])
  const w2 = ZW / 2 - PLAZA.open
  return (
    <group visible={visible}>
      <Slab x={0} z={(PLAZA.z0 + PLAZA.z1) / 2} hx={ZW / 2} hz={(PLAZA.z1 - PLAZA.z0) / 2} y={0} pal={th.ground} edge={th.edge} />
      <WallView wall={walls} />
      {WORLDS.map((w) => {
        const { y, z0, z } = plazaRow(w.id)
        const d = PLAZA.z1 - z0
        return (
          <group key={w.id}>
            <mesh position={[0, y - 0.3 + 0.02, z0 + d / 2]} receiveShadow>
              <boxGeometry args={[ZW, 0.6, d]} />
              <meshStandardMaterial color={w.color} roughness={0.7} />
            </mesh>
            <mesh position={[0, y + 0.03, z0 + 0.35]}>
              <boxGeometry args={[ZW, 0.08, 0.7]} />
              <meshStandardMaterial color="#ffffff" roughness={0.7} />
            </mesh>
            {[-1, 1].map((s) => (
              <Sign key={s} position={[s * 31, y + 2.6, z + 1]} rotation={[0, Math.PI + s * 0.35, 0]} w={8} title={w.name} sub={`Bölge ${w.zones[0] + 1}-${w.zones[w.zones.length - 1] + 1}`} bg={w.color2} />
            ))}
          </group>
        )
      })}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (PLAZA.open + w2 / 2), 0, PLAZA.z0 + 1.5]}>
          <mesh position-y={5} castShadow receiveShadow>
            <boxGeometry args={[w2, 10, 2]} />
            <meshStandardMaterial map={wall} roughness={0.8} />
          </mesh>
          <mesh position-y={10.3} castShadow>
            <boxGeometry args={[w2 + 0.4, 0.8, 2.8]} />
            <meshStandardMaterial color={th.edge} roughness={0.8} />
          </mesh>
          <mesh position={[-s * (w2 / 2 - 1), 6.5, 0]} castShadow>
            <boxGeometry args={[2.8, 13, 2.8]} />
            <meshStandardMaterial color={th.edge} roughness={0.8} />
          </mesh>
        </group>
      ))}
      <PlazaSign />
      <PlazaExtras />
      {ZONES.map((z) => {
        const [x, y, ez] = eggPos(z.id)
        return <EggStand key={z.id} eggId={'z' + z.id} x={x} y={y} z={ez} />
      })}
    </group>
  )
}

function Gate({ zone }: { zone: number }) {
  // bu kapı "zone" bölgesini açar
  const z = zoneCz(zone) + ZL / 2
  const open = useGame((s) => s.maxZone >= zone)
  const th = ZONES[zone].theme
  const veil = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const k = useRef(open ? 1 : 0)
  const tex = useMemo(() => {
    const t = veilTex().clone()
    t.repeat.set(4, 2.4)
    t.needsUpdate = true
    return t
  }, [])
  const wall = useMemo(() => quilt(th.ground, ZW / 2 - GATE_HALF, 16), [th])
  useFrame((_, dt) => {
    k.current = open ? Math.min(1, k.current + dt * 1.1) : 0
    tex.offset.y -= dt * 0.12
    if (veil.current && mat.current) {
      veil.current.visible = k.current < 1
      veil.current.scale.set(1 + k.current * 0.15, 1 - k.current, 1)
      veil.current.position.y = 4.2 + k.current * 4
      mat.current.opacity = (0.55 + Math.sin(rt.t * 2.5) * 0.08) * (1 - k.current)
    }
  })
  const hw = (ZW / 2 - GATE_HALF) / 2
  const homes = useMemo(() => [-31, -21.5, -12, 12, 21.5, 31].map((x) => ({ x, y: 16.9, z: 0, rot: 0, s: 1.15, v: 0 })), [])
  const cur = WORLDS[zoneCurrency(zone)]
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (GATE_HALF + hw), 0, 0]}>
          <mesh position-y={8} castShadow receiveShadow>
            <boxGeometry args={[hw * 2, 16, 1.8]} />
            <meshStandardMaterial map={wall} roughness={1} />
          </mesh>
          <mesh position-y={16.4}>
            <boxGeometry args={[hw * 2, 1, 5.4]} />
            <meshStandardMaterial color={th.edge} roughness={1} />
          </mesh>
        </group>
      ))}
      <Houses v={zone % HOUSE_KINDS} items={homes} />
      <Model g={gateGeo(th.edge)} />
      <mesh ref={veil}>
        <planeGeometry args={[GATE_HALF * 2, 8.4]} />
        <meshBasicMaterial ref={mat} map={tex} color={cur.color} transparent side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Sign position={[0, 11, 0.6]} w={10} title={ZONES[zone].name} sub={open ? 'AÇIK' : `${fmt(zoneCost(zone))} ${cur.currency}`} bg={open ? '#3fb865' : '#e2476a'} />
    </group>
  )
}

function Swirl({ r, color, ...p }: { r: number; color: string; position?: V; rotation?: V }) {
  const a = useRef<THREE.Mesh>(null)
  const b = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    if (a.current) a.current.rotation.z -= dt * 1.5
    if (b.current) b.current.rotation.z += dt * 0.8
  })
  return (
    <group {...p}>
      <mesh>
        <circleGeometry args={[r, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={a} position-z={0.05}>
        <planeGeometry args={[r * 2, r * 2]} />
        <meshBasicMaterial map={swirlTex()} transparent side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={b} position-z={-0.05}>
        <planeGeometry args={[r * 2, r * 2]} />
        <meshBasicMaterial map={swirlTex()} color={color} transparent side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}
function Portal({ x, z, to, back }: { x: number; z: number; to: number; back?: boolean }) {
  const open = useGame((s) => s.maxZone >= to)
  const w = WORLDS[ZONES[to].world]
  const cur = WORLDS[zoneCurrency(to)]
  return (
    <group position={[x, 0, z]} rotation-y={back ? 0.6 : 0}>
      <Model g={ringGeo(w.color2)} />
      <Swirl r={2.8} color={open ? w.color : '#5a5468'} position={[0, 3.6, 0]} />
      <Sign position={[0, 8.6, 0]} w={8} title={w.name} sub={open ? (back ? 'Geri dön' : 'Portal açık') : `${fmt(zoneCost(to))} ${cur.currency}`} bg={open ? w.color2 : '#e2476a'} />
    </group>
  )
}

const SECRET_PAL = [
  { pal: ['#5e8f8a', '#79aaa4', '#f6e2b8', '#ff8f7f'], edge: '#ff6f61', wall: ['#4a3a6e', '#5b4a85', '#3e305f', '#6b579a'] },
  { pal: ['#fff7cf', '#d6eeff', '#ffe0f0', '#ffffff'], edge: '#ffd35c', wall: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'] },
  { pal: ['#0f1f22', '#13292b', '#0b171a', '#17383a'], edge: '#39ff88', wall: ['#0d1c22', '#10262b', '#0a151a', '#133036'] },
  { pal: ['#1d1240', '#281a55', '#160d33', '#35236b'], edge: '#ff8be8', wall: ['#24164d', '#2d1c5e', '#1a103b', '#3a2675'] },
] as const
function SecretRoom({ world }: { world: number }) {
  const L = LAYOUTS[world]
  const s = L.secretRoom
  const inside = useUI((u) => u.inSecret === world)
  const th = SECRET_PAL[world]
  const egg = L.interacts.find((i) => i.id === 'egg-s' + world)!
  const exit = L.interacts.find((i) => i.id === 'exit')
  const wallT = useMemo(() => quilt(th.wall, 30, 7), [th])
  const matrix = useMemo(
    () => memoTex('code', () =>
      canvasTex(512, 256, (c) => {
        c.fillStyle = '#06110f'
        c.fillRect(0, 0, 512, 256)
        c.fillStyle = '#39ff88'
        c.font = '700 24px monospace'
        for (let i = 0; i < 20; i++) for (let j = 0; j < 10; j++) {
          c.globalAlpha = 0.2 + ((i * 7 + j * 13) % 10) / 12
          c.fillText('+x/<>=#o'[(i * 5 + j * 3) % 8], i * 26, 24 + j * 25)
        }
      }, true)),
    [],
  )
  return (
    <group>
      <Slab {...s} pal={th.pal} edge={th.edge} />
      <EggStand eggId={'s' + world} x={egg.x} y={egg.y} z={egg.z} />
      {world !== 1 &&
        ([
          [s.x + s.hx + 0.5, s.z, Math.PI / 2, s.hz], [s.x, s.z - s.hz - 0.5, 0, s.hx], [s.x, s.z + s.hz + 0.5, 0, s.hx],
          ...(world === 0 ? [] : [[s.x - s.hx - 0.5, s.z, Math.PI / 2, s.hz]]),
        ] as number[][]).map(([x, z, r, h], i) => (
          <mesh key={i} position={[x, 3.5, z]} rotation-y={r}>
            <boxGeometry args={[h * 2 + 2, 7, 1]} />
            <meshStandardMaterial map={world === 2 ? matrix : wallT} emissive={world === 2 ? '#39ff88' : '#000000'} emissiveMap={world === 2 ? matrix : null} roughness={1} />
          </mesh>
        ))}
      {world === 0 && (
        <mesh position={[54.2, 6.5, s.z]} visible={!inside}>
          <boxGeometry args={[30.4, 14, 31]} />
          <meshStandardMaterial map={wallT} roughness={1} />
        </mesh>
      )}
      <Lights x={s.x} y={s.y} z={s.z} color={th.edge} r={Math.min(s.hx, s.hz) - 2} />
      {world === 3 && <Swirl r={16} color="#6a2fd9" position={[s.x, 0.06, s.z]} rotation={[-Math.PI / 2, 0, 0]} />}
      {exit && (
        <group position={[exit.x, exit.y, exit.z]} scale={0.62}>
          <Model g={ringGeo(th.edge)} />
          <Swirl r={2.8} color="#ffffff" position={[0, 3.6, 0]} />
          <Sign position={[0, 8.2, 0]} title="Çıkış" bg="#3fb865" />
        </group>
      )}
    </group>
  )
}
function Lights({ x, y, z, color, r }: { x: number; y: number; z: number; color: string; r: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useFrame(() => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4 + rt.t * 0.12
      const q = r * Math.sqrt(((i * 7) % 26) / 26)
      dummy.position.set(x + Math.cos(a) * q, y + 1 + ((i * 0.37 + rt.t * 0.35) % 1) * 7, z + Math.sin(a) * q)
      dummy.rotation.set(rt.t + i, rt.t, 0)
      dummy.scale.setScalar(0.12 + (i % 3) * 0.05)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 26]} frustumCulled={false}>
      <octahedronGeometry args={[1]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  )
}
function Waterfall() {
  const tex = useMemo(() => {
    const t = ribbonTex().clone()
    t.repeat.set(1.4, 2)
    t.needsUpdate = true
    return t
  }, [])
  // içerideyken kamera ile oyuncunun arasına girmesin
  const inside = useUI((s) => s.inSecret === 0)
  useFrame((_, dt) => void (tex.offset.y += dt * 0.55))
  return (
    <group position={[WATERFALL.x - 0.3, 0, WATERFALL.z]}>
      <mesh position-y={6.6} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[11.5, 13.4]} />
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} transparent opacity={inside ? 0.12 : 0.93} depthWrite={!inside} roughness={0.6} />
      </mesh>
      <mesh position={[1, 13.4, 0]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[1.3, 1.3, 13, 16]} />
        <meshStandardMaterial color="#b9743c" roughness={1} />
      </mesh>
      {[-4.6, -2.3, 0, 2.3, 4.6].map((z, i) => (
        <Model key={z} g={decorGeo('stuffing')} position={[-0.8 - (i % 2) * 0.5, -0.35, z]} scale={0.75} />
      ))}
    </group>
  )
}
function Obby() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, roughness: 1, depthWrite: false }), [])
  const geo = useMemo(() => pillow(2.4, 0.5, 2.5, 3, 6), [])
  return (
    <group>
      {OBBY.map((o, i) => (
        <mesh key={i} geometry={geo} material={mat} position={[o.x, o.y - 0.5, o.z]} />
      ))}
      <Model g={decorGeo('kite')} position={[ISLAND.x - 9, ISLAND.y, ISLAND.z - 8]} scale={1.8} />
      <Model g={decorGeo('kite')} position={[ISLAND.x - 9, ISLAND.y, ISLAND.z + 8]} scale={1.5} />
      <Model g={decorGeo('stuffing')} position={[ISLAND.x, ISLAND.y - 12.5, ISLAND.z]} scale={5} />
    </group>
  )
}
function HackPanel() {
  const pr = useUI((s) => s.secretProgress)
  return (
    <group position={[PANEL_POS.x, 0, PANEL_POS.z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.04}>
        <circleGeometry args={[PANEL_POS.r, 28]} />
        <meshBasicMaterial color="#0c2a1c" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.06}>
        <ringGeometry args={[PANEL_POS.r - 0.22, PANEL_POS.r, 32]} />
        <meshBasicMaterial color="#39ff88" toneMapped={false} />
      </mesh>
      {pr > 0 && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.07}>
          <circleGeometry args={[(PANEL_POS.r - 0.3) * pr, 28]} />
          <meshBasicMaterial color="#39ff88" toneMapped={false} />
        </mesh>
      )}
      <group position={[3.4, 0, -2]} rotation-y={-0.8}>
        <mesh position-y={1.1} castShadow>
          <boxGeometry args={[1.5, 2.2, 0.7]} />
          <meshStandardMaterial color="#1b2430" />
        </mesh>
        <mesh position={[0, 1.55, 0.37]}>
          <planeGeometry args={[1.15, 0.8]} />
          <meshBasicMaterial color="#39ff88" toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
function NeedlePortal() {
  return (
    <group position={[NEEDLE.x, 0, NEEDLE.z]}>
      <Model g={needleGeo()} />
      <mesh position={[0, 4.6, -0.1]} scale={[0.8, 1.25, 1]}>
        <circleGeometry args={[3.1, 32]} />
        <meshBasicMaterial color="#05010f" />
      </mesh>
      <group scale={[0.8, 1.25, 1]}>
        <Swirl r={3} color="#ff8be8" position={[0, 3.7, 0.1]} />
      </group>
    </group>
  )
}
function ZoneView({ zone }: { zone: number }) {
  const { theme, world } = ZONES[zone]
  const cz = zoneCz(zone)
  const L = LAYOUTS[world]
  const sets = useMemo(() => {
    const m = new Map<string, DecorItem[]>()
    for (const d of L.decor[zone]) {
      const k = d.kind + (d.y !== 0 ? '|far' : '')
      if (!m.has(k)) m.set(k, [])
      m.get(k)!.push(d)
    }
    return [...m.entries()]
  }, [L, zone])
  const walls = useMemo(() => {
    const gap = zone === 0 ? { s: 1, a: WATERFALL.z - 8, b: WATERFALL.z + 8 } : zone === 6 ? { s: -1, a: cz - 7, b: cz + 7 } : undefined
    const o = sideWalls(cz - ZL / 2, cz + ZL / 2, zone, theme.edge, theme.ground[1], gap)
    // dünyanın son bölgesini arkadan kapatan duvar
    if (WORLDS[world].zones.at(-1) === zone) bigWall(o, ZW, 0, cz - ZL / 2 - 0.4, 0, zone + 40, theme.edge, theme.ground[1], 22)
    return o
  }, [cz, zone, theme, world])
  // iki bölge ötesi duvarların ve sisin ardında kalır, çizilmez
  const visible = useUI((s) => Math.abs(s.zone - zone) <= 1)
  return (
    <group visible={visible}>
      <Slab x={0} z={cz} hx={ZW / 2} hz={ZL / 2} y={0} pal={theme.ground} edge={theme.edge} />
      <WallView wall={walls} />
      <Path z={cz} len={ZL} ground={theme.ground[0]} />
      {sets.map(([k, items]) => (
        <DecorSet key={k} kind={k.split('|')[0] as DecorKind} items={items} />
      ))}
      <ZoneExtras zone={zone} />
      {zone === 1 &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[s * 33.5, 0.05, cz]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[9, ZL - 4]} />
            <meshStandardMaterial color="#36c3ee" transparent opacity={0.8} roughness={0.15} metalness={0.1} />
          </mesh>
        ))}
    </group>
  )
}
export function WorldView({ world }: { world: number }) {
  const w = WORLDS[world]
  const last = w.zones[w.zones.length - 1]
  return (
    <group>
      {w.zones.map((z) => (
        <ZoneView key={z} zone={z} />
      ))}
      {w.zones.slice(1).map((z) => (
        <Gate key={z} zone={z} />
      ))}
      <Plaza world={world} />
      <Model g={bankGeo()} position={[BANK_POS[0], 0, BANK_POS[1]]} rotation={[0, 0.8, 0]} />
      <Tag at={[BANK_POS[0], 10, BANK_POS[1]]} title="BANKA" sub="Faiz ve pet kasası" bg="#2f9a63" />
      <SecretRoom world={world} />
      <Stars world={world} />
      <RaceStart world={world} />
      <Arena />
      {world < 3 && <Portal x={0} z={zoneCz(last) - 41.5} to={last + 1} />}
      {world > 0 && <Portal x={-28} z={39} to={w.zones[0] - 1} back />}
      {world === 0 && (
        <>
          <Waterfall />
          <Model g={machineGeo(false)} position={[22, 0, 22]} rotation={[0, -0.5, 0]} />
          <Tag at={[22, 7.4, 22]} title="Altın Makine" sub="5 Normal → 1 Altın" bg="#f0a800" />
          <Model g={boothGeo('#b45cff', 'ticket')} position={[22, 0, 34]} rotation={[0, -0.9, 0]} />
          <Tag at={[22, 7.4, 34]} title="Kodlar" bg="#9a45e6" />
          <Model g={boothGeo('#4fc3ff', 'arrow')} position={[-27, 0, 34]} rotation={[0, 0.9, 0]} />
          <Tag at={[-27, 7.8, 34]} title="Yükseltmeler" bg="#2f8fe0" />
        </>
      )}
      {world === 1 && (
        <>
          <Obby />
          <Model g={machineGeo(true)} position={[22, 0, 22]} rotation={[0, -0.5, 0]} />
          <Tag at={[22, 7.4, 22]} title="Gökkuşağı Makinesi" sub="5 Altın → 1 Gökkuşağı" bg="#e05fc0" />
        </>
      )}
      {world === 2 && <HackPanel />}
      {world === 3 && <NeedlePortal />}
    </group>
  )
}
