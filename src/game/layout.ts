import { WORLDS, ZONES, type DecorKind } from '../data/worlds'
import type { PanelId } from '../store/ui'

export const ZW = 76
export const ZL = 92
const HW = ZW / 2
const HL = ZL / 2

export interface Floor { x: number; z: number; hx: number; hz: number; y: number }
export interface Box { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; cam?: boolean; gate?: number }
export interface Circle { x: number; z: number; r: number }
export interface Interact {
  id: string
  type: 'egg' | 'gate' | 'portal' | 'panel' | 'warp'
  x: number
  y: number
  z: number
  r: number
  egg?: string
  zone?: number
  panel?: PanelId
  to?: [number, number, number]
  label?: string
}
export interface DecorItem { kind: DecorKind; x: number; y: number; z: number; s: number; rot: number }
export interface Layout {
  world: number
  floors: Floor[]
  boxes: Box[]
  circles: Circle[]
  interacts: Interact[]
  decor: Record<number, DecorItem[]>
  secretRoom: { x: number; z: number; hx: number; hz: number; y: number }
}

export const zoneCz = (z: number) => -WORLDS.find((w) => w.zones.includes(z))!.zones.indexOf(z) * ZL
export const zoneSpawn = (z: number): [number, number, number] => [0, 0, zoneCz(z) + 30]
export const bossPos = (z: number): [number, number] => (z === 11 ? [0, zoneCz(z) - 24] : [22, zoneCz(z) - 32])
export const eggPos = (z: number): [number, number] => [-14, zoneCz(z) + 25]
export const GATE_HALF = 7

/** Gizli #2: neredeyse görünmez bulut parkuru */
export const OBBY = Array.from({ length: 9 }, (_, i) => ({
  x: -45 - i * 7.2, z: -2 * ZL + Math.sin(i * 1.7) * 4.5, y: 0.6 + i * 0.85, hx: 2.1, hz: 2.3,
}))
export const ISLAND = { x: -121, z: -2 * ZL, hx: 13, hz: 12, y: 7.6 }
export const PANEL_POS = { x: 30, z: -39, r: 2.2 }
export const WATERFALL = { x: 38, z: -38, half: 4.5 }
export const NEEDLE = { x: 0, z: -ZL - 41 }

