import * as THREE from 'three'
import { sfx } from '../audio/sfx'
import { zoneScale } from '../data/pets'
import { teamPower, useGame } from '../store/game'
import { toast, useUI } from '../store/ui'
import { banner, placePlayer, stopAuto, toggleFly } from './actions'
import { ARENA, LAYOUTS, zoneCz } from './layout'
import { give, rewardText } from './progress'
import { burst, rt, type Breakable, type EventId } from './runtime'
import { endRace } from './race'

// ---------------------------------------------------------------- Coşku
export const RAGE_SECS = 12
export function addRage(n: number) {
  if (rt.rageT > 0 || rt.rage >= 1) return
  rt.rage = Math.min(1, rt.rage + n)
  if (rt.rage >= 1) {
    sfx.unlock()
    toast('Coşku doldu! Patlat gitsin!', 'good')
  }
}
export function popRage() {
  if (rt.rage < 1 || rt.rageT > 0) return
  rt.rage = 0
  rt.rageT = RAGE_SECS
  useGame.getState().count('rage')
  banner('COŞKU!', 'Petler 2 kat güçlü')
  rt.cam.shake = 0.5
  burst(rt.pos.x, 1.5, rt.pos.z, 60, ['#ff5f3f', '#ffd23f', '#ff4fa8', '#ffffff'], 16, 0.45)
  sfx.fanfare(1)
}
function tickRage(dt: number) {
  if (rt.rageT > 0) {
    rt.rageT = Math.max(0, rt.rageT - dt)
    if (Math.random() < dt * 14 && rt.pets.length) {
      const p = rt.pets[Math.floor(Math.random() * rt.pets.length)]
      burst(p.pos.x, 0.6 * p.size, p.pos.z, 2, ['#ff7a2f', '#ffd23f'], 3, 0.3)
    }
  }
  const ui = useUI.getState()
  const f = Math.floor(rt.rage * 20) / 20
  const s = Math.ceil(rt.rageT)
  if (f !== ui.rage || s !== ui.rageT) useUI.setState({ rage: f, rageT: s })
}

