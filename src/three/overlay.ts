import * as THREE from 'three'
import { fmt } from '../data/meta'
import { BOSS_NAMES, KINDS } from '../game/combat'
import { rt } from '../game/runtime'

/** Hasar sayıları, can barları ve konfeti: tek 2D tuvalde, DOM düğümü yaratmadan */
const v = new THREE.Vector3()
const INK = '#3b2a4a'
interface Conf { x: number; y: number; vx: number; vy: number; r: number; vr: number; c: string; s: number }
let conf: Conf[] = []
export function celebrate(level: number, W: number, H: number) {
  const cols = ['#ff5f7e', '#ffd23f', '#5fd068', '#4fc3ff', '#b45cff', '#ff7be0', '#ffffff']
  const n = level > 0 ? 150 + level * 60 : 26
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    const q = (0.3 + Math.random()) * (level > 0 ? 900 : 420)
    conf.push({ x: W / 2, y: H * 0.45, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 300, r: a, vr: (Math.random() - 0.5) * 14, c: cols[i % 7], s: 7 + Math.random() * 9 })
  }
}

export function drawOverlay(c: CanvasRenderingContext2D, cam: THREE.Camera, W: number, H: number, dt: number) {
  c.clearRect(0, 0, W, H)
  const proj = (x: number, y: number, z: number) => {
    v.set(x, y, z)
    const d = v.distanceTo(cam.position)
    v.project(cam)
    return v.z > 1 ? null : { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, d }
  }
  const text = (s: string, x: number, y: number, size: number, col: string) => {
    c.font = `800 ${size}px "Baloo 2", sans-serif`
    c.lineWidth = Math.max(3, size * 0.24)
    c.strokeStyle = INK
    c.strokeText(s, x, y)
    c.fillStyle = col
    c.fillText(s, x, y)
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'

  const me = proj(rt.pos.x, rt.pos.y + 2 + rt.rideY, rt.pos.z)
  // can barları
  for (const b of rt.breakables) {
    if (!b.alive) continue
    const near = Math.hypot(b.x - rt.pos.x, b.z - rt.pos.z)
    if (near > 45 || !(b.boss || b.hp < b.max || near < 7)) continue
    const k = KINDS[b.kind]
    const p = proj(b.x, k.h * (b.boss && b.zone === 11 ? 1.6 : 1.15) + 0.8, b.z)
    if (!p || p.x < -80 || p.x > W + 80) continue
    // oyuncunun yüzüne denk gelen bar silikleşir
    c.globalAlpha = me && Math.abs(p.x - me.x) < 70 && Math.abs(p.y - me.y) < 46 ? 0.25 : 1
    const s = THREE.MathUtils.clamp(22 / p.d, 0.45, 1.15) * (b.boss || b.special ? 1.7 : 1)
    const w = 92 * s
    const h = 17 * s
    c.fillStyle = INK
    c.beginPath()
    c.roundRect(p.x - w / 2 - 3, p.y - h / 2 - 3, w + 6, h + 6, h * 0.6)
    c.fill()
    c.fillStyle = '#6a5478'
    c.beginPath()
    c.roundRect(p.x - w / 2, p.y - h / 2, w, h, h * 0.45)
    c.fill()
    const f = Math.max(0, b.hp / b.max)
    c.fillStyle = f > 0.5 ? '#5fe07a' : f > 0.22 ? '#ffc533' : '#ff5f6d'
    if (f > 0.02) {
      c.beginPath()
      c.roundRect(p.x - w / 2, p.y - h / 2, Math.max(h * 0.6, w * f), h, h * 0.45)
      c.fill()
    }
    if (s > 0.6) text(fmt(Math.max(1, b.hp)), p.x, p.y + 1, 14 * s, '#ffffff')
    if (b.boss || b.special) text(b.special === 'tower' ? `${rt.tower?.floor ?? ''}. Kat` : b.special ? 'Piñata' : BOSS_NAMES[b.zone], p.x, p.y - 24 * s, 17 * s, '#ffe14d')
  }
  c.globalAlpha = 1
  // uçan hasar sayıları
  for (let i = rt.nums.length - 1; i >= 0; i--) {
    const n = rt.nums[i]
    n.age += dt
    if (n.age > 0.85) {
      rt.nums.splice(i, 1)
      continue
    }
    const p = proj(n.x, n.y, n.z)
    if (!p) continue
    const t = n.age / 0.85
    const size = THREE.MathUtils.clamp((520 / p.d) * n.size, 13, 46) * (t < 0.15 ? 0.6 + t * 4 : 1.2 - t * 0.35)
    c.globalAlpha = t > 0.6 ? (1 - t) / 0.4 : 1
    text(n.text, p.x + n.dx * t, p.y - 70 * Math.sin(t * 1.5), size, n.color)
    c.globalAlpha = 1
  }
  // sevilen petin kalpleri
  for (let i = rt.hearts.length - 1; i >= 0; i--) {
    const o = rt.hearts[i]
    o.age += dt
    if (o.age > 1) {
      rt.hearts.splice(i, 1)
      continue
    }
    const p = o.age > 0 ? proj(o.x, o.y + o.age * 1.6, o.z) : null
    if (!p) continue
    c.globalAlpha = Math.min(1, (1 - o.age) * 2)
    text('♥', p.x, p.y, THREE.MathUtils.clamp(420 / p.d, 16, 40), '#ff5f8a')
    c.globalAlpha = 1
  }
  if (conf.length) {
    for (const f of conf) {
      f.vy += 620 * dt
      f.vx *= 1 - dt * 0.9
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.r += f.vr * dt
      c.save()
      c.translate(f.x, f.y)
      c.rotate(f.r)
      c.fillStyle = f.c
      c.fillRect(-f.s / 2, -f.s / 3, f.s, f.s * 0.66 * Math.abs(Math.cos(f.r * 2)) + 1)
      c.restore()
    }
    conf = conf.filter((f) => f.y < H + 40)
  }
}
