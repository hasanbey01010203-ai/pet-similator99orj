import * as THREE from 'three'
import { sfx } from '../audio/sfx'
import { BOOSTS, fmt, type BoostId } from '../data/meta'
import { bestNormalPower, PET_BY_ID, petPower, TIERS, zoneScale } from '../data/pets'
import { WORLDS } from '../data/worlds'
import { coinMult, damageMult, teamPower, useGame } from '../store/game'
import { toast } from '../store/ui'
import { addRage, specialBroken } from './events'
import { bossPos, LAYOUTS, zoneCz } from './layout'
import { burst, rt, type Breakable, type BreakKind, type Loot, type PetRt } from './runtime'

export const KINDS: Record<BreakKind, { name: string; hp: number; r: number; h: number; weight: number; coin: number; gems: number; gemChance: number; respawn: number; bits: number; colors: string[] }> = {
  pile: { name: 'Coin Yığını', hp: 25, r: 1.2, h: 1.1, weight: 34, coin: 0.5, gems: 1, gemChance: 0.1, respawn: 4, bits: 5, colors: ['#ffc533', '#fff3b0'] },
  tower: { name: 'Coin Kulesi', hp: 70, r: 1.3, h: 2.2, weight: 24, coin: 0.52, gems: 1, gemChance: 0.15, respawn: 5, bits: 7, colors: ['#ffc533', '#ffffff'] },
  crate: { name: 'Dikiş Kutusu', hp: 160, r: 1.5, h: 2, weight: 18, coin: 0.52, gems: 2, gemChance: 0.2, respawn: 6, bits: 9, colors: ['#b9743c', '#ff8f70', '#ffe7c2'] },
  safe: { name: 'Teneke Kasa', hp: 420, r: 1.6, h: 1.9, weight: 9, coin: 0.56, gems: 4, gemChance: 0.4, respawn: 8, bits: 12, colors: ['#2f6fd0', '#ffd23f', '#dbe8ff'] },
  gems: { name: 'Gem Yığını', hp: 180, r: 1.4, h: 1.5, weight: 11, coin: 0.05, gems: 6, gemChance: 1, respawn: 8, bits: 8, colors: ['#7df9ff', '#ff9de6', '#ffffff'] },
  mini: { name: 'Mini Sandık', hp: 1100, r: 1.8, h: 2, weight: 4, coin: 0.62, gems: 14, gemChance: 1, respawn: 14, bits: 18, colors: ['#c93b6b', '#ffd23f'] },
  pinata: { name: 'Piñata', hp: 1, r: 1.8, h: 3.6, weight: 0, coin: 0, gems: 0, gemChance: 0, respawn: 9, bits: 26, colors: ['#ff5f8a', '#ffd23f', '#4fc3ff', '#5fd068'] },
  boss: { name: 'BOSS SANDIK', hp: 12000, r: 4.2, h: 5.5, weight: 0, coin: 0.68, gems: 70, gemChance: 1, respawn: 60, bits: 46, colors: ['#7a3fd1', '#ffd23f', '#ff7be0', '#ffffff'] },
}
export const BOSS_NAMES = ['Çayır Boss Sandığı', 'Kıyı Boss Sandığı', 'Maden Boss Sandığı', 'Dev Buz Sandığı', 'Koru Boss Sandığı', 'Harabe Boss Sandığı', 'Bulut Boss Sandığı', 'Şehir Boss Sandığı', 'Lab Boss Sandığı', 'Çekirdek Boss Sandığı', 'Uçurum Boss Sandığı', 'Ulu Kozmik Sandık']
const PER_ZONE = 22
const pickKind = (): BreakKind => {
  let r = Math.random() * 100
  for (const k of Object.keys(KINDS) as BreakKind[]) if ((r -= KINDS[k].weight) < 0) return k
  return 'pile'
}
function place(b: Breakable) {
  if (b.boss) {
    ;[b.x, b.z] = bossPos(b.zone)
    b.kind = 'boss'
    b.rot = b.zone === 11 ? 0 : -0.5
  } else {
    b.kind = pickKind()
    const cz = zoneCz(b.zone)
    const [bx, bz] = bossPos(b.zone)
    for (let t = 0; t < 40; t++) {
      b.x = (Math.random() - 0.5) * 56
      b.z = cz + 15 - Math.random() * 50
      if (Math.hypot(b.x - bx, b.z - bz) < 8.5) continue
      if (LAYOUTS[rt.world].keep.some((k) => b.x > k.x0 && b.x < k.x1 && b.z > k.z0 && b.z < k.z1)) continue
      if (Math.abs(b.x) < 9 && b.z < cz - 31) continue
      if (b.x > 25 && b.z < cz - 28) continue
      if (LAYOUTS[rt.world].circles.some((c) => Math.hypot(c.x - b.x, c.z - b.z) < c.r + 2)) continue
      if (rt.breakables.every((o) => o === b || !o.alive || Math.hypot(o.x - b.x, o.z - b.z) > 4.2)) break
    }
    b.rot = Math.random() * 6.28
  }
  const hpScale = b.boss && b.zone === 11 ? 3 : 1
  b.max = b.hp = Math.round(KINDS[b.kind].hp * zoneScale(b.zone) * hpScale)
  b.alive = true
  b.gold = rt.ev?.id === 'gold' && rt.ev.z === b.zone
  b.born = rt.t
  b.shake = 0
  b.shown = 0
}
/** Mevcut dünyadaki her açık bölge için nesneleri hazırlar */
export function ensureBreakables() {
  const g = useGame.getState()
  for (const z of WORLDS[rt.world].zones) {
    if (z > g.maxZone || rt.breakables.some((b) => b.zone === z)) continue
    for (let i = 0; i <= PER_ZONE; i++) {
      const b: Breakable = { kind: 'pile', zone: z, boss: i === 0, x: 0, z: 0, rot: 0, hp: 1, max: 1, alive: false, respawn: 0, born: 0, shake: 0, shown: 0 }
      rt.breakables.push(b)
      place(b)
    }
  }
}

