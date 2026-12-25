import { Hud, PerspectiveCamera } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { sfx } from '../audio/sfx'
import { EGG_BY_ID } from '../data/eggs'
import { PET_BY_ID, RARITIES } from '../data/pets'
import type { Rarity } from '../data/types'
import { finishHatch } from '../game/actions'
import { rt } from '../game/runtime'
import { useUI } from '../store/ui'
import { eggShell } from './models'
import { celebrate } from './overlay'
import { animatePet, createPet, disposePet, type PetObj } from './petModel'
import { raysTex } from './textures'
import { Model } from './World'

const RANK: Rarity[] = ['basic', 'rare', 'epic', 'legendary', 'mythical', 'secret', 'exclusive']
/** z=0 düzleminde görünen yükseklik (fov 40, uzaklık 10) */
export const VIEW_H = 2 * 10 * Math.tan((20 * Math.PI) / 180)
export function hatchLayout(n: number, aspect: number): { x: number; y: number; s: number }[] {
  const portrait = aspect < 0.95
  const cols = n === 1 ? 1 : n <= 3 ? n : portrait ? 2 : n <= 4 ? n : 4
  const rows = Math.ceil(n / cols)
  const cw = Math.min(n === 1 ? 5 : 2.9, (VIEW_H * aspect * 0.94) / cols)
  const ch = Math.min(n === 1 ? 5 : 3, (VIEW_H * 0.88) / rows)
  const s = Math.min(cw / 2.7, ch / 3) * (n === 1 ? 0.95 : 0.9)
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols)
    const inRow = r === rows - 1 ? n - r * cols : cols
    return { x: ((i % cols) - (inRow - 1) / 2) * cw, y: ((rows - 1) / 2 - r) * ch + 0.15, s }
  })
}
const levelOf = (id: string) => ({ normal: 0, koca: 1, dev: 2, ulu: 3 })[PET_BY_ID[id].tier]

function Stage() {
  const hatch = useUI((s) => s.hatch)!
  const size = useThree((s) => s.size)
  const egg = EGG_BY_ID[hatch.eggId]
  const pos = hatchLayout(hatch.results.length, size.width / size.height)
  const top = useMemo(() => Math.max(...hatch.results.map((r) => levelOf(r.pet.d))), [hatch])
  const pets = useMemo(() => hatch.results.map((r) => createPet(r.pet.d, r.pet.v, r.pet.s, { aura: false })), [hatch])
  useEffect(() => () => pets.forEach(disposePet), [pets])
  const beam = useRef<THREE.Mesh>(null)
  const dim = useRef<THREE.MeshBasicMaterial>(null)
  const eggs = useRef<(THREE.Group | null)[]>([])
  const petRefs = useRef<(THREE.Group | null)[]>([])
  const rays = useRef<(THREE.Mesh | null)[]>([])
  const st = useRef({ t: 0, open: false, done: false })
  const open = hatch.fast ? 0.75 : 1.2
  const hold = top > 0 ? 4.6 : hatch.fast ? 0.95 : 1.6
  useFrame((_, raw) => {
    const s = st.current
    s.t += Math.min(raw, 0.05)
    // tıklama, E ya da Boşluk: önce yumurtayı açar, sonra kutlamayı geçer
    if (rt.skip) {
      rt.skip = false
      if (!s.open) s.t = Math.max(s.t, open)
      else if (s.t - open > (top > 0 ? 1.2 : 0.3)) s.t = open + hold + 0.01
    }
    const { t } = s
    const k = Math.min(1, t / open)
    if (!s.open) sfx.shake(Math.floor(k * 9))
    if (!s.open && t >= open) {
      s.open = true
      sfx.crack()
      if (top) sfx.fanfare(top)
      else sfx.reveal(Math.max(...hatch.results.map((r) => RANK.indexOf(PET_BY_ID[r.pet.d].rarity))))
      celebrate(top, size.width, size.height)
      useUI.setState({ hatchPhase: 'reveal' })
    }
    const u = Math.max(0, t - open)
    const pop = u === 0 ? 0 : 1 + Math.exp(-u * 7) * Math.sin(u * 16) * 0.6 - Math.exp(-u * 14)
    if (dim.current) dim.current.opacity = Math.min(0.62, t * 2.5)
    if (beam.current) {
      beam.current.visible = s.open && top > 0
      beam.current.rotation.z = -t * 0.35
      beam.current.scale.setScalar(Math.min(1, u * 2.5) * 24)
      ;(beam.current.material as THREE.MeshBasicMaterial).color.setHSL((t * 0.25) % 1, 1, 0.62)
    }
    pos.forEach((p, i) => {
      const e = eggs.current[i]
      const o = petRefs.current[i]
      const r = rays.current[i]
      if (e) {
        const inn = Math.min(1, t * 4)
        e.scale.setScalar(p.s * 1.02 * inn * (1 + k * 0.16))
        e.rotation.z = Math.sin(t * (18 + k * 34) + i) * (0.05 + k * k * 0.28) * (s.open ? 0 : 1)
        e.rotation.y = t * 1.2
        const [a, b] = e.children
        a.position.y = u * 9
        a.rotation.x = u * 5
        a.rotation.z = u * 3
        b.position.y = -u * 8
        b.rotation.x = -u * 3
        e.visible = u < 0.6
      }
      if (o) {
        o.visible = s.open
        const lv = levelOf(hatch.results[i].pet.d)
        o.scale.setScalar(Math.max(0.001, pop) * p.s * (lv ? 1.35 : 1.15))
        o.rotation.y = Math.sin(t * 1.6) * 0.45
        o.position.y = p.y - p.s * 0.95 + Math.abs(Math.sin(u * 5)) * 0.16
        animatePet(pets[i] as PetObj, rt.t + i, raw)
      }
      if (r) {
        r.visible = s.open
        r.scale.setScalar(Math.max(0.001, pop) * p.s * 3.6)
        r.rotation.z = t * 0.7
      }
    })
    if (!s.done && t > open + hold) {
      s.done = true
      finishHatch()
    }
  })
  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 10]} fov={40} />
      <hemisphereLight args={['#ffffff', '#b9a0d8', 2.2]} />
      <directionalLight position={[3, 5, 6]} intensity={2.4} />
      <mesh position-z={-6}>
        <planeGeometry args={[60, 40]} />
        <meshBasicMaterial ref={dim} color="#2a1840" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={beam} position-z={-4} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={raysTex()} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {pos.map((p, i) => (
        <group key={i}>
          <mesh ref={(m) => void (rays.current[i] = m)} position={[p.x, p.y, -2]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={raysTex()} color={RARITIES[PET_BY_ID[hatch.results[i].pet.d].rarity].color} transparent opacity={0.8} depthWrite={false} toneMapped={false} />
          </mesh>
          <group ref={(m) => void (eggs.current[i] = m)} position={[p.x, p.y, 0]}>
            <group><Model g={eggShell(true, ...egg.colors)} cast={false} /></group>
            <group><Model g={eggShell(false, ...egg.colors)} cast={false} /></group>
          </group>
          <group ref={(m) => void (petRefs.current[i] = m)} position={[p.x, p.y, 0]} visible={false}>
            <primitive object={pets[i]} />
          </group>
        </group>
      ))}
    </>
  )
}
export function HatchView() {
  const key = useUI((s) => s.hatch?.key)
  return key === undefined ? null : (
    <Hud key={key}>
      <Stage />
    </Hud>
  )
}
