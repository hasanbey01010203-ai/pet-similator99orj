import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BOARDS } from '../data/meta'
import { TIERS } from '../data/pets'
import type { Variant } from '../data/types'
import { WORLDS } from '../data/worlds'
import { KINDS } from '../game/combat'
import { rt, type BreakKind } from '../game/runtime'
import { useGame } from '../store/game'
import { ball, box, facePatch, GB, pillow, torus, type Built } from './geo'
import { breakGeo, coinGeo, gemGeo } from './models'
import { animatePet, createPet, disposePet, feltMat, glowMat, type PetObj } from './petModel'
import { faceTex } from './textures'
import { Model } from './World'

const PI = Math.PI
// ---------------------------------------------------------------- oyuncu: düğme gözlü bez bebek
const doll = (() => {
  let v: { head: Built; torso: Built; arm: Built; leg: Built; face: THREE.BufferGeometry } | null = null
  return () => {
    if (v) return v
    const h = new GB()
    h.add(pillow(0.46, 0.44, 0.42, 3.4, 6), '#ffd9b3', [0, 0.44, 0])
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4
      const y = 1 - (i / 26) * 1.15
      const q = Math.sqrt(Math.max(0, 1 - y * y))
      if (Math.sin(a) * q > 0.3 && y < 0.62) continue
      h.add(ball(0.17, 3), i % 3 ? '#e8622c' : '#ff8a4a', [Math.cos(a) * q * 0.46, 0.5 + y * 0.42, Math.sin(a) * q * 0.42 - 0.03])
    }
    h.add(pillow(0.2, 0.13, 0.07, 2, 4), '#4fd0c0', [0.3, 0.95, 0.12], [0, 0, 0.5])
    h.add(pillow(0.2, 0.13, 0.07, 2, 4), '#4fd0c0', [0.02, 0.98, 0.12], [0, 0, -0.3])
    const t = new GB()
    t.add(pillow(0.48, 0.52, 0.3, 4.5, 6), '#ffd84f', [0, 0.5, 0])
    t.add(pillow(0.5, 0.33, 0.32, 5, 5), '#3f6fd6', [0, 0.26, 0])
    t.add(pillow(0.27, 0.24, 0.05, 6, 4), '#3f6fd6', [0, 0.62, 0.29])
    for (const x of [-0.2, 0.2]) {
      t.add(box(0.09, 0.4, 0.05), '#3f6fd6', [x, 0.86, 0.23], [-0.35, 0, 0])
      t.add(ball(0.06, 3), '#ffffff', [x, 0.76, 0.33])
    }
    t.add(pillow(0.13, 0.11, 0.03, 6, 3), '#ff7fa8', [0, 0.6, 0.35], [0, 0, 0.12])
    const a = new GB()
    a.add(pillow(0.16, 0.2, 0.16, 4, 4), '#ffd84f', [0, -0.14, 0])
    a.add(pillow(0.14, 0.32, 0.14, 4, 4), '#ffd9b3', [0, -0.42, 0])
    a.add(torus(0.15, 0.03, 4, 10), '#ffffff', [0, -0.33, 0], [PI / 2, 0, 0])
    const l = new GB()
    l.add(pillow(0.19, 0.34, 0.19, 4, 4), '#3f6fd6', [0, -0.3, 0])
    l.add(pillow(0.2, 0.15, 0.27, 3, 4), '#ff5f6d', [0, -0.66, 0.06])
    l.add(box(0.36, 0.06, 0.46), '#ffffff', [0, -0.79, 0.06])
    return (v = { head: h.build(), torso: t.build(), arm: a.build(), leg: l.build(), face: facePatch(0.46, 0.44, 0.42) })
  }
})()

function Board() {
  const id = useGame((s) => s.settings.board)
  const c = BOARDS.find((b) => b.id === id)!.colors
  const g = useMemo(() => {
    const b = new GB()
    b.add(pillow(0.72, 0.13, 1.55, 3.4, 7), c[0], [0, 0, 0])
    b.add(pillow(0.5, 0.05, 1.3, 3.4, 5), c[1], [0, 0.11, 0])
    for (const z of [-0.85, 0, 0.85]) b.add(box(0.95, 0.03, 0.14), c[2], [0, 0.155, z])
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2
      b.add(ball(0.07, 2), c[3], [Math.cos(a) * 0.66, 0.05, Math.sin(a) * 1.45], [0, 0, 0], 1, true)
    }
    for (const z of [-0.9, 0.9]) b.add(torus(0.36, 0.1, 5, 18), c[1], [0, -0.16, z], [PI / 2, 0, 0], 1, true)
    b.add(pillow(0.34, 0.2, 0.12, 2.4, 4), c[3], [0, 0.18, -1.45])
    return b.build()
  }, [c])
  return <Model g={g} />
}