export function hurt(b: Breakable, dmg: number, color = '#ffffff', big = false) {
  if (!b.alive) return
  b.hp -= dmg
  b.shake = 1
  b.shown = rt.t
  const k = KINDS[b.kind]
  if (rt.nums.length < 70)
    rt.nums.push({ x: b.x + (Math.random() - 0.5) * k.r, y: k.h + 0.6 + Math.random() * 0.6, z: b.z, text: fmt(dmg), age: 0, color, size: big ? 1.5 : 1, dx: (Math.random() - 0.5) * 60 })
  sfx.hit()
  if (b.hp <= 0) shatter(b)
}
function shatter(b: Breakable) {
  const k = KINDS[b.kind]
  const g = useGame.getState()
  b.alive = false
  b.respawn = rt.t + k.respawn * (0.8 + Math.random() * 0.5)
  if (rt.manual === b) rt.manual = null
  sfx.pop(b.boss || b.kind === 'mini')
  if (b.boss) rt.cam.shake = Math.max(rt.cam.shake, 0.7)
  burst(b.x, k.h * 0.5, b.z, b.boss ? 60 : 14, k.colors, b.boss ? 14 : 7, b.boss ? 0.45 : 0.24)
  g.count('k_' + b.kind)
  if (b.special) {
    if (rt.manual === b) rt.manual = null
    if (b.special === 'pinata') spill(b.x, 2.4, b.z, 1000 * zoneScale(b.zone), 0, k.bits, 10)
    specialBroken(b)
    return
  }
  if (b.boss) {
    g.count('boss' + b.zone)
    g.count('bosses')
  }
  addRage(b.boss ? 0.35 : b.kind === 'mini' ? 0.12 : 0.028)
  const coins = Math.round(b.max * k.coin * coinMult(g) * (b.gold ? 3 : 1))
  const gems = Math.random() < k.gemChance ? Math.round(k.gems * (1 + b.zone * 0.45)) : 0
  spill(b.x, k.h * 0.6, b.z, coins, gems, k.bits, b.boss ? 11 : 6.5)
  const drop = b.boss ? 0.5 : b.kind === 'mini' ? 0.12 : 0
  if (Math.random() < drop) {
    const id = (['coin', 'damage', 'luck'] as BoostId[])[Math.floor(Math.random() * 3)]
    useGame.setState((s) => ({ potions: { ...s.potions, [id]: s.potions[id] + 1 } }))
    toast(`${BOOSTS[id].name} düştü!`, 'good')
  }
  g.count('broken')
}
function spill(x: number, y: number, z: number, coins: number, gems: number, bits: number, pow: number) {
  const gb = gems > 0 ? Math.min(gems, Math.max(1, Math.round(bits / 3))) : 0
  // yer kalmadıysa ödül kaybolmaz, doğrudan bakiyeye yazılır
  if (rt.loot.length + bits + gb > 380) {
    rt.bankC += coins
    rt.bankG += gems
    return
  }
  const mk = (kind: 0 | 1, c: number, g: number): Loot => {
    const a = Math.random() * Math.PI * 2
    const q = pow * (0.35 + Math.random() * 0.65)
    return { kind, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(Math.cos(a) * q, 7 + Math.random() * 6, Math.sin(a) * q), age: 0, coins: c, gems: g, rot: Math.random() * 6, pull: false }
  }
  for (let i = 0; i < bits; i++) rt.loot.push(mk(0, coins / bits, 0))
  let left = gems
  for (let i = 0; i < gb; i++) {
    const v = Math.ceil(left / (gb - i))
    left -= v
    rt.loot.push(mk(1, 0, v))
  }
}
export function updateBreakables(dt: number) {
  for (const b of rt.breakables) {
    if (b.shake > 0) b.shake = Math.max(0, b.shake - dt * 5)
    if (!b.alive && !b.special && rt.t >= b.respawn) place(b)
  }
}