// ---------------------------------------------------------------- sürpriz etkinlikler
export const EVENTS: Record<EventId, { name: string; note: string; secs: number }> = {
  rain: { name: 'Coin Yağmuru', note: 'Gökten coin yağıyor, topla!', secs: 14 },
  gold: { name: 'Altın Dalgası', note: 'Her nesne 3 kat coin veriyor!', secs: 22 },
  pinata: { name: 'Piñata', note: 'Tıkla, tıkla, patlat!', secs: 40 },
  thief: { name: 'Coin Hırsızı', note: 'Kaçıyor, koş yakala!', secs: 30 },
  balloon: { name: 'Hediye Balonları', note: 'Dokun ya da tıkla, 6 balonu patlat!', secs: 35 },
}
const ORDER: EventId[] = ['rain', 'balloon', 'thief', 'gold', 'pinata']
let turn = 0
const eggCoins = (k: number) => 100 * zoneScale(useUI.getState().zone) * k
export function startEvent(id: EventId) {
  const z = Math.min(useUI.getState().zone, useGame.getState().maxZone)
  const cz = zoneCz(z)
  rt.ev = { id, z, t: EVENTS[id].secs, acc: 0 }
  const near = (r: number): [number, number] => {
    const a = Math.random() * 6.28
    return [THREE.MathUtils.clamp(rt.pos.x + Math.cos(a) * r, -12, 27), THREE.MathUtils.clamp(rt.pos.z + Math.sin(a) * r, cz - 30, cz + 26)]
  }
  if (id === 'gold') for (const b of rt.breakables) b.gold = b.zone === z && !b.special
  if (id === 'pinata') {
    const [x, y] = near(9)
    const hp = Math.max(60, Math.round((teamPower(useGame.getState()) / 0.55) * 13))
    rt.breakables.push({ kind: 'pinata', zone: z, boss: false, x, z: y, rot: 0, hp, max: hp, alive: true, respawn: Infinity, born: rt.t, shake: 0, shown: 0, special: 'pinata' })
  }
  if (id === 'thief') {
    const [x, y] = near(13)
    Object.assign(rt.thief, { x, z: y, on: true, yaw: 0 })
  }
  if (id === 'balloon')
    rt.balloons = Array.from({ length: 6 }, (_, i) => {
      const [x, y] = near(7 + i * 2.2)
      return { x, y: 2.6 + (i % 3) * 0.5, z: y, c: i, ph: i * 1.3 }
    })
  useUI.setState({ event: { name: EVENTS[id].name, note: EVENTS[id].note, left: EVENTS[id].secs } })
  banner(EVENTS[id].name, EVENTS[id].note)
  sfx.unlock()
}
export function closeEvent() {
  const e = rt.ev
  if (!e) return
  if (e.id === 'gold') for (const b of rt.breakables) b.gold = false
  rt.breakables = rt.breakables.filter((b) => b.special !== 'pinata')
  if (rt.manual?.special === 'pinata') rt.manual = null
  rt.thief.on = false
  rt.balloons = []
  rt.ev = null
  rt.evNext = 80 + Math.random() * 45
  useUI.setState({ event: null })
}
export function winEvent() {
  const e = rt.ev
  if (!e) return
  const s = useGame.getState()
  const r = { rain: { gems: 10 }, gold: { gems: 15 }, pinata: { coins: 4, gems: 40, ticket: 1 }, thief: { coins: 6, gems: 25 }, balloon: { coins: 2, gems: 25, ticket: 1 } }[e.id]
  closeEvent()
  s.count('events')
  if (e.id === 'thief') s.count('thief')
  give(r)
  toast(`${EVENTS[e.id].name}: ${rewardText(s, r)}`, 'good')
  sfx.win()
}
const coinDrop = (x: number, y: number, z: number, coins: number) =>
  rt.loot.push({ kind: 0, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3((Math.random() - 0.5) * 3, -4, (Math.random() - 0.5) * 3), age: 0, coins, gems: 0, rot: Math.random() * 6, pull: false })
