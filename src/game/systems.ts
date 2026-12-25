import * as THREE from 'three'
import { sfx } from '../audio/sfx'
import { SECRETS, ZONES } from '../data/worlds'
import { adm, useGame } from '../store/game'
import { toast, useUI } from '../store/ui'
import { banner, stopAuto, toggleRide, warp } from './actions'
import { checkStars, pickBalloon, pickPet, updateFun } from './events'
import { checkMain } from './progress'
import { updateRace } from './race'
import { KINDS, commandPets, updateBreakables, updateLoot, updatePets } from './combat'
import { LAYOUTS, PANEL_POS, type Box, type Interact, type Layout, PLAZA, ZL } from './layout'
import { burst, rt } from './runtime'

const R = 0.65
export const inRoom = (L: Layout, x: number, z: number, m = 0) => {
  const s = L.secretRoom
  return Math.abs(x - s.x) < s.hx + m && Math.abs(z - s.z) < s.hz + m
}
function floorAt(L: Layout, x: number, z: number, y: number): number | null {
  let best: number | null = null
  for (const f of L.floors)
    if (Math.abs(x - f.x) <= f.hx + 0.3 && Math.abs(z - f.z) <= f.hz + 0.3 && f.y <= y + 0.7 && (best === null || f.y > best)) best = f.y
  return best
}
const solid = (b: Box, maxZone: number) => b.gate === undefined || b.gate > maxZone
const inside = (L: Layout, maxZone: number) =>
  L.boxes.some((b) => solid(b, maxZone) && rt.pos.y + 2 >= b.y0 && rt.pos.y <= b.y1 && !(b.step && rt.pos.y + 0.75 > b.y1) && rt.pos.x + R > b.x0 + 0.001 && rt.pos.x - R < b.x1 - 0.001 && rt.pos.z + R > b.z0 + 0.001 && rt.pos.z - R < b.z1 - 0.001)
function collide(L: Layout, maxZone: number, axis: 'x' | 'z', d: number) {
  const p = rt.pos
  p[axis] += d
  for (const b of L.boxes) {
    if (!solid(b, maxZone) || p.y + 2 < b.y0 || p.y > b.y1 || (b.step && p.y + 0.75 > b.y1)) continue
    if (p.x + R <= b.x0 || p.x - R >= b.x1 || p.z + R <= b.z0 || p.z - R >= b.z1) continue
    const push = axis === 'x' ? (d > 0 ? p.x + R - b.x0 : b.x1 + R - p.x) : d > 0 ? p.z + R - b.z0 : b.z1 + R - p.z
    if (push > Math.abs(d) + 0.05) {
      // zaten iç içeyse duvar boyunca fırlatma, en yakın kenardan çıkar
      const out = [p.x + R - b.x0, b.x1 + R - p.x, p.z + R - b.z0, b.z1 + R - p.z]
      const k = out.indexOf(Math.min(...out))
      if (k < 2) p.x += k ? out[1] : -out[0]
      else p.z += k > 2 ? out[3] : -out[2]
    } else if (axis === 'x') p.x = d > 0 ? b.x0 - R : b.x1 + R
    else p.z = d > 0 ? b.z0 - R : b.z1 + R
  }
}
export const RIDE_H = 7.2
/** Admin uçuşu: Boşluk yükseltir, Shift alçaltır; harita sınırından öteye gidilmez */
function fly(dt: number, L: Layout, free: boolean, k: number) {
  const p = rt.pos
  const up = free ? (rt.keys.has('Space') ? 1 : 0) - (rt.keys.has('ShiftLeft') || rt.keys.has('ShiftRight') ? 1 : 0) + rt.lift : 0
  rt.velY += (THREE.MathUtils.clamp(up, -1, 1) * 17 * Math.min(3, k) - rt.velY) * Math.min(1, dt * 7)
  p.y += rt.velY * dt
  const f = floorAt(L, p.x, p.z, p.y)
  const low = f ?? -6
  if (p.y < low) {
    p.y = low
    rt.velY = 0
  }
  p.y = Math.min(p.y, 62)
  p.x = THREE.MathUtils.clamp(p.x, -150, 322)
  p.z = THREE.MathUtils.clamp(p.z, -4 * ZL, PLAZA.z1 + 60)
  rt.groundY = f ?? 0
  rt.grounded = false
  rt.jump = false
}

