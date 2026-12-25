import { useMemo } from 'react'
import * as THREE from 'three'
import { OUTFITS, type DollLook } from '../data/looks'
import { ball, box, cone, cyl, facePatch, GB, pillow, star, torus, type Built } from './geo'
import { faceTex } from './textures'

const PI = Math.PI
export interface DollGeo { head: Built; torso: Built; arm: Built; leg: Built; face: THREE.BufferGeometry; back: Built | null }
const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString()

function hat(h: GB, l: DollLook) {
  const top = 0.92
  switch (l.hat) {
    case 'fiyonk':
      h.add(pillow(0.2, 0.13, 0.07, 2, 4), '#4fd0c0', [0.3, 0.95, 0.12], [0, 0, 0.5])
      h.add(pillow(0.2, 0.13, 0.07, 2, 4), '#4fd0c0', [0.02, 0.98, 0.12], [0, 0, -0.3])
      break
    case 'kasket':
      h.add(ball(0.52, 5), '#ff5f6d', [0, 0.68, -0.02], [0, 0, 0], [1, 0.72, 0.98])
      h.add(pillow(0.36, 0.05, 0.28, 3, 4), '#ffffff', [0, 0.7, 0.58])
      h.add(ball(0.07, 3), '#ffffff', [0, 1.06, 0])
      break
    case 'kedi':
      for (const x of [-0.28, 0.28]) {
        h.add(cone(0.17, 0.36, 4), '#3b2a4a', [x, 1.08, 0], [0, 0, -x * 0.7])
        h.add(cone(0.1, 0.24, 4), '#ff9dc4', [x, 1.06, 0.07], [0, 0, -x * 0.7])
      }
      break
    case 'bere':
      h.add(ball(0.53, 5), '#4fa8ff', [0, 0.7, -0.02], [0, 0, 0], [1, 0.85, 1])
      h.add(torus(0.47, 0.11, 6, 18), '#ffffff', [0, 0.72, 0], [PI / 2, 0, 0])
      h.add(ball(0.17, 4), '#ffffff', [0, 1.2, 0])
      break
    case 'korsan':
      h.add(box(1.25, 0.34, 0.5), '#2b2030', [0, top, 0.05])
      h.add(box(0.8, 0.3, 0.44), '#2b2030', [0, top + 0.28, 0.05])
      h.add(box(1.3, 0.08, 0.54), '#ffd23f', [0, top - 0.12, 0.05])
      h.add(ball(0.12, 4), '#ffffff', [0, top + 0.16, 0.32])
      break
    case 'maden':
      h.add(ball(0.54, 5), '#ffb52e', [0, 0.7, 0], [0, 0, 0], [1, 0.75, 1])
      h.add(cyl(0.62, 0.62, 0.07, 14), '#ffb52e', [0, 0.72, 0.05])
      h.add(cyl(0.14, 0.14, 0.14, 10), '#fffbe0', [0, 0.95, 0.46], [PI / 2, 0, 0], 1, true)
      break
    case 'hasir':
      h.add(cyl(0.85, 0.85, 0.07, 16), '#f0cf7a', [0, 0.8, 0])
      h.add(cyl(0.4, 0.48, 0.36, 12), '#f0cf7a', [0, 1, 0])
      h.add(cyl(0.49, 0.49, 0.1, 12), '#ff6f61', [0, 0.88, 0])
      break
    case 'cicek':
      for (let i = 0; i < 9; i++) h.add(ball(0.12, 3), ['#ff8fc7', '#ffffff', '#ffe14d'][i % 3], [Math.sin(i * 0.7) * 0.46, 0.86, Math.cos(i * 0.7) * 0.44])
      break
    case 'kulaklik':
      h.add(torus(0.52, 0.06, 5, 16, PI), '#23264a', [0, 0.52, 0])
      for (const x of [-0.52, 0.52]) h.add(cyl(0.2, 0.2, 0.16, 12), '#36ffe0', [x, 0.46, 0], [0, 0, PI / 2], 1, true)
      break
    case 'boynuz':
      for (const x of [-0.3, 0.3]) h.add(cone(0.11, 0.46, 8), '#ffd23f', [x, 1.08, 0.1], [0.2, 0, -x * 1.4], 1, true)
      break
    case 'kask':
      h.add(torus(0.58, 0.09, 6, 20), '#ffffff', [0, 0.45, 0.06], [0.1, 0, 0])
      h.add(ball(0.62, 5), '#dfe8f5', [0, 0.52, -0.17], [0, 0, 0], [1, 1, 0.8])
      h.add(cyl(0.03, 0.03, 0.4, 5), '#c9d4ea', [0.4, 1.1, -0.1])
      h.add(ball(0.08, 3), '#ff4b5f', [0.4, 1.32, -0.1], [0, 0, 0], 1, true)
      break
    case 'silindir':
      h.add(cyl(0.66, 0.66, 0.07, 16), '#2b2030', [0, 0.9, 0])
      h.add(cyl(0.44, 0.4, 0.68, 14), '#2b2030', [0, 1.24, 0])
      h.add(cyl(0.42, 0.42, 0.12, 14), '#ff4f7e', [0, 1, 0])
      break
    case 'cadi':
      h.add(cyl(0.82, 0.82, 0.06, 16), '#5b2fa8', [0, 0.86, 0])
      h.add(cone(0.46, 1, 12), '#5b2fa8', [0, 1.36, -0.05], [-0.14, 0, 0])
      h.add(cyl(0.45, 0.47, 0.13, 12), '#ffd23f', [0, 0.95, 0])
      break
    case 'tac':
      h.add(cyl(0.42, 0.4, 0.2, 12), '#ffcf2e', [0, 1, 0])
      for (let i = 0; i < 6; i++) {
        h.add(cone(0.1, 0.26, 4), '#ffcf2e', [Math.sin(i * 1.047) * 0.36, 1.2, Math.cos(i * 1.047) * 0.36])
        h.add(ball(0.055, 3), i % 2 ? '#ff4fa8' : '#5fe3ff', [Math.sin(i * 1.047) * 0.42, 1, Math.cos(i * 1.047) * 0.42], [0, 0, 0], 1, true)
      }
  }
}
function backItem(l: DollLook): Built | null {
  if (l.back === 'yok') return null
  const b = new GB()
  const wing = (c: string, c2: string, glow = false) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) b.add(pillow(0.42 - i * 0.05, 0.13, 0.05, 2.4, 4), i % 2 ? c2 : c, [s * (0.45 + i * 0.09), 1.12 - i * 0.2, -0.4], [0, s * 0.35, s * (0.75 - i * 0.32)], 1, glow)
  }
  if (l.back === 'canta') {
    b.add(pillow(0.36, 0.4, 0.2, 5, 5), '#ff8a2f', [0, 0.62, -0.46])
    b.add(pillow(0.25, 0.17, 0.08, 5, 4), '#ffd23f', [0, 0.5, -0.66])
  } else if (l.back === 'kanat') wing('#ffffff', '#dff1ff')
  else if (l.back === 'peri') wing('#ff9de6', '#9df2ff', true)
  else if (l.back === 'ejder') {
    for (const s of [-1, 1]) {
      b.add(cone(0.7, 1.5, 3), '#8a1f3f', [s * 0.85, 1.05, -0.42], [0, 0, s * 1.1], [1, 1, 0.1])
      b.add(cyl(0.05, 0.08, 1.5, 6), '#ffb52e', [s * 0.75, 1.3, -0.4], [0, 0, s * -1.05])
    }
  } else if (l.back === 'pelerin') b.add(box(1, 1.35, 0.07), '#c5203f', [0, 0.36, -0.42], [0.2, 0, 0])
  else {
    for (const x of [-0.22, 0.22]) {
      b.add(cyl(0.19, 0.19, 0.7, 10), '#c9d4e4', [x, 0.62, -0.47])
      b.add(cone(0.19, 0.25, 10), '#ff4b5f', [x, 1.09, -0.47])
      b.add(cone(0.14, 0.36, 8), '#ffb52e', [x, 0.1, -0.47], [PI, 0, 0], 1, true)
    }
  }
  return b.build()
}