export function popBalloon(i: number) {
  const b = rt.balloons[i]
  if (!b) return
  rt.balloons.splice(i, 1)
  burst(b.x, b.y + 1, b.z, 16, ['#ff5f7e', '#ffd23f', '#4fc3ff', '#5fd068', '#ffffff'], 8, 0.3)
  for (let k = 0; k < 5; k++) coinDrop(b.x + k * 0.3, b.y + 1, b.z, eggCoins(0.12))
  sfx.pop()
  useGame.getState().count('balloons')
  if (!rt.balloons.length) winEvent()
}
/** Ekrana tıklanınca: balon var mı? */
export function pickBalloon(ray: THREE.Ray) {
  const v = new THREE.Vector3()
  const i = rt.balloons.findIndex((b) => ray.distanceSqToPoint(v.set(b.x, b.y + 0.9, b.z)) < 1.7)
  if (i < 0) return false
  popBalloon(i)
  return true
}
/** Oyuncu etkinlik oynanacak bir yerde mi? */
const playable = () => {
  const u = useUI.getState()
  return !u.hatch && !u.help && u.panel === null && !u.plaza && u.inSecret === null && !rt.race && !rt.tower
}
function tickEvents(dt: number) {
  const e = rt.ev
  if (!e) {
    if (playable() && useGame.getState().pets.length) rt.evNext -= dt
    if (rt.evNext <= 0) startEvent(ORDER[turn++ % ORDER.length])
    return
  }
  if (rt.race || rt.tower) return closeEvent()
  e.t -= dt
  if (e.id === 'rain') {
    e.acc += dt * 7
    while (e.acc > 1 && rt.loot.length < 340) {
      e.acc--
      coinDrop(rt.pos.x + (Math.random() - 0.5) * 22, 12 + Math.random() * 4, rt.pos.z + (Math.random() - 0.5) * 22, eggCoins(0.045))
    }
  } else if (e.id === 'thief') {
    const h = rt.thief
    const dx = h.x - rt.pos.x
    const dz = h.z - rt.pos.z
    const d = Math.hypot(dx, dz)
    if (d < 2.4 && rt.pos.y < 4) return winEvent()
    const cz = zoneCz(e.z)
    // duvara yaklaştıkça ortaya doğru kıvrılır
    let gx = dx / (d || 1) + Math.sin(rt.t * 1.7) * 0.7
    let gz = dz / (d || 1) + Math.cos(rt.t * 1.3) * 0.7
    if (h.x > 24) gx -= 2
    if (h.x < -9) gx += 2
    if (h.z > cz + 28) gz -= 2
    if (h.z < cz - 32) gz += 2
    const l = Math.hypot(gx, gz) || 1
    const v = d < 16 ? 11.4 : 5
    h.x = THREE.MathUtils.clamp(h.x + (gx / l) * v * dt, -13, 28)
    h.z = THREE.MathUtils.clamp(h.z + (gz / l) * v * dt, cz - 36, cz + 32)
    h.yaw = Math.atan2(gx, gz)
    h.phase += dt * v
    if (Math.random() < dt * 2.2) coinDrop(h.x, 1.6, h.z, eggCoins(0.08))
  } else if (e.id === 'balloon') {
    for (let i = rt.balloons.length - 1; i >= 0; i--) {
      const b = rt.balloons[i]
      if (Math.hypot(b.x - rt.pos.x, b.z - rt.pos.z) < 1.9 && Math.abs(b.y - rt.pos.y) < 3.4) popBalloon(i)
    }
    if (!rt.ev) return
  }
  if (e.t <= 0) {
    // toplama etkinlikleri süre bitince tamamlanır, yakalama etkinlikleri kaçar
    if (e.id === 'rain' || e.id === 'gold') return winEvent()
    toast(`${EVENTS[e.id].name} kaçtı, bir dahakine!`)
    return closeEvent()
  }
  const left = Math.ceil(e.t)
  if (useUI.getState().event?.left !== left) useUI.setState({ event: { name: EVENTS[e.id].name, note: EVENTS[e.id].note, left } })
}