export function updateLoot(dt: number) {
  const g = useGame.getState()
  const range = 9 * (1 + g.upgrades.magnet * 0.2)
  const py = rt.pos.y + 1.2
  for (let i = rt.loot.length - 1; i >= 0; i--) {
    const l = rt.loot[i]
    l.age += dt
    const dx = rt.pos.x - l.pos.x
    const dy = py - l.pos.y
    const dz = rt.pos.z - l.pos.z
    const d = Math.hypot(dx, dy, dz)
    if (!l.pull && l.age > 0.55 && (d < range || l.age > 12 || (rt.fly && Math.hypot(dx, dz) < range))) l.pull = true
    if (l.pull) {
      const sp = Math.min(d / dt, 16 + (l.age - 0.5) * 34 + rt.speed)
      l.pos.x += (dx / (d || 1)) * sp * dt
      l.pos.y += (dy / (d || 1)) * sp * dt
      l.pos.z += (dz / (d || 1)) * sp * dt
      if (d < 1.1) {
        rt.bankC += l.coins
        rt.bankG += l.gems
        if (l.kind) sfx.gem()
        else sfx.coin()
        rt.loot[i] = rt.loot[rt.loot.length - 1]
        rt.loot.pop()
      }
    } else {
      l.vel.y -= 30 * dt
      l.pos.addScaledVector(l.vel, dt)
      if (l.pos.y < 0.4) {
        l.pos.y = 0.4
        l.vel.y = Math.abs(l.vel.y) > 3 ? -l.vel.y * 0.45 : 0
        l.vel.x *= 0.7
        l.vel.z *= 0.7
      }
    }
    l.rot += dt * 5
  }
  for (let i = rt.scraps.length - 1; i >= 0; i--) {
    const s = rt.scraps[i]
    s.age += dt
    s.vel.y -= 22 * dt
    s.pos.addScaledVector(s.vel, dt)
    if (s.age > s.life) {
      rt.scraps[i] = rt.scraps[rt.scraps.length - 1]
      rt.scraps.pop()
    }
  }
  rt.bankT += dt
  if (rt.bankT > 0.1 && (rt.bankC >= 1 || rt.bankG >= 1)) flushBank()
}
export function flushBank() {
  const c = Math.floor(rt.bankC + 1e-6)
  const g = Math.floor(rt.bankG + 1e-6)
  rt.bankC = Math.max(0, rt.bankC - c)
  rt.bankG = Math.max(0, rt.bankG - g)
  rt.bankT = 0
  if (c || g) useGame.getState().earn(rt.world, c, g)
}
/** Dünya değişirken yerdeki her şey kaybolmadan hesaba geçer */
export function collectAll() {
  for (const l of rt.loot) {
    rt.bankC += l.coins
    rt.bankG += l.gems
  }
  rt.loot.length = 0
  flushBank()
  rt.bankC = rt.bankG = 0
}

