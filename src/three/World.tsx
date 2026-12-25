import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { EGG_BY_ID } from '../data/eggs'
import { fmt } from '../data/meta'
import { WORLDS, zoneCost, zoneCurrency, ZONES, type DecorKind } from '../data/worlds'
import { eggPos, GATE_HALF, ISLAND, LAYOUTS, NEEDLE, OBBY, PANEL_POS, WATERFALL, ZL, zoneCz, ZW, type DecorItem } from '../game/layout'
import { rt } from '../game/runtime'
import { useGame } from '../store/game'
import { useUI } from '../store/ui'
import { cyl, GB, pillow, torus, type Built } from './geo'
import { boothGeo, decorGeo, eggShell, gateGeo, machineGeo, needleGeo, ringGeo, spoolGeo } from './models'
import { feltMat, glowMat } from './petModel'
import { canvasTex, glowTex, memoTex, quiltTex, ribbonTex, signTex, swirlTex, veilTex } from './textures'

type V = [number, number, number]
export function Model({ g, cast = true, ...p }: { g: Built; cast?: boolean; position?: V; rotation?: V; scale?: number | V }) {
  return (
    <group {...p}>
      {g.solid && <mesh geometry={g.solid} material={feltMat()} castShadow={cast} receiveShadow />}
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
      {g.solid && <instancedMesh ref={a} args={[g.solid, feltMat(), items.length]} castShadow={!far && !NO_SHADOW.has(kind)} receiveShadow={!far} />}
      {g.glow && <instancedMesh ref={b} args={[g.glow, glowMat(), items.length]} />}
    </>
  )
}