/** Asansör ve balonlar: aşağıda ve yukarıda bekler */
export function updateMovers() {
  for (const m of LAYOUTS[rt.world].movers) {
    const p = (rt.t % m.period) / m.period
    const k = p < 0.18 ? 0 : p < 0.5 ? (p - 0.18) / 0.32 : p < 0.68 ? 1 : 1 - (p - 0.68) / 0.32
    m.floor.y = m.y0 + (m.y1 - m.y0) * THREE.MathUtils.smoothstep(k, 0, 1)
  }
}
function bounce(L: Layout) {
  const p = rt.pos
  const pad = L.pads.find((o) => Math.abs(o.y - p.y) < 0.4 && Math.hypot(o.x - p.x, o.z - p.z) < o.r)
  if (!pad) return
  rt.velY = pad.v
  rt.grounded = false
  useGame.getState().count('bounce')
  sfx.boing(pad.v / 26)
  burst(p.x, p.y + 0.2, p.z, 8, [pad.c, '#ffffff'], 6, 0.24)
}

export function updatePlayer(dt: number) {
  const ui = useUI.getState()
  const g = useGame.getState()
  const L = LAYOUTS[rt.world]
  const k = rt.keys
  let mx = rt.joy.x
  let mz = rt.joy.y
  if (k.has('KeyW') || k.has('ArrowUp')) mz += 1
  if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1
  if (k.has('KeyD') || k.has('ArrowRight')) mx += 1
  if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1
  const len = Math.hypot(mx, mz)
  const free = !ui.hatch && ui.panel === null && !(rt.race && rt.race.wait > 0)
  const a = adm(g)
  const base = 13 * (1 + g.upgrades.speed * 0.06) * a.speed
  const target = free && len > 0.08 ? base * (rt.fly ? 2.2 : rt.board ? 2.5 : rt.riding ? 1.9 : 1) * Math.min(1, len) : 0
  rt.speed += (target - rt.speed) * Math.min(1, dt * (rt.board ? 6 : 14))
  if (rt.speed < 0.05) rt.speed = 0
  let turn = 0
  if (target > 0) {
    const cy = rt.cam.yaw
    const dx = (-Math.sin(cy) * mz + Math.cos(cy) * mx) / len
    const dz = (-Math.cos(cy) * mz - Math.sin(cy) * mx) / len
    let dy = Math.atan2(dx, dz) - rt.yaw
    dy = Math.atan2(Math.sin(dy), Math.cos(dy))
    const step = dy * Math.min(1, dt * (rt.board ? 7 : 13))
    rt.yaw += step
    turn = step / Math.max(dt, 0.001)
  }
  rt.turn += (THREE.MathUtils.clamp(turn, -5, 5) - rt.turn) * Math.min(1, dt * 8)
  const dist = rt.speed * dt
  const steps = Math.max(1, Math.ceil(dist / 0.7))
  const ghost = rt.fly && a.walls
  if (ghost && dist > 0) {
    rt.pos.x += Math.sin(rt.yaw) * dist
    rt.pos.z += Math.cos(rt.yaw) * dist
  }
  for (let i = 0; i < steps && dist > 0 && !ghost; i++) {
    const ox = rt.pos.x
    const oz = rt.pos.z
    collide(L, g.maxZone, 'x', (Math.sin(rt.yaw) * dist) / steps)
    collide(L, g.maxZone, 'z', (Math.cos(rt.yaw) * dist) / steps)
    if (rt.pos.y < 3)
      for (const c of L.circles) {
        const dx = rt.pos.x - c.x
        const dz = rt.pos.z - c.z
        const d = Math.hypot(dx, dz)
        const q = c.r + R * 0.7
        if (d < q && d > 0.001) {
          rt.pos.x = c.x + (dx / d) * q
          rt.pos.z = c.z + (dz / d) * q
          // dar aralıkta duvarın içine itilirse olduğu yerde kalır
          if (inside(L, g.maxZone)) rt.pos.set(ox, rt.pos.y, oz)
        }
      }
  }
  if (rt.fly) {
    fly(dt, L, free, a.speed)
    rt.rideY += -rt.rideY * Math.min(1, dt * 9)
    return
  }
  // zıplama ve yerçekimi
  if (rt.jump && rt.grounded && free) {
    rt.velY = 15.5
    rt.grounded = false
    sfx.jump()
  }
  rt.jump = false
  rt.velY -= 40 * dt
  const prevY = rt.pos.y
  rt.pos.y += rt.velY * dt
  const f = floorAt(L, rt.pos.x, rt.pos.z, Math.max(prevY, rt.pos.y))
  if (f !== null && rt.pos.y <= f && rt.velY <= 0) {
    rt.pos.y = f
    rt.velY = 0
    rt.grounded = true
    rt.groundY = f
    bounce(L)
    if (f < 2 && Math.abs(rt.pos.x) < 36) rt.lastSafe = [rt.pos.x, f, rt.pos.z]
  } else if (f !== null && rt.grounded && rt.velY <= 0 && rt.pos.y - f < 0.75) {
    // basamaktan ya da inen asansörden havalanmadan in
    rt.pos.y = f
    rt.velY = 0
    rt.groundY = f
  } else rt.grounded = false
  if (rt.pos.y < -22) {
    const [x, y, z] = rt.lastSafe
    rt.pos.set(x, y, z)
    rt.velY = 0
    rt.speed = 0
    toast('Düştün! Güvenli yere döndün.', 'info')
  }
  if (rt.riding && !rt.pets.some((p) => p.u === rt.riding)) toggleRide()
  const want = rt.riding ? RIDE_H : 0
  rt.rideY += (want - rt.rideY) * Math.min(1, dt * 9)
}

