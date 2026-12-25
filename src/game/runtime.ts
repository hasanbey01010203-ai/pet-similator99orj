import * as THREE from 'three'
import type { Tier } from '../data/types'

/** Kare başına değişen her şey burada, React dışında tutulur. */
export type BreakKind = 'pile' | 'tower' | 'crate' | 'safe' | 'gems' | 'mini' | 'boss' | 'pinata'
export interface Breakable {
  kind: BreakKind
  zone: number
  boss: boolean
  x: number
  z: number
  rot: number
  hp: number
  max: number
  alive: boolean
  respawn: number
  born: number
  shake: number
  shown: number
  /** altın dalgasında para katı */
  gold?: boolean
  special?: 'pinata' | 'tower'
}
export interface PetRt {
  u: string
  id: string
  tier: Tier
  size: number
  power: number
  pos: THREE.Vector3
  y: number
  yaw: number
  phase: number
  target: Breakable | null
  cool: number
  squash: number
}
export interface Loot { kind: 0 | 1; pos: THREE.Vector3; vel: THREE.Vector3; age: number; coins: number; gems: number; rot: number; pull: boolean }
export interface Scrap { pos: THREE.Vector3; vel: THREE.Vector3; age: number; life: number; color: THREE.Color; size: number }
export interface DmgNum { x: number; y: number; z: number; text: string; age: number; color: string; size: number; dx: number }

export type EventId = 'rain' | 'gold' | 'pinata' | 'thief' | 'balloon'

export const rt = {
  t: 0,
  world: -1,
  pos: new THREE.Vector3(0, 0, 37),
  velY: 0,
  yaw: Math.PI,
  speed: 0,
  grounded: true,
  groundY: 0,
  lastSafe: [0, 0, 37] as [number, number, number],
  turn: 0,
  board: false,
  riding: null as string | null,
  /** admin modunda uçuş; lift dokunmatik yukarı/aşağı düğmesi */
  fly: false,
  lift: 0,
  rideY: 0,
  cam: { yaw: 0, pitch: 0.42, dist: 15, cur: 15, shake: 0 },
  keys: new Set<string>(),
  joy: { x: 0, y: 0 },
  jump: false,
  pets: [] as PetRt[],
  breakables: [] as Breakable[],
  manual: null as Breakable | null,
  loot: [] as Loot[],
  scraps: [] as Scrap[],
  nums: [] as DmgNum[],
  petsVersion: 0,
  panelT: 0,
  portalOpen: false,
  /** Coşku dolumu 0-1 ve kalan süre */
  rage: 0,
  rageT: 0,
  /** sürpriz etkinlik */
  ev: null as { id: EventId; z: number; t: number; acc: number } | null,
  evNext: 55,
  thief: { x: 0, z: 0, yaw: 0, on: false, phase: 0 },
  balloons: [] as { x: number; y: number; z: number; c: number; ph: number }[],
  hearts: [] as { x: number; y: number; z: number; age: number }[],
  race: null as { rings: [number, number][]; i: number; t: number; wait: number } | null,
  tower: null as { floor: number; left: number; pause: number; from: [number, number, number] } | null,
  /** kutlamayı geçme isteği */
  skip: false,
  /** karede biriken kazanç; mağazaya topluca yazılır */
  bankC: 0,
  bankG: 0,
  bankT: 0,
}
const col = new THREE.Color()
export function burst(x: number, y: number, z: number, n: number, colors: string[], power = 7, size = 0.22) {
  for (let i = 0; i < n && rt.scraps.length < 260; i++) {
    const a = Math.random() * Math.PI * 2
    const q = power * (0.3 + Math.random() * 0.7)
    rt.scraps.push({
      pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(Math.cos(a) * q, 3 + Math.random() * power, Math.sin(a) * q),
      age: 0, life: 0.6 + Math.random() * 0.6, color: col.set(colors[i % colors.length]).clone(), size: size * (0.6 + Math.random() * 0.8),
    })
  }
}