// ---------------------------------------------------------------- petler
export function syncPets() {
  const g = useGame.getState()
  const best = bestNormalPower(g.pets)
  const old = new Map(rt.pets.map((p) => [p.u, p]))
  const byU = new Map(g.pets.map((p) => [p.u, p]))
  rt.pets = g.equipped.flatMap((u): PetRt[] => {
    const o = byU.get(u)
    if (!o) return []
    const power = petPower(o, best)
    const prev = old.get(u)
    if (prev) {
      prev.power = power
      return [prev]
    }
    const d = PET_BY_ID[o.d]
    return [{ u, id: o.d, tier: d.tier, size: TIERS[d.tier].size, power, pos: rt.pos.clone(), y: 0, yaw: rt.yaw, phase: Math.random() * 6, target: null, cool: Math.random() * 0.4, squash: 0 }]
  })
  rt.pets.sort((a, b) => a.size - b.size)
  rt.petsVersion++
}
const HIT_EVERY = 0.55
const cands: { b: Breakable; d: number }[] = []
export function updatePets(dt: number) {
  const g = useGame.getState()
  const mult = damageMult(g) * (rt.rageT > 0 ? 2 : 1)
  const farm = g.settings.autoFarm
  // hedef adayları
  cands.length = 0
  // kırması uzun sürecek nesne daha uzakmış gibi sayılır: zayıf petler önce kolay olanlara gider
  const dps = Math.max(1, (rt.pets.reduce((a, p) => a + p.power, 0) * mult) / HIT_EVERY)
  if (farm)
    for (const b of rt.breakables) {
      if (!b.alive) continue
      const d = Math.hypot(b.x - rt.pos.x, b.z - rt.pos.z)
      if (d < 42 && Math.abs(rt.groundY) < 6) cands.push({ b, d: d + Math.min(45, (b.hp / dps) * 1.5) })
    }
  cands.sort((a, b) => a.d - b.d)
  const spread = Math.min(cands.length, 5)

  let row = 0
  let small = 0
  let kocaN = 0
  let bigN = 0
  const fx = Math.sin(rt.yaw)
  const fz = Math.cos(rt.yaw)
  const smallCount = rt.pets.reduce((a, p) => a + (p.size === 1 ? 1 : 0), 0)
  const smallRows = Math.ceil(smallCount / 5)
  rt.pets.forEach((p, i) => {
    p.squash = Math.max(0, p.squash - dt * 5)
    if (rt.riding === p.u) {
      p.pos.set(rt.pos.x, rt.pos.y, rt.pos.z)
      p.yaw = rt.yaw
      p.phase += dt * (rt.speed > 1 ? 11 : 3)
      p.y = rt.speed > 1 && rt.grounded ? Math.abs(Math.sin(p.phase)) * 0.9 : 0
      p.cool -= dt
      // binilen dev, yakınındaki nesneleri ezer
      if (p.cool <= 0) {
        const near = rt.breakables.find((b) => b.alive && Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < KINDS[b.kind].r + 5)
        if (near) {
          hurt(near, p.power * mult, '#7df9ff', true)
          p.cool = HIT_EVERY
        }
      }
      return
    }
    if (p.target && (!p.target.alive || Math.hypot(p.target.x - rt.pos.x, p.target.z - rt.pos.z) > 58)) p.target = null
    if (rt.manual?.alive) p.target = rt.manual
    else if (!p.target && spread) p.target = cands[i % spread].b
    else if (!farm && p.target && p.target !== rt.manual) p.target = null

    let gx: number
    let gz: number
    let gy = 0
    const tgt = p.target
    if (tgt) {
      const a = i * 2.4 + tgt.rot
      const q = KINDS[tgt.kind].r + 0.5 + p.size * 0.55
      gx = tgt.x + Math.cos(a) * q
      gz = tgt.z + Math.sin(a) * q
    } else {
      gy = rt.groundY
      let back: number
      let sideways: number
      if (p.size === 1) {
        row = Math.floor(small / 5)
        const inRow = Math.min(5, smallCount - row * 5)
        sideways = ((small % 5) - (inRow - 1) / 2) * 1.75
        back = 3 + row * 1.8
        small++
      } else if (p.size < 4) {
        sideways = ((kocaN % 3) - 1) * 4.2
        back = 5 + smallRows * 1.8 + Math.floor(kocaN / 3) * 4
        kocaN++
      } else {
        // Dev ve Ulu petler kamerayı kapatmasın diye yanlarda yürür
        const s = bigN % 2 ? -1 : 1
        const cx = Math.cos(rt.cam.yaw)
        const cz = -Math.sin(rt.cam.yaw)
        const off = (p.size * 1.15 + 3 + Math.floor(bigN / 2) * p.size * 1.2) * s
        const fwd = p.size > 7 ? 6 : 1
        gx = rt.pos.x + cx * off - Math.sin(rt.cam.yaw) * fwd
        gz = rt.pos.z + cz * off - Math.cos(rt.cam.yaw) * fwd
        bigN++
        back = sideways = NaN
      }
      if (!Number.isNaN(back)) {
        gx = rt.pos.x - fx * back + fz * sideways
        gz = rt.pos.z - fz * back - fx * sideways
      }
      gx ??= rt.pos.x
      gz ??= rt.pos.z
    }
    const dx = gx! - p.pos.x
    const dz = gz! - p.pos.z
    const d = Math.hypot(dx, dz)
    if (d > 90) p.pos.set(gx!, gy, gz!)
    const moving = d > 0.35
    if (moving) {
      const sp = Math.min(d / dt, Math.max(tgt ? 24 : 12, d * (tgt ? 3 : 4.5)))
      p.pos.x += (dx / d) * sp * dt
      p.pos.z += (dz / d) * sp * dt
    }
    p.pos.y += (gy - p.pos.y) * Math.min(1, dt * 10)
    const wantYaw = tgt && d < 3 ? Math.atan2(tgt.x - p.pos.x, tgt.z - p.pos.z) : moving && d > 0.8 ? Math.atan2(dx, dz) : rt.yaw
    let dy = wantYaw - p.yaw
    dy = Math.atan2(Math.sin(dy), Math.cos(dy))
    p.yaw += dy * Math.min(1, dt * 10)

    const inReach = tgt && d < 1.6 + p.size * 0.3
    if (inReach) {
      p.cool -= dt
      p.y = Math.sin(Math.max(0, Math.min(1, p.cool / HIT_EVERY)) * Math.PI) * (0.9 + p.size * 0.22)
      if (p.cool <= 0) {
        p.cool += HIT_EVERY
        if (p.cool < 0) p.cool = HIT_EVERY
        p.squash = 1
        const dmg = p.power * mult * (0.9 + Math.random() * 0.2)
        const colr = p.tier === 'ulu' ? '#d79bff' : p.tier === 'dev' ? '#7df9ff' : p.tier === 'koca' ? '#ffe14d' : '#ffffff'
        if (p.tier === 'ulu') {
          // alan hasarı: çevredeki her nesne tam vuruş alır
          rt.cam.shake = Math.max(rt.cam.shake, 0.22)
          burst(p.pos.x, 0.2, p.pos.z, 8, ['#c06bff', '#7df9ff'], 9, 0.3)
          const cx = tgt.x
          const cz = tgt.z
          for (const b of rt.breakables) if (b.alive && Math.hypot(b.x - cx, b.z - cz) < 15) hurt(b, dmg, colr, true)
        } else hurt(tgt, dmg, colr, p.size > 1)
      }
    } else {
      const was = Math.sin(p.phase)
      p.phase += dt * (moving && d > 0.8 ? 12 / Math.sqrt(p.size) + 2 : 3.2)
      const amp = moving && d > 0.8 ? 0.55 + p.size * 0.16 : 0.1 * p.size
      p.y = Math.abs(Math.sin(p.phase)) * amp
      if (Math.sign(was) !== Math.sign(Math.sin(p.phase))) {
        p.squash = moving ? 0.8 : 0.35
        if (p.tier === 'ulu' && moving && d > 0.8) rt.cam.shake = Math.max(rt.cam.shake, 0.2)
      }
      p.cool = Math.min(p.cool, HIT_EVERY * 0.6)
    }
  })
}
/** Nesneye tıklama: tüm petleri yönlendirir, oyuncu da küçük bir vuruş yapar */
export function commandPets(b: Breakable) {
  rt.manual = b
  useGame.getState().count('clicks')
  addRage(0.012)
  rt.pets.forEach((p) => (p.target = b))
  hurt(b, 2 + teamPower(useGame.getState()) * 0.15, '#ffb3dc')
}