let lastCheck = 0
export function updateTriggers(dt: number) {
  const L = LAYOUTS[rt.world]
  const ui = useUI.getState()
  // Gizli #3: yeşil panelde 3 saniye bekle
  if (rt.world === 2) {
    const onPad = rt.grounded && Math.hypot(rt.pos.x - PANEL_POS.x, rt.pos.z - PANEL_POS.z) < PANEL_POS.r
    rt.panelT = onPad ? rt.panelT + dt : 0
    const pr = Math.min(1, Math.floor((rt.panelT / 3) * 20) / 20)
    if (pr !== ui.secretProgress) {
      if (pr > ui.secretProgress) sfx.shake(Math.round(pr * 12))
      useUI.setState({ secretProgress: pr })
    }
    if (rt.panelT >= 3) {
      rt.portalOpen = true
      warp([170, 0, 7])
      rt.cam.yaw = 0
    }
  } else if (ui.secretProgress) useUI.setState({ secretProgress: 0 })

  lastCheck += dt
  if (lastCheck < 0.08) return
  lastCheck = 0
  checkStars()
  checkMain()
  const g = useGame.getState()
  let near: Interact | null = null
  let nd = Infinity
  for (const it of L.interacts) {
    if (Math.abs(it.y - rt.pos.y) > 5) continue
    if (it.type === 'gate' && it.zone! <= g.maxZone) continue
    const d = Math.hypot(it.x - rt.pos.x, it.z - rt.pos.z)
    if (it.type === 'warp' && d < 1.5 && !ui.panel) return warp(it.to!)
    if (d < it.r && d / it.r < nd) {
      near = it
      nd = d / it.r
    }
  }
  if (near !== ui.nearby) {
    useUI.setState({ nearby: near })
    if (ui.autoHatch && near?.egg !== ui.autoHatch.eggId) stopAuto()
  }
  const inS = inRoom(L, rt.pos.x, rt.pos.z, 0) && Math.abs(rt.pos.y - L.secretRoom.y) < 4 ? rt.world : null
  if (inS !== ui.inSecret) {
    useUI.setState({ inSecret: inS })
    if (inS !== null) {
      const s = SECRETS[inS]
      banner(s.name, 'GİZLİ ODA')
      if (!g.secrets.includes(s.id)) {
        useGame.setState({ secrets: [...g.secrets, s.id], gems: g.gems + 500 })
        sfx.fanfare(1)
        toast('Gizli oda bulundu! +500 Gem', 'good')
      }
    }
  }
  const plaza = inS === null && rt.pos.z > PLAZA.z0 && Math.abs(rt.pos.x) < 45
  if (plaza !== ui.plaza) {
    useUI.setState({ plaza })
    if (plaza) banner('Yumurta Meydanı', 'Tüm yumurtalar burada')
  }
  if (inS === null && Math.abs(rt.pos.x) < 60) {
    const zs = ZONES.filter((z) => z.world === rt.world)
    const li = THREE.MathUtils.clamp(Math.round(-rt.pos.z / ZL), 0, zs.length - 1)
    const z = zs[li].id
    if (z !== ui.zone) {
      useUI.setState({ zone: z })
      useGame.setState({ lastZone: Math.min(z, g.maxZone) })
      if (!ui.banner || ui.banner.title !== zs[li].name) banner(zs[li].name, `Bölge ${z + 1}`)
    }
  }
}