export function Player() {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const board = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const d = doll()
  const k = useRef({ ph: 0, h: 0, amp: 0 })
  const face = useMemo(() => new THREE.MeshBasicMaterial({ map: faceTex('happy', '#5a2a1a', '#ff9d8a', false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05)
    const s = k.current
    const r = root.current!
    s.h += ((rt.board ? 1.05 + Math.sin(rt.t * 2.6) * 0.14 : 0) - s.h) * Math.min(1, dt * 9)
    const ridden = rt.riding ? rt.pets.find((p) => p.u === rt.riding) : null
    r.position.set(rt.pos.x, rt.pos.y + s.h + rt.rideY + (ridden?.y ?? 0), rt.pos.z)
    r.rotation.y = rt.yaw
    board.current!.visible = rt.board
    const run = rt.speed > 0.6 && !rt.board && !rt.riding && !rt.fly
    const soar = rt.fly ? Math.min(1, rt.speed / 14) : 0
    s.ph += dt * (5 + rt.speed * 0.55)
    s.amp += ((run ? 1 : 0) - s.amp) * Math.min(1, dt * 12)
    const sw = Math.sin(s.ph) * 0.95 * s.amp
    const air = rt.fly ? 0.25 + soar : !rt.grounded && !rt.board ? 1 : 0
    const b = body.current!
    // dönüşte yana yatma
    b.rotation.z += ((rt.board || rt.fly ? -rt.turn * 0.13 : 0) - b.rotation.z) * Math.min(1, dt * 8)
    b.rotation.x += ((rt.fly ? soar * 1.15 : rt.board ? rt.speed * 0.006 : run ? 0.1 : 0) - b.rotation.x) * Math.min(1, dt * 8)
    b.position.y = Math.abs(Math.cos(s.ph)) * 0.12 * s.amp + (rt.fly ? 0.3 + Math.sin(rt.t * 2.4) * 0.12 : 0)
    armL.current!.rotation.set(rt.board ? 0 : -sw - air * 2.4, 0, rt.board ? 1.1 : 0.12 + air * 0.4)
    armR.current!.rotation.set(rt.board ? 0 : sw - air * 2.4, 0, rt.board ? -1.1 : -0.12 - air * 0.4)
    const sit = rt.riding ? -1.35 : 0
    legL.current!.rotation.set(rt.fly ? 0.15 + Math.sin(rt.t * 5) * 0.12 : rt.board ? -0.25 : sit + sw + air * 0.5, 0, rt.riding ? 0.45 : rt.board ? 0.18 : 0)
    legR.current!.rotation.set(rt.fly ? 0.15 - Math.sin(rt.t * 5) * 0.12 : rt.board ? 0.25 : sit - sw - air * 0.3, 0, rt.riding ? -0.45 : rt.board ? -0.18 : 0)
    head.current!.rotation.set(0, Math.sin(rt.t * 0.7) * 0.12 * (1 - s.amp), Math.sin(rt.t * 1.9) * 0.03)
  })
  return (
    <group ref={root}>
      <group ref={body}>
        <group ref={board} position-y={-0.16}>
          <Board />
        </group>
        <group position-y={0.86}>
          <Model g={d.torso} />
          <group ref={head} position-y={1.0}>
            <Model g={d.head} />
            <mesh geometry={d.face} material={face} position-y={0.44} />
          </group>
          <group ref={armL} position={[0.6, 0.86, 0]}><Model g={d.arm} /></group>
          <group ref={armR} position={[-0.6, 0.86, 0]}><Model g={d.arm} /></group>
          <group ref={legL} position={[0.23, 0, 0]}><Model g={d.leg} /></group>
          <group ref={legR} position={[-0.23, 0, 0]}><Model g={d.leg} /></group>
        </group>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------- petler
const camDir = new THREE.Vector3()
const toPet = new THREE.Vector3()
export function PetsView() {
  const root = useRef<THREE.Group>(null)
  const objs = useRef(new Map<string, { o: PetObj; sig: string; solid: boolean }>())
  const ver = useRef(-1)
  useEffect(() => {
    const m = objs.current
    return () => {
      m.forEach(({ o }) => disposePet(o))
      m.clear()
      ver.current = -1
    }
  }, [])
  useFrame(({ camera }, dt) => {
    const m = objs.current
    if (ver.current !== rt.petsVersion) {
      ver.current = rt.petsVersion
      const own = new Map(useGame.getState().pets.map((p) => [p.u, p]))
      const live = new Set(rt.pets.map((p) => p.u))
      for (const [u, e] of m)
        if (!live.has(u)) {
          root.current!.remove(e.o)
          disposePet(e.o)
          m.delete(u)
        }
      for (const p of rt.pets) {
        if (m.has(p.u)) continue
        const w = own.get(p.u)
        const o = createPet(p.id, (w?.v ?? 'normal') as Variant, !!w?.s, { shadow: true })
        o.scale.setScalar(TIERS[p.tier].size)
        root.current!.add(o)
        m.set(p.u, { o, sig: p.u, solid: true })
      }
    }
    const camD = camera.position.distanceTo(rt.pos)
    camDir.subVectors(rt.pos, camera.position).normalize()
    rt.pets.forEach((p, i) => {
      const e = m.get(p.u)
      if (!e) return
      const { o } = e
      o.position.copy(p.pos)
      o.rotation.y = p.yaw
      const q = p.squash
      const inner = o.userData.inner
      inner.position.y = p.y / p.size
      inner.scale.set(1 + q * 0.14, 1 - q * 0.2, 1 + q * 0.14)
      inner.rotation.x = Math.min(0.25, p.y * 0.05)
      animatePet(o, rt.t + i, dt)
      if (o.userData.own.length && p.size > 4) {
        // kamera ile oyuncu arasına giren devler saydamlaşır
        toPet.subVectors(p.pos, camera.position)
        toPet.y += p.size * 0.6
        const along = toPet.dot(camDir)
        const off = Math.sqrt(Math.max(0, toPet.lengthSq() - along * along))
        const solid = rt.riding === p.u || along > camD + 1 || along < -p.size || off > p.size * 0.95
        if (solid !== e.solid) {
          e.solid = solid
          for (const mat of o.userData.own) {
            if (mat instanceof THREE.MeshBasicMaterial && mat.map) {
              mat.opacity = solid ? (mat.blending === THREE.AdditiveBlending ? 0.6 : 1) : 0.12
              continue
            }
            mat.transparent = !solid
            mat.opacity = solid ? 1 : 0.22
            mat.depthWrite = solid
            mat.needsUpdate = true
          }
        }
      }
    })
  })
  return <group ref={root} />
}

// ---------------------------------------------------------------- kırılabilir nesneler
const KIND_LIST = Object.keys(KINDS) as BreakKind[]
const dummy = new THREE.Object3D()
export function BreakablesView({ world }: { world: number }) {
  const w = WORLDS[world]
  const refs = useRef<Record<string, THREE.InstancedMesh | null>>({})
  useFrame(() => {
    const n: Record<string, number> = {}
    for (const b of rt.breakables) {
      if (!b.alive || Math.abs(b.z - rt.pos.z) > 115) continue
      const i = n[b.kind] ?? 0
      n[b.kind] = i + 1
      const born = Math.min(1, (rt.t - b.born) * 3.2)
      const pop = born < 1 ? 1 + Math.sin(born * PI) * 0.25 - (1 - born) : 1
      const s = b.shake
      const boss = b.boss && b.zone === 11 ? 1.35 : 1
      const hpS = 0.86 + 0.14 * Math.max(0, b.hp / b.max)
      dummy.position.set(b.x + Math.sin(rt.t * 75) * s * 0.1, 0, b.z + Math.cos(rt.t * 66) * s * 0.1)
      dummy.rotation.set(0, b.rot, Math.sin(rt.t * 60) * s * 0.05)
      dummy.scale.set(pop * boss * hpS * (1 + s * 0.06), pop * boss * hpS * (1 - s * 0.12), pop * boss * hpS * (1 + s * 0.06))
      dummy.updateMatrix()
      refs.current[b.kind + 's']?.setMatrixAt(i, dummy.matrix)
      refs.current[b.kind + 'g']?.setMatrixAt(i, dummy.matrix)
    }
    for (const k of KIND_LIST)
      for (const x of ['s', 'g']) {
        const m = refs.current[k + x]
        if (!m) continue
        m.count = n[k] ?? 0
        m.instanceMatrix.needsUpdate = true
      }
  })
  return (
    <group>
      {KIND_LIST.map((k) => {
        const g = breakGeo(k, w.color, w.color2)
        return (
          <group key={k}>
            {g.solid && <instancedMesh ref={(m) => void (refs.current[k + 's'] = m)} args={[g.solid, feltMat(), 100]} castShadow receiveShadow frustumCulled={false} />}
            {g.glow && <instancedMesh ref={(m) => void (refs.current[k + 'g'] = m)} args={[g.glow, glowMat(), 100]} frustumCulled={false} />}
          </group>
        )
      })}
    </group>
  )
}

// ---------------------------------------------------------------- coin, gem, kumaş parçaları, hoverboard izi
const TRAIL = 70
const col = new THREE.Color()
export function LootView({ world }: { world: number }) {
  const w = WORLDS[world]
  const coin = useRef<THREE.InstancedMesh>(null)
  const gem = useRef<THREE.InstancedMesh>(null)
  const scrap = useRef<THREE.InstancedMesh>(null)
  const trail = useRef<THREE.InstancedMesh>(null)
  const tr = useRef({ head: 0, acc: 0, p: Array.from({ length: TRAIL }, () => ({ x: 0, y: 0, z: 0, age: 9 })) })
  const boardId = useGame((s) => s.settings.board)
  const trailCol = BOARDS.find((b) => b.id === boardId)!.trail
  useFrame((_, dt) => {
    let c = 0
    let g = 0
    for (const l of rt.loot) {
      dummy.position.copy(l.pos)
      dummy.rotation.set(0, l.rot, 0)
      dummy.scale.setScalar(Math.min(1, l.age * 6))
      dummy.updateMatrix()
      if (l.kind) gem.current!.setMatrixAt(g++, dummy.matrix)
      else coin.current!.setMatrixAt(c++, dummy.matrix)
    }
    coin.current!.count = c
    gem.current!.count = g
    coin.current!.instanceMatrix.needsUpdate = gem.current!.instanceMatrix.needsUpdate = true
    const s = scrap.current!
    rt.scraps.forEach((q, i) => {
      dummy.position.copy(q.pos)
      dummy.rotation.set(q.age * 9, i, q.age * 7)
      dummy.scale.setScalar(q.size * (1 - q.age / q.life) * 1.6)
      dummy.updateMatrix()
      s.setMatrixAt(i, dummy.matrix)
      s.setColorAt(i, q.color)
    })
    s.count = rt.scraps.length
    s.instanceMatrix.needsUpdate = true
    if (s.instanceColor) s.instanceColor.needsUpdate = true

    const T = tr.current
    T.acc += dt
    if ((rt.board || rt.fly) && rt.speed > 3 && T.acc > 0.016) {
      T.acc = 0
      const p = T.p[T.head++ % TRAIL]
      const side = (Math.random() - 0.5) * 0.9
      p.x = rt.pos.x - Math.sin(rt.yaw) * 1.5 + Math.cos(rt.yaw) * side
      p.z = rt.pos.z - Math.cos(rt.yaw) * 1.5 - Math.sin(rt.yaw) * side
      p.y = rt.pos.y + 0.75 + Math.random() * 0.25
      p.age = 0
    }
    const t = trail.current!
    T.p.forEach((p, i) => {
      p.age += dt
      const k = Math.max(0, 1 - p.age / 1.1)
      dummy.position.set(p.x, p.y + p.age * 0.4, p.z)
      dummy.rotation.set(p.age * 4, i, 0)
      dummy.scale.setScalar(k * 0.34)
      dummy.updateMatrix()
      t.setMatrixAt(i, dummy.matrix)
      t.setColorAt(i, col.set(i % 4 === 0 ? '#ffffff' : trailCol))
    })
    t.instanceMatrix.needsUpdate = true
    if (t.instanceColor) t.instanceColor.needsUpdate = true
  })
  const cg = coinGeo(w.color, w.color2)
  return (
    <group>
      <instancedMesh ref={coin} args={[cg.solid, feltMat(), 400]} frustumCulled={false} />
      <instancedMesh ref={gem} args={[gemGeo().glow, glowMat(), 400]} frustumCulled={false} />
      <instancedMesh ref={scrap} args={[undefined, undefined, 270]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 0.2]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh ref={trail} args={[undefined, undefined, TRAIL]} frustumCulled={false}>
        <octahedronGeometry args={[1]} />
        <meshBasicMaterial toneMapped={false} transparent opacity={0.85} />
      </instancedMesh>
    </group>
  )
}