const quilt = (pal: readonly string[], seed: number, w: number, d: number) => {
  const t = quiltTex(pal, seed).clone()
  t.repeat.set(w / 27, d / 27)
  t.needsUpdate = true
  return t
}
function Slab({ x, z, hx, hz, y, pal, edge, seed }: { x: number; z: number; hx: number; hz: number; y: number; pal: readonly string[]; edge: string; seed: number }) {
  const map = useMemo(() => quilt(pal, seed, hx * 2, hz * 2), [pal, seed, hx, hz])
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
/** Sahaların kenarındaki top kumaşlar */
function Bolts({ zone }: { zone: number }) {
  const cz = zoneCz(zone)
  const { edge, ground } = ZONES[zone].theme
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => {
    const b = new GB()
    b.add(cyl(1.05, 1.05, 7.4, 14), '#ffffff', [0, 1.05, 0], [Math.PI / 2, 0, 0])
    for (const s of [-1, 1]) for (const r of [0.8, 0.35]) b.add(torus(r, 0.1, 3, 12), '#fff3d9', [0, 1.05, s * 3.72])
    for (let i = 0; i < 4; i++) b.add(torus(1.06, 0.05, 3, 14), '#ffffff', [0, 1.05, -2.7 + i * 1.8])
    return b.build().solid!
  }, [])
  const pos = useMemo(() => {
    const o: [number, number, number][] = []
    for (const s of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const z = cz + ZL / 2 - 3.9 - i * 7.66
        if (zone === 0 && s > 0 && Math.abs(z - WATERFALL.z) < 8) continue
        if (zone === 6 && s < 0 && Math.abs(z - cz) < 7.9) continue
        o.push([s * (ZW / 2 + 0.9), z, i])
      }
    return o
  }, [cz, zone])
  useLayoutEffect(() => {
    const m = ref.current!
    pos.forEach(([x, z, i], k) => {
      dummy.position.set(x, 0, z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      m.setMatrixAt(k, dummy.matrix)
      m.setColorAt(k, tint.set(i % 2 ? edge : ground[1]))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [pos, edge, ground])
  return <instancedMesh ref={ref} args={[geo, feltMat(), pos.length]} receiveShadow />
}

export function Sign({ title, sub = '', bg, w = 6, ...p }: { title: string; sub?: string; bg: string; w?: number; position?: V; rotation?: V }) {
  const t = signTex(title, sub, bg)
  return (
    <mesh {...p}>
      <planeGeometry args={[w, w * 0.3125]} />
      <meshBasicMaterial map={t} transparent toneMapped={false} alphaTest={0.1} side={THREE.DoubleSide} />
    </mesh>
  )
}

function EggStand({ eggId, x, y, z }: { eggId: string; x: number; y: number; z: number }) {
  const egg = EGG_BY_ID[eggId]
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const o = ref.current
    if (!o) return
    const near = Math.hypot(rt.pos.x - x, rt.pos.z - z) < 6.5
    o.position.y = 3.35 + Math.sin(rt.t * 2) * 0.12
    o.rotation.y = rt.t * 0.6
    o.rotation.z = near ? Math.sin(rt.t * 14) * 0.07 : 0
  })
  return (
    <group position={[x, y, z]}>
      <Model g={spoolGeo(egg.colors[1])} />
      <group ref={ref} scale={egg.secret ? 1.45 : 1.25}>
        <Model g={eggShell(true, ...egg.colors)} />
        <Model g={eggShell(false, ...egg.colors)} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.05}>
        <planeGeometry args={[9, 9]} />
        <meshBasicMaterial map={glowTex()} color={egg.secret ? '#ffe14d' : egg.colors[1]} transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <Sign position={[0, 6.6, 0]} title={egg.name} sub={`${fmt(egg.cost)} ${WORLDS[egg.world].currency}`} bg={egg.secret ? '#7a3fd1' : '#ff7a59'} />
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
  const wall = useMemo(() => quilt(th.ground, zone + 40, ZW / 2 - GATE_HALF, 9), [th, zone])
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
  const cur = WORLDS[zoneCurrency(zone)]
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (GATE_HALF + hw), 0, 0]}>
          <mesh position-y={4} castShadow receiveShadow>
            <boxGeometry args={[hw * 2, 8, 1.8]} />
            <meshStandardMaterial map={wall} roughness={1} />
          </mesh>
          <mesh position-y={8.2} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[1.1, 1.1, hw * 2, 14]} />
            <meshStandardMaterial color={th.edge} roughness={1} />
          </mesh>
        </group>
      ))}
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
  const wallT = useMemo(() => quilt(th.wall, 70 + world, 30, 7), [th, world])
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
      <Slab {...s} pal={th.pal} edge={th.edge} seed={60 + world} />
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
  const [ex, ez] = eggPos(zone)
  // iki bölge ötesi duvarların ve sisin ardında kalır, çizilmez
  const visible = useUI((s) => Math.abs(s.zone - zone) <= 1)
  return (
    <group visible={visible}>
      <Slab x={0} z={cz} hx={ZW / 2} hz={ZL / 2} y={0} pal={theme.ground} edge={theme.edge} seed={zone} />
      <Bolts zone={zone} />
      {sets.map(([k, items]) => (
        <DecorSet key={k} kind={k.split('|')[0] as DecorKind} items={items} />
      ))}
      <EggStand eggId={'z' + zone} x={ex} y={0} z={ez} />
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
      <SecretRoom world={world} />
      {world < 3 && <Portal x={0} z={zoneCz(last) - 41.5} to={last + 1} />}
      {world > 0 && <Portal x={-28} z={39} to={w.zones[0] - 1} back />}
      {world === 0 && (
        <>
          <Waterfall />
          <Model g={machineGeo(false)} position={[22, 0, 22]} rotation={[0, -0.5, 0]} />
          <Sign position={[22, 7.4, 22]} title="Altın Makine" sub="5 Normal → 1 Altın" bg="#f0a800" />
          <Model g={boothGeo('#b45cff', 'ticket')} position={[22, 0, 34]} rotation={[0, -0.9, 0]} />
          <Sign position={[22, 7.4, 34]} title="Kodlar" bg="#9a45e6" />
          <Model g={boothGeo('#4fc3ff', 'arrow')} position={[-27, 0, 34]} rotation={[0, 0.9, 0]} />
          <Sign position={[-27, 7.8, 34]} title="Yükseltmeler" bg="#2f8fe0" />
        </>
      )}
      {world === 1 && (
        <>
          <Obby />
          <Model g={machineGeo(true)} position={[22, 0, 22]} rotation={[0, -0.5, 0]} />
          <Sign position={[22, 7.4, 22]} title="Gökkuşağı Makinesi" sub="5 Altın → 1 Gökkuşağı" bg="#e05fc0" />
        </>
      )}
      {world === 2 && <HackPanel />}
      {world === 3 && <NeedlePortal />}
    </group>
  )
}