const tgt = new THREE.Vector3()
const dir = new THREE.Vector3()
export function updateCamera(cam: THREE.Camera, dt: number) {
  const c = rt.cam
  const L = LAYOUTS[rt.world]
  const g = useGame.getState()
  tgt.set(rt.pos.x, rt.pos.y + 2.2 + rt.rideY, rt.pos.z)
  dir.set(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch))
  let want = c.dist + (rt.riding ? 8 : 0)
  // kamera duvarın arkasına düşmesin
  for (const b of L.boxes) {
    if (!b.cam || !solid(b, g.maxZone)) continue
    const top = L.secretRoom && inRoom(L, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 3) ? 7 : 9
    let t0 = 0
    let t1 = want
    let ok = true
    for (const [o, d, lo, hi] of [[tgt.x, dir.x, b.x0, b.x1], [tgt.y, dir.y, b.y0, top], [tgt.z, dir.z, b.z0, b.z1]]) {
      if (Math.abs(d) < 1e-5) {
        if (o < lo || o > hi) ok = false
        continue
      }
      const a = (lo - o) / d
      const e = (hi - o) / d
      t0 = Math.max(t0, Math.min(a, e))
      t1 = Math.min(t1, Math.max(a, e))
    }
    if (ok && t0 < t1) want = Math.max(2.5, Math.min(want, t0 - 0.6))
  }
  c.cur += (want - c.cur) * Math.min(1, dt * (want < c.cur ? 22 : 6))
  cam.position.copy(tgt).addScaledVector(dir, c.cur)
  cam.position.y = Math.max(cam.position.y, rt.pos.y + 0.5)
  cam.lookAt(tgt)
  if (c.shake > 0.001) {
    cam.position.x += (Math.random() - 0.5) * c.shake
    cam.position.y += (Math.random() - 0.5) * c.shake
    c.shake *= Math.pow(0.02, dt)
  }
}

const v = new THREE.Vector3()
/** Tıklama: önce balon, sonra kırılabilir nesne, en son pet sevme */
export function pick(ray: THREE.Ray) {
  if (!pickBalloon(ray) && !pickBreakable(ray)) pickPet(ray)
}
/** Ekran noktasına en yakın kırılabilir nesne (ışın-küre kesişimi) */
export function pickBreakable(ray: THREE.Ray) {
  let best = null
  let bd = Infinity
  for (const b of rt.breakables) {
    if (!b.alive) continue
    const k = KINDS[b.kind]
    v.set(b.x, k.h * 0.5, b.z)
    const r = Math.max(k.r, k.h * 0.55) + 0.35
    if (ray.distanceSqToPoint(v) > r * r) continue
    const d = ray.origin.distanceToSquared(v)
    if (d < bd) {
      bd = d
      best = b
    }
  }
  if (best) commandPets(best)
  return best
}

export function tick(cam: THREE.Camera, raw: number) {
  const dt = Math.min(raw, 0.05)
  rt.t += dt
  updateMovers()
  updatePlayer(dt)
  updateRace(dt)
  updateFun(dt)
  updateTriggers(dt)
  updateBreakables(dt)
  updatePets(dt)
  updateLoot(dt)
  updateCamera(cam, dt)
}