const cache = new Map<string, DollGeo>()
export function dollGeo(l: DollLook): DollGeo {
  const key = JSON.stringify(l)
  const old = cache.get(key)
  if (old) return old
  const o = OUTFITS[l.outfit]
  const h = new GB()
  h.add(pillow(0.46, 0.44, 0.42, 3.4, 6), l.skin, [0, 0.44, 0])
  const light = '#' + new THREE.Color(l.hair).lerp(new THREE.Color('#ffffff'), 0.2).getHexString()
  const st = l.style ?? 'kivircik'
  const covered = ['kasket', 'bere', 'maden', 'kask'].includes(l.hat)
  if (st === 'kivircik')
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4
      const y = 1 - (i / 26) * 1.15
      const q = Math.sqrt(Math.max(0, 1 - y * y))
      if ((Math.sin(a) * q > 0.3 && y < 0.62) || (covered && y > 0.5)) continue
      h.add(ball(0.17, 3), i % 3 ? l.hair : light, [Math.cos(a) * q * 0.46, 0.5 + y * 0.42, Math.sin(a) * q * 0.42 - 0.03])
    }
  else if (st !== 'kel') {
    if (!covered) h.add(ball(0.51, 5), l.hair, [0, 0.62, -0.06], [0, 0, 0], [1, 0.72, 0.98])
    h.add(pillow(0.5, st === 'duz' ? 0.5 : 0.3, 0.2, 4, 5), l.hair, [0, st === 'duz' ? 0.3 : 0.5, -0.32])
    if (st === 'topuz') h.add(ball(0.24, 4), light, [0, 1.08, -0.16])
    if (st === 'daginik') for (let i = 0; i < 7; i++) h.add(cone(0.13, 0.42, 5), i % 2 ? l.hair : light, [Math.sin(i * 0.9) * 0.4, covered ? 0.5 : 0.92, Math.cos(i * 0.9) * -0.28 - 0.08], [-0.5, 0, -Math.sin(i * 0.9) * 0.9])
  }
  if (l.beard) h.add(pillow(0.34, 0.24, 0.12, 3, 5), l.hair, [0, 0.13, 0.36])
  if (l.glasses) for (const x of [-0.19, 0.19]) h.add(torus(0.13, 0.028, 5, 14), '#3b2a4a', [x, 0.47, 0.45])
  hat(h, l)
  const t = new GB()
  t.add(pillow(0.48, 0.52, 0.3, 4.5, 6), o.top, [0, 0.5, 0])
  t.add(pillow(0.5, 0.33, 0.32, 5, 5), o.pants, [0, 0.26, 0])
  if (l.outfit === 'klasik' || l.outfit === 'orman') {
    t.add(pillow(0.27, 0.24, 0.05, 6, 4), o.pants, [0, 0.62, 0.29])
    for (const x of [-0.2, 0.2]) {
      t.add(box(0.09, 0.4, 0.05), o.pants, [x, 0.86, 0.23], [-0.35, 0, 0])
      t.add(ball(0.06, 3), '#ffffff', [x, 0.76, 0.33])
    }
    t.add(pillow(0.13, 0.11, 0.03, 6, 3), '#ff7fa8', [0, 0.6, 0.35], [0, 0, 0.12])
  } else {
    const glow = ['neon', 'gece', 'lav', 'robot'].includes(l.outfit)
    t.add(box(0.98, 0.09, 0.64), o.shoe, [0, 0.5, 0], [0, 0, 0], 1, glow)
    t.add(star(0.15), l.outfit === 'deniz' ? '#ff5f6d' : o.shoe, [0, 0.76, 0.32], [0, 0, 0], 1, glow)
  }
  const a = new GB()
  a.add(pillow(0.16, 0.2, 0.16, 4, 4), o.top, [0, -0.14, 0])
  a.add(pillow(0.14, 0.32, 0.14, 4, 4), l.skin, [0, -0.42, 0])
  a.add(torus(0.15, 0.03, 4, 10), '#ffffff', [0, -0.33, 0], [PI / 2, 0, 0])
  const g = new GB()
  g.add(pillow(0.19, 0.34, 0.19, 4, 4), o.pants, [0, -0.3, 0])
  g.add(pillow(0.2, 0.15, 0.27, 3, 4), o.shoe, [0, -0.66, 0.06])
  g.add(box(0.36, 0.06, 0.46), shade('#ffffff', 0.98), [0, -0.79, 0.06])
  const v: DollGeo = { head: h.build(), torso: t.build(), arm: a.build(), leg: g.build(), face: facePatch(0.46, 0.44, 0.42), back: backItem(l) }
  cache.set(key, v)
  return v
}
let faceMat: THREE.MeshBasicMaterial | null = null
export const dollFace = () => (faceMat ??= new THREE.MeshBasicMaterial({ map: faceTex('happy', '#5a2a1a', '#ff9d8a', false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
/** Duran bebek: kasabalılar ve ayna için tek geometride */
export function useDoll(l: DollLook) {
  return useMemo(() => dollGeo(l), [l])
}