// ---------------------------------------------------------------- Sonsuz Kule
export const FLOOR_SECS = 25
export const floorHp = (f: number) => Math.round(400 * Math.pow(1.45, f - 1))
export const towerStart = (best: number) => Math.max(1, Math.floor(best / 5) * 5 + 1)
export const floorReward = (f: number) => ({ gems: 4 + f, ticket: f % 5 === 0 ? 1 : 0 })
function spawnFloor() {
  const t = rt.tower!
  const hp = floorHp(t.floor)
  t.left = FLOOR_SECS
  rt.breakables = rt.breakables.filter((b) => b.special !== 'tower')
  rt.breakables.push({ kind: t.floor % 5 ? 'mini' : 'boss', zone: 0, boss: false, x: ARENA.x, z: ARENA.z - 4, rot: 0, hp, max: hp, alive: true, respawn: Infinity, born: rt.t, shake: 0, shown: 0, special: 'tower' })
}
export function enterTower() {
  if (rt.tower) return
  stopAuto()
  endRace()
  closeEvent()
  toggleFly(false)
  const p = rt.pos
  rt.tower = { floor: towerStart(useGame.getState().tower), left: FLOOR_SECS, pause: 0, from: [p.x, p.y, p.z] }
  useUI.setState({ panel: null })
  rt.pets.forEach((o) => (o.target = null))
  placePlayer([ARENA.x, 0, ARENA.z + 10])
  rt.cam.yaw = 0
  rt.yaw = Math.PI
  sfx.warp()
  spawnFloor()
  banner(`${rt.tower.floor}. Kat`, 'Süre bitmeden sandığı kır')
}
export function leaveTower(msg?: string) {
  const t = rt.tower
  if (!t) return
  rt.tower = null
  rt.breakables = rt.breakables.filter((b) => b.special !== 'tower')
  rt.manual = null
  rt.pets.forEach((o) => (o.target = null))
  useUI.setState({ tower: null })
  sfx.warp()
  placePlayer(t.from)
  if (msg) toast(msg)
}
/** Işınlanma ve dünya değişimi süren her şeyi kapatır */
export function quitModes() {
  endRace()
  closeEvent()
  if (!rt.tower) return
  rt.tower = null
  rt.breakables = rt.breakables.filter((b) => b.special !== 'tower')
  rt.manual = null
  rt.pets.forEach((o) => (o.target = null))
  useUI.setState({ tower: null })
}
export function winFloor() {
  const t = rt.tower
  if (!t) return
  const s = useGame.getState()
  if (t.floor > s.tower) {
    useGame.setState({ tower: t.floor })
    s.count('floors')
    const r = floorReward(t.floor)
    give(r)
    toast(`${t.floor}. kat: ${rewardText(s, r)}`, 'good')
    if (t.floor === 25) give({ look: 'outfit:robot' })
    if (t.floor === 30) give({ pet: 'k_kule' })
  }
  sfx.win()
  t.pause = 1.1
}
function tickTower(dt: number) {
  const t = rt.tower
  if (!t) return
  if (t.pause > 0) {
    t.pause -= dt
    if (t.pause <= 0) {
      t.floor++
      spawnFloor()
      banner(`${t.floor}. Kat`, t.floor % 5 ? '' : 'Büyük sandık!')
    }
  } else {
    t.left -= dt
    if (t.left <= 0) return leaveTower(`Süre doldu. En iyi kat: ${useGame.getState().tower}`)
  }
  const ui = useUI.getState().tower
  const left = Math.ceil(t.left)
  if (!ui || ui.left !== left || ui.floor !== t.floor) useUI.setState({ tower: { floor: t.floor, left } })
}

// ---------------------------------------------------------------- özel nesneler, yıldızlar, pet sevme
export function specialBroken(b: Breakable) {
  if (b.special === 'tower') winFloor()
  else winEvent()
}
export function checkStars() {
  const s = useGame.getState()
  for (const o of LAYOUTS[rt.world].stars) {
    if (Math.abs(o.x - rt.pos.x) > 2.4 || Math.abs(o.z - rt.pos.z) > 2.4 || Math.abs(o.y - 1 - rt.pos.y) > 2.6 || s.stars.includes(o.id)) continue
    useGame.setState({ stars: [...s.stars, o.id], gems: s.gems + 25 })
    burst(o.x, o.y, o.z, 40, ['#ffe14d', '#ffffff', '#ffb52e'], 10, 0.34)
    sfx.win()
    banner(`${s.stars.length + 1}/36`, 'GİZLİ YILDIZ')
    toast('Gizli Yıldız! +25 Gem', 'good')
    return
  }
}
const v = new THREE.Vector3()
/** Boştaki bir pete tıklayınca sevilir */
export function pickPet(ray: THREE.Ray) {
  const p = rt.pets.find((o) => o.u !== rt.riding && ray.distanceSqToPoint(v.set(o.pos.x, o.pos.y + 0.7 * o.size, o.pos.z)) < (0.85 * o.size) ** 2)
  if (!p) return false
  p.squash = 1
  for (let i = 0; i < 5; i++) rt.hearts.push({ x: p.pos.x + (Math.random() - 0.5) * p.size, y: p.pos.y + p.size * 1.5, z: p.pos.z, age: -i * 0.09 })
  useGame.getState().count('pats')
  sfx.gem()
  return true
}
export function updateFun(dt: number) {
  tickRage(dt)
  tickEvents(dt)
  tickTower(dt)
}