export function rng(seed: number) {
  let a = seed * 2654435761
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SOLID_R: Partial<Record<DecorKind, number>> = {
  cottonTree: 1, palm: 0.7, parasol: 0.35, cart: 1.8, knitPine: 1.3, pompomTree: 0.9, spoolColumn: 1.4, thimble: 1.5,
  zipTower: 2.2, capsule: 1.3, bobbin: 2, yarnRock: 1.8, lantern: 0.4, beadCluster: 1,
}

function build(w: number): Layout {
  const zones = WORLDS[w].zones
  const floors: Floor[] = []
  const boxes: Box[] = []
  const circles: Circle[] = []
  const interacts: Interact[] = []
  const decor: Record<number, DecorItem[]> = {}
  const zEnd = -(zones.length - 1) * ZL - HL

  // yan duvarlar: gizli geçitlerde boşluk bırakılır
  const side = (sgn: 1 | -1, gap: [number, number] | null) => {
    const x0 = sgn > 0 ? HW : -HW - 2
    const seg = (a: number, b: number) => boxes.push({ x0, x1: x0 + 2, z0: a, z1: b, y0: -5, y1: 40 })
    if (!gap) return seg(zEnd - 2, HL + 2)
    seg(zEnd - 2, gap[0])
    seg(gap[1], HL + 2)
  }
  side(1, w === 0 ? [WATERFALL.z - 4, WATERFALL.z + 4] : null)
  side(-1, w === 1 ? [-2 * ZL - 4, -2 * ZL + 4] : null)
  boxes.push({ x0: -HW - 2, x1: HW + 2, z0: HL, z1: HL + 2, y0: -5, y1: 40 })
  boxes.push({ x0: -HW - 2, x1: HW + 2, z0: zEnd - 2, z1: zEnd, y0: -5, y1: 40 })

  zones.forEach((zid, li) => {
    const cz = -li * ZL
    floors.push({ x: 0, z: cz, hx: HW + 0.5, hz: HL + 0.01, y: 0 })
    const [ex, ez] = eggPos(zid)
    interacts.push({ id: 'egg-z' + zid, type: 'egg', x: ex, y: 0, z: ez, r: 6.5, egg: 'z' + zid })
    circles.push({ x: ex, z: ez, r: 2 })
    if (li < zones.length - 1) {
      const gz = cz - HL
      for (const s of [-1, 1])
        boxes.push({ x0: s > 0 ? GATE_HALF : -HW, x1: s > 0 ? HW : -GATE_HALF, z0: gz - 1, z1: gz + 1, y0: -1, y1: 40, cam: true })
      boxes.push({ x0: -GATE_HALF, x1: GATE_HALF, z0: gz - 0.6, z1: gz + 0.6, y0: -1, y1: 40, gate: zid + 1 })
      interacts.push({ id: 'gate' + (zid + 1), type: 'gate', x: 0, y: 0, z: gz + 3, r: 9, zone: zid + 1 })
    } else if (w < 3) {
      interacts.push({ id: 'portal' + (zid + 1), type: 'portal', x: 0, y: 0, z: cz - 40, r: 6.5, zone: zid + 1 })
    }

    // dekor yerleşimi (her zaman aynı tohum -> aynı harita)
    const r = rng(zid + 11)
    const list: DecorItem[] = []
    const pads: [number, number, number][] = [
      [0, cz + 34, 9], [ex, ez, 6], [...bossPos(zid), 7] as [number, number, number], [0, cz - 40, 11], [22, cz + 22, 6], [22, cz + 34, 6],
      [-27, cz + 34, 6], [PANEL_POS.x, cz + PANEL_POS.z, zid === 7 ? 5 : 0], [36, WATERFALL.z, zid === 0 ? 7 : 0],
      [-36, cz, zid === 6 ? 7 : 0],
    ]
    for (const [kind, n, place, s0, s1] of ZONES[zid].decor) {
      for (let i = 0; i < n; i++) {
        for (let t = 0; t < 20; t++) {
          let x: number
          let z: number
          let y = 0
          const s = s0 + r() * (s1 - s0)
          if (place === 'in') {
            x = (r() - 0.5) * (ZW - 14)
            z = cz + (r() - 0.5) * (ZL - 10)
          } else if (place === 'edge') {
            x = (r() < 0.5 ? -1 : 1) * (HW - 2.5 - r() * 6)
            z = cz + (r() - 0.5) * (ZL - 10)
          } else {
            x = (r() < 0.5 ? -1 : 1) * (HW + 26 + r() * 60)
            z = cz + (r() - 0.5) * ZL
            y = -7 + r() * 16
            if (kind === 'woolHill' || kind === 'zipTower') y = -8
            if (w === 0 && li < 2 && x > 0) x += 30
            if (w === 1 && li === 2 && x < 0) y -= 12
          }
          if (place !== 'out' && pads.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr)) continue
          if (kind === 'laceArch' || kind === 'scissorArch') x = Math.sign(x) * (HW - 5)
          const cr = SOLID_R[kind]
          if (place !== 'out' && cr && circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + cr * s + 0.5)) continue
          list.push({ kind, x, y, z, s, rot: kind === 'laceArch' || kind === 'scissorArch' ? Math.PI / 2 : r() * Math.PI * 2 })
          if (place !== 'out' && cr) circles.push({ x, z, r: cr * s })
          break
        }
      }
    }
    decor[zid] = list
  })

  const panel = (id: PanelId, x: number, z: number, label: string) => {
    interacts.push({ id, type: 'panel', panel: id, x, y: 0, z, r: 5, label })
    circles.push({ x, z, r: 2 })
  }
  if (w === 0) {
    panel('golden', 22, 22, 'Altın Makine')
    panel('codes', 22, 34, 'Kod Kiosku')
    panel('upgrades', -27, 34, 'Yükseltme Kiosku')
  }
  if (w === 1) panel('rainbow', 22, 22, 'Gökkuşağı Makinesi')
  if (w > 0) interacts.push({ id: 'back', type: 'portal', x: -28, y: 0, z: 38, r: 5.5, zone: zones[0] - 1, label: 'back' })

  // gizli odalar
  let secretRoom: Layout['secretRoom']
  const room = (x: number, z: number, hx: number, hz: number, y: number, eggOff: [number, number]) => {
    secretRoom = { x, z, hx, hz, y }
    floors.push({ x, z, hx, hz, y })
    interacts.push({ id: 'egg-s' + w, type: 'egg', x: x + eggOff[0], y, z: z + eggOff[1], r: 6.5, egg: 's' + w })
    circles.push({ x: x + eggOff[0], z: z + eggOff[1], r: 2 })
  }
  const walls = (x: number, z: number, hx: number, hz: number, openLeft = false) => {
    boxes.push({ x0: x + hx, x1: x + hx + 2, z0: z - hz, z1: z + hz, y0: -5, y1: 40, cam: true })
    boxes.push({ x0: x - hx, x1: x + hx, z0: z - hz - 2, z1: z - hz, y0: -5, y1: 40, cam: true })
    boxes.push({ x0: x - hx, x1: x + hx, z0: z + hz, z1: z + hz + 2, y0: -5, y1: 40, cam: true })
    if (!openLeft) boxes.push({ x0: x - hx - 2, x1: x - hx, z0: z - hz, z1: z + hz, y0: -5, y1: 40, cam: true })
  }
  if (w === 0) {
    room(53, WATERFALL.z, 15, 14, 0, [6, 0])
    walls(53, WATERFALL.z, 15, 14, true)
  } else if (w === 1) {
    for (const o of OBBY) floors.push(o)
    room(ISLAND.x, ISLAND.z, ISLAND.hx, ISLAND.hz, ISLAND.y, [-5, 0])
    interacts.push({ id: 'exit', type: 'warp', x: ISLAND.x + 3, y: ISLAND.y, z: ISLAND.z + 8, r: 3, to: [-28, 0, -2 * ZL], label: 'Tül Bulutları\'na dön' })
  } else if (w === 2) {
    room(170, 0, 15, 15, 0, [0, -6])
    walls(170, 0, 15, 15)
    interacts.push({ id: 'exit', type: 'warp', x: 159, y: 0, z: 7, r: 3, to: [24, 0, -32], label: 'Fermuar Şehri\'ne dön' })
  } else {
    interacts.push({ id: 'needle', type: 'warp', x: NEEDLE.x, y: 0, z: NEEDLE.z, r: 4, to: [170, 0, 10], label: 'İğne deliğinden geç' })
    room(170, 0, 22, 22, 0, [0, -8])
    walls(170, 0, 22, 22)
    interacts.push({ id: 'exit', type: 'warp', x: 153, y: 0, z: 12, r: 3, to: [-14, 0, -ZL - 34], label: 'Tapınağa dön' })
  }
  return { world: w, floors, boxes, circles, interacts, decor, secretRoom: secretRoom! }
}
export const LAYOUTS: Layout[] = WORLDS.map((w) => build(w.id))
