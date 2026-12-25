import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { PET_BY_ID } from '../data/pets'
import type { Look, PetDef, Tier, Variant } from '../data/types'
import { ball, box, type Built, cone, cyl, facePatch, GB, onPillow, pillow, star, torus, type V3 } from './geo'
import { faceTex, feltTex, glowTex, swirlTex } from './textures'

const PI = Math.PI
// ---------------------------------------------------------------- paylaşımlı malzemeler
export const rainbowTime = { value: 0 }
const lazy = <T,>(f: () => T) => {
  let v: T | undefined
  return () => (v ??= f())
}
export const feltMat = lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, map: feltTex(), roughness: 0.95, envMapIntensity: 0.35 }))
/** dünya blokları: dokusuz, hafif parlak plastik */
export const blockMat = lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))
export const glowMat = lazy(() => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))
const goldMat = lazy(() => new THREE.MeshStandardMaterial({ color: '#ffc021', metalness: 0.92, roughness: 0.24, envMapIntensity: 1.1, emissive: '#7a3d00', emissiveIntensity: 0.35 }))
const rainbowMat = lazy(() => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.15, emissive: '#ffffff', emissiveIntensity: 0.22 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = rainbowTime
    s.vertexShader = 'varying vec3 vRb;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRb = position;')
    s.fragmentShader =
      'uniform float uT; varying vec3 vRb;\nvec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', 'vec3 rb = mix(vec3(1.), hue(fract(vRb.y*.45+vRb.x*.18+uT*.22)), .82); diffuseColor.rgb = rb*rb;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= rb*rb;')
  }
  return m
})
export const bodyMat = (v: Variant) => (v === 'golden' ? goldMat() : v === 'rainbow' ? rainbowMat() : feltMat())
/** Altın, sahne ışığından bağımsız olarak kendi yansıma haritasını kullanır (harita renderer'a özeldir) */
export function setMetalEnv(t: THREE.Texture | null) {
  const m = goldMat()
  const old = m.envMap
  if (!old !== !t) m.needsUpdate = true
  m.envMap = t
  return old
}
export function makeEnv(gl: THREE.WebGLRenderer) {
  const p = new THREE.PMREMGenerator(gl)
  const t = p.fromScene(new RoomEnvironment(), 0.04).texture
  p.dispose()
  return t
}

// ---------------------------------------------------------------- gövde üretimi
const HX = 0.54
const HY = 0.47
const HZ = 0.47
const HC: V3 = [0, 0.92, 0]
const head = (d: V3): V3 => {
  const p = onPillow(d, HX, HY, HZ)
  return [p[0], p[1] + HC[1], p[2]]
}
interface PetGeo { body: Built; wing?: Built; face: THREE.BufferGeometry; faceMat: THREE.Material; wingAt?: V3 }

function buildPet(k: Look): PetGeo {
  const b = new GB()
  const has = (x: string) => !!k.x?.includes(x as never)
  const G = !!k.glow
  const dark = '#2a1d38'
  b.add(pillow(HX, HY, HZ), k.c, HC)
  b.add(pillow(0.36, 0.33, k.long ? 0.55 : 0.33), k.c, [0, 0.38, k.long ? -0.22 : -0.02])
  b.add(pillow(0.24, 0.23, 0.12, 2.6, 5), k.b, [0, 0.38, 0.25])
  // tepe dikişi
  for (let i = 0; i < 7; i++) {
    const a = 0.75 + i * 0.27
    const p = head([0, Math.sin(a), Math.cos(a)])
    b.add(box(0.11, 0.022, 0.03), k.a, p, [PI / 2 - a, 0, 0])
  }
  if (!has('tentacles') && !has('legs') && k.tail !== 'fish') {
    for (const [x, z] of [[-0.21, 0.16], [0.21, 0.16], [-0.21, k.long ? -0.5 : -0.2], [0.21, k.long ? -0.5 : -0.2]])
      b.add(pillow(0.13, 0.12, 0.15, 2.4, 3), z > 0 ? k.b : k.c, [x, 0.11, z])
  }
  if (k.tail === 'fish') for (const s of [-1, 1]) b.add(pillow(0.2, 0.06, 0.13, 2, 4), k.a, [s * 0.42, 0.26, 0.12], [0, 0, s * -0.5])

  for (const s of [-1, 1]) {
    switch (k.ear) {
      case 'cat':
        b.add(cone(0.19, 0.36, 4), k.c, [s * 0.33, 1.44, 0], [0, PI / 4, s * -0.2], [1, 1, 0.6])
        b.add(cone(0.11, 0.22, 4), k.a, [s * 0.33, 1.42, 0.075], [0, PI / 4, s * -0.2], [1, 1, 0.5])
        break
      case 'floppy':
        b.add(pillow(0.12, 0.3, 0.17, 2.4, 5), k.a, [s * 0.58, 0.95, 0.02], [0, 0, s * 0.22])
        break
      case 'bunny':
        b.add(pillow(0.12, 0.38, 0.09, 2.4, 5), k.c, [s * 0.2, 1.68, -0.02], [-0.1, 0, s * -0.14])
        b.add(pillow(0.065, 0.28, 0.05, 2.4, 4), k.a, [s * 0.2, 1.68, 0.06], [-0.1, 0, s * -0.14])
        break
      case 'round':
        b.add(pillow(0.18, 0.18, 0.09, 2, 5), k.c, [s * 0.4, 1.36, 0])
        b.add(pillow(0.11, 0.11, 0.06, 2, 4), k.a, [s * 0.4, 1.36, 0.06])
        break
      case 'tuft':
        b.add(cone(0.13, 0.42, 6), k.c, [s * 0.38, 1.45, 0], [0, 0, s * -0.45])
        b.add(cone(0.06, 0.22, 5), k.a, [s * 0.48, 1.65, 0], [0, 0, s * -0.45], 1, G)
        break
      case 'leaf':
        b.add(pillow(0.09, 0.22, 0.05, 2, 4), k.c, [s * 0.42, 1.38, 0], [0, 0, s * -0.7])
        b.add(pillow(0.05, 0.15, 0.03, 2, 3), k.a, [s * 0.42, 1.38, 0.035], [0, 0, s * -0.7])
        break
    }
  }
  const bz = k.long ? -0.75 : -0.32
  switch (k.tail) {
    case 'thin':
      for (let i = 0; i < 6; i++) b.add(ball(0.085 - i * 0.004, 3), i > 3 ? k.a : k.c, [Math.sin(i * 0.5) * 0.1, 0.42 + i * 0.12, bz - 0.05 - Math.sin(i * 0.55) * 0.18])
      break
    case 'puff':
      b.add(ball(0.17), k.b, [0, 0.42, bz - 0.06])
      break
    case 'bushy':
      b.add(pillow(0.2, 0.36, 0.2, 2.2, 6), k.c, [0, 0.72, bz - 0.2], [-0.45, 0, 0])
      b.add(pillow(0.15, 0.17, 0.15, 2, 4), k.a, [0, 1.02, bz - 0.34], [-0.45, 0, 0])
      break
    case 'lizard':
      for (let i = 0; i < 6; i++) {
        b.add(ball(0.18 - i * 0.022, 4), k.c, [Math.sin(i * 0.7) * 0.08, 0.3 + i * 0.025, bz - i * 0.15])
        b.add(cone(0.05, 0.13, 4), k.a, [Math.sin(i * 0.7) * 0.08, 0.49 + i * 0.01, bz - i * 0.15], [0, 0, 0], 1, G)
      }
      break
    case 'fish':
      b.add(pillow(0.14, 0.13, 0.26, 2, 4), k.c, [0, 0.3, bz - 0.16])
      for (const s of [-1, 1]) b.add(pillow(0.2, 0.05, 0.12, 2, 4), k.a, [s * 0.15, 0.34, bz - 0.42], [0, s * 0.6, 0])
      break
    case 'flame':
      for (let i = 0; i < 5; i++)
        b.add(cone(0.13 - i * 0.012, 0.42, 6), i % 2 ? k.b : k.a, [(i - 2) * 0.1, 0.62 + (2 - Math.abs(i - 2)) * 0.14, bz - 0.14], [-0.5, 0, (2 - i) * 0.32], 1, true)
      break
  }
  switch (k.horn) {
    case 'uni':
      for (let i = 0; i < 5; i++) b.add(cyl(0.075 - i * 0.014, 0.088 - i * 0.014, 0.1, 8), i % 2 ? '#ffffff' : k.a, [0, 1.4 + i * 0.09, 0.22 + i * 0.03], [0.32, 0, 0], 1, G)
      break
    case 'ram':
      for (const s of [-1, 1])
        for (let i = 0; i < 8; i++) {
          const a = i * 0.62
          const q = 0.24 - i * 0.02
          b.add(ball(0.1 - i * 0.008, 3), i % 2 ? k.b : k.a, [s * (0.52 + i * 0.018), 1.12 + Math.cos(a) * q, -0.02 - Math.sin(a) * q], [0, 0, 0], 1, G && i % 2 === 0)
        }
      break
    case 'antler':
      for (const s of [-1, 1]) {
        b.add(cyl(0.035, 0.05, 0.55, 6), k.a, [s * 0.33, 1.58, -0.05], [0, 0, s * -0.4], 1, G)
        b.add(cyl(0.025, 0.035, 0.28, 6), k.a, [s * 0.36, 1.7, 0.07], [0.7, 0, s * -0.1], 1, G)
        b.add(cyl(0.025, 0.035, 0.26, 6), k.a, [s * 0.53, 1.72, -0.05], [0, 0, s * -1.2], 1, G)
        b.add(ball(0.055, 2), k.b, [s * 0.44, 1.85, -0.05])
      }
      break
    case 'spikes':
      for (let i = 0; i < 6; i++) {
        const a = 0.9 + i * 0.35
        b.add(cone(0.08, 0.26, 5), k.a, head([0, Math.sin(a), Math.cos(a)]), [PI / 2 - a, 0, 0], 1, G)
      }
      break
    case 'antenna':
      for (const s of [-1, 1]) {
        b.add(cyl(0.02, 0.02, 0.34, 5), dark, [s * 0.2, 1.52, 0.1], [0.2, 0, s * -0.3])
        b.add(ball(0.075, 3), k.a, [s * 0.255, 1.7, 0.135], [0, 0, 0], 1, G)
      }
      break
    case 'crystal':
      for (let i = 0; i < 11; i++) {
        const a = 1.2 + (i % 4) * 0.42
        const side = (Math.floor(i / 4) - 1) * 0.55
        const d: V3 = [side, Math.sin(a), Math.cos(a)]
        b.add(new THREE.OctahedronGeometry(0.1), i % 3 ? k.a : k.b, head(d), [PI / 2 - a, 0, -side * 0.7], [0.8, 2.3, 0.8], G && i % 3 > 0)
      }
      break
    case 'nubs':
      for (const s of [-1, 1]) b.add(cone(0.08, 0.24, 7), k.a, [s * 0.24, 1.44, 0.08], [0.1, 0, s * -0.25], 1, G)
      break
  }
  if (has('beak')) b.add(cone(0.13, 0.28, 4), '#ffa92e', [0, 0.82, 0.56], [PI / 2, PI / 4, 0], [1.25, 1, 0.75])
  if (has('snout')) {
    b.add(pillow(0.22, 0.15, 0.15, 2.4, 5), k.b, [0, 0.75, 0.45])
    b.add(pillow(0.075, 0.05, 0.05, 2, 3), dark, [0, 0.84, 0.58])
  }
  if (has('trunk')) {
    for (let i = 0; i < 7; i++) b.add(ball(0.13 - i * 0.008, 4), i % 2 ? k.b : k.c, [0, 0.76 - i * 0.09, 0.5 + Math.sin(i * 0.5) * 0.12])
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(ball(0.07 - i * 0.012, 3), '#fffbe8', [s * 0.27, 0.68 - Math.sin(i * 0.5) * 0.08, 0.48 + i * 0.09])
  }
  if (has('shell')) {
    b.add(torus(0.3, 0.13, 7, 16), k.a, [0, 0.66, -0.42], [0, PI / 2, 0])
    b.add(torus(0.13, 0.1, 6, 12), k.b, [0, 0.66, -0.42], [0, PI / 2, 0], [1, 1, 1.3])
  }
  if (has('turtle')) {
    b.add(pillow(0.46, 0.4, 0.4, 2.4, 6), k.a, [0, 0.46, -0.2])
    for (let i = 0; i < 6; i++) b.add(pillow(0.12, 0.12, 0.05, 2, 3), k.b, [Math.cos(i * 1.05) * 0.24, 0.48 + Math.sin(i * 1.05) * 0.2, -0.56], [0, 0, 0], 1, G)
  }
  if (has('gills'))
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(pillow(0.2, 0.055, 0.055, 2, 4), k.a, [s * 0.66, 0.8 + i * 0.18, -0.02], [0, 0, s * (i - 0.7) * 0.42])
  if (has('claws'))
    for (const s of [-1, 1]) {
      b.add(pillow(0.17, 0.16, 0.14, 2.4, 4), k.a, [s * 0.55, 0.36, 0.26])
      b.add(cone(0.06, 0.18, 5), k.b, [s * 0.5, 0.44, 0.42], [PI / 2, 0, 0])
      b.add(cone(0.06, 0.18, 5), k.b, [s * 0.62, 0.4, 0.42], [PI / 2, 0, 0])
    }
  if (has('scarf')) {
    b.add(torus(0.35, 0.095, 7, 18), k.a, [0, 0.53, 0], [PI / 2, 0, 0])
    b.add(box(0.15, 0.32, 0.06), k.a, [0.22, 0.36, 0.36], [0.1, 0, 0.15])
  }
  if (has('crown')) {
    b.add(cyl(0.26, 0.23, 0.14, 12), '#ffce3a', [0, 1.45, 0])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2
      b.add(cone(0.075, 0.18, 4), '#ffce3a', [Math.cos(a) * 0.21, 1.59, Math.sin(a) * 0.21])
      b.add(ball(0.04, 2), k.a, [Math.cos(a) * 0.21, 1.7, Math.sin(a) * 0.21], [0, 0, 0], 1, true)
    }
  }
  if (has('halo')) b.add(torus(0.3, 0.045, 6, 22), '#ffe680', [0, 1.72, 0], [PI / 2 - 0.15, 0, 0], 1, true)
  if (has('mushroom')) {
    b.add(pillow(0.7, 0.36, 0.66, 2.3, 7), k.a, [0, 1.36, 0], [0, 0, 0], [1, 1, 1])
    for (let i = 0; i < 6; i++) b.add(pillow(0.12, 0.05, 0.12, 2, 3), '#ffffff', [Math.cos(i * 1.05 + 0.5) * 0.44, 1.6, Math.sin(i * 1.05 + 0.5) * 0.42], [Math.sin(i * 1.05 + 0.5) * 0.7, 0, -Math.cos(i * 1.05 + 0.5) * 0.7], 1, G)
  }
  if (has('mane'))
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * PI * 2
      b.add(pillow(0.15, 0.17, 0.13, 2.2, 3), i % 2 ? k.a : k.b, [Math.cos(a) * 0.55, 0.92 + Math.sin(a) * 0.5, -0.14], [0, 0, a - PI / 2])
    }
  if (has('fin')) b.add(cone(0.2, 0.42, 4), k.a, [0, 1.5, -0.12], [-0.4, PI / 4, 0], [0.4, 1, 1])
  if (has('tentacles'))
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2
      for (let j = 0; j < 4; j++) b.add(ball(0.09 - j * 0.012, 3), j % 2 ? k.b : k.a, [Math.cos(a) * (0.27 + j * 0.06), 0.28 - j * 0.075, Math.sin(a) * (0.27 + j * 0.06)])
    }
  if (has('legs'))
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const z = -0.32 + i * 0.2
        b.add(cyl(0.035, 0.035, 0.5, 5), k.a, [s * 0.48, 0.48, z], [0, 0, s * 1.0])
        b.add(cyl(0.03, 0.02, 0.44, 5), dark, [s * 0.74, 0.2, z], [0, 0, s * 0.18])
      }
  if (has('visor')) {
    b.add(torus(0.52, 0.055, 6, 22), k.a, [0, 0.94, 0.1], [0, 0, 0], [1.08, 0.95, 1])
    b.add(cyl(0.02, 0.02, 0.28, 5), dark, [0.42, 1.5, 0])
    b.add(ball(0.065, 3), '#ff5f6d', [0.42, 1.66, 0], [0, 0, 0], 1, true)
  }
  if (has('zipper')) {
    for (let i = 0; i < 9; i++) b.add(box(0.12, 0.035, 0.05), '#dfe6f2', [i % 2 ? 0.035 : -0.035, 0.18 + i * 0.05, 0.36 - Math.abs(i - 4) * 0.012])
    b.add(box(0.09, 0.14, 0.05), '#ffd23f', [0, 0.62, 0.38])
  }
  if (has('gear')) {
    b.add(torus(0.15, 0.05, 5, 14), '#ffcf5c', [0, 0.5, -0.42])
    for (let i = 0; i < 8; i++) b.add(box(0.06, 0.08, 0.07), '#ffcf5c', [Math.cos((i * PI) / 4) * 0.22, 0.5 + Math.sin((i * PI) / 4) * 0.22, -0.42], [0, 0, (i * PI) / 4 - PI / 2])
  }
  if (has('wool'))
    for (let i = 0; i < 18; i++) {
      const y = 1 - (i / 17) * 1.1
      const q = Math.sqrt(Math.max(0, 1 - y * y))
      const a = i * 2.4
      const d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q]
      if (d[2] > 0.45 && y < 0.72) continue
      b.add(ball(0.17, 3), i % 4 ? k.c : k.b, i < 11 ? head(d) : [d[0] * 0.38, 0.42 + d[1] * 0.2, d[2] * 0.34 - 0.05])
    }
  if (has('scissors'))
    for (const s of [-1, 1]) {
      b.add(cone(0.07, 0.62, 4), k.a, [s * 0.55, 0.62, 0.38], [0.7, 0, s * -0.3], [1.4, 1, 0.4])
      b.add(cone(0.05, 0.44, 4), '#ffffff', [s * 0.48, 0.6, 0.44], [0.9, 0, s * 0.2], [1.4, 1, 0.4])
      b.add(torus(0.09, 0.03, 5, 10), '#ff5f6d', [s * 0.5, 0.32, 0.22])
    }
  if (has('saturn')) {
    b.add(torus(0.8, 0.05, 4, 32), k.a, [0, 0.95, 0], [PI / 2 - 0.35, 0.2, 0], [1, 1, 0.5], true)
    b.add(torus(0.92, 0.025, 4, 32), '#ffffff', [0, 0.95, 0], [PI / 2 - 0.35, 0.2, 0], [1, 1, 0.5], true)
  }
  if (has('needle')) {
    b.add(cone(0.035, 1.1, 6), '#e6edf7', [0.5, 1.0, -0.42], [0, 0, 0.75])
    b.add(torus(0.06, 0.02, 4, 10), '#e6edf7', [0.14, 0.6, -0.42], [0, 0, 0.75])
  }
  const spots: V3[] = [[-0.6, 0.9, 0.3], [0.7, 0.8, -0.1], [0.3, 1, -0.5], [-0.8, 0.2, -0.5], [0.85, -0.2, -0.4], [-0.3, 0.7, -0.9], [0.4, 0.1, -1], [-0.4, -0.3, -1]]
  if (k.pat === 'spots' || k.pat === 'stars')
    spots.forEach((d, i) => {
      const p = head(d)
      if (k.pat === 'spots') b.add(ball(0.1 + (i % 3) * 0.025, 3), k.a, [p[0] * 0.96, HC[1] + (p[1] - HC[1]) * 0.96, p[2] * 0.96])
      else b.add(star(0.12 + (i % 2) * 0.03), k.a, [p[0] * 1.03, HC[1] + (p[1] - HC[1]) * 1.03, p[2] * 1.03], [-Math.asin(d[1] / Math.hypot(...d)), Math.atan2(d[0], d[2]), 0], 1, true)
    })
  if (k.pat === 'stripes')
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(pillow(0.16, 0.045, 0.05, 2, 4), k.a, head([s * 0.95, 0.5 - i * 0.42, -0.1 - i * 0.12]), [0, s * 1.45, 0])
  if (k.pat === 'stripes') for (const x of [-0.16, 0, 0.16]) b.add(pillow(0.04, 0.045, 0.17, 2, 4), k.a, [x, 1.36, 0.14], [0.35, 0, 0])
  if (k.pat === 'patch') {
    const p = head([0.75, 0.75, 0.25])
    b.add(pillow(0.17, 0.17, 0.04, 6, 4), k.a, p, [-0.8, 0.85, 0.2])
    b.add(pillow(0.15, 0.13, 0.03, 6, 4), k.b, [-0.33, 0.45, 0.05], [0, -PI / 2, 0.15])
    for (let i = 0; i < 4; i++) b.add(box(0.03, 0.08, 0.03), '#fff7e0', [p[0] + Math.cos(i * 1.57) * 0.15, p[1] + 0.03, p[2] + Math.sin(i * 1.57) * 0.15], [0, 0, i])
  }

  let wing: Built | undefined
  if (k.wing) {
    const w = new GB()
    if (k.wing === 'feather') {
      for (let i = 0; i < 5; i++) w.add(pillow(0.3 - i * 0.035, 0.08, 0.05, 2.2, 4), i % 2 ? k.b : k.a, [0.3 + i * 0.03, 0.2 - i * 0.12, -i * 0.012], [0, 0, 0.55 - i * 0.24])
    } else if (k.wing === 'bat') {
      for (let i = 0; i < 4; i++) {
        w.add(pillow(0.38 - i * 0.05, 0.12, 0.025, 2, 4), k.a, [0.33, 0.24 - i * 0.14, 0], [0, 0, 0.6 - i * 0.32])
        w.add(cyl(0.02, 0.028, 0.75 - i * 0.1, 5), k.b, [0.33, 0.24 - i * 0.14, 0.02], [0, 0, -PI / 2 + 0.6 - i * 0.32], 1, G)
      }
    } else if (k.wing === 'bug') {
      w.add(pillow(0.36, 0.2, 0.035, 2, 5), G ? k.a : '#e9f6ff', [0.33, 0.14, 0], [0, 0, 0.5])
      w.add(pillow(0.25, 0.13, 0.03, 2, 4), G ? k.b : '#cfe6f7', [0.26, -0.08, 0], [0, 0, -0.25])
    } else {
      w.add(pillow(0.4, 0.3, 0.035, 2.2, 6), k.a, [0.38, 0.2, 0], [0, 0, 0.5])
      w.add(pillow(0.28, 0.2, 0.035, 2.2, 5), k.c, [0.3, -0.12, 0], [0, 0, -0.3])
      w.add(pillow(0.13, 0.13, 0.05, 2, 4), k.b, [0.48, 0.28, 0], [0, 0, 0], 1, G)
      w.add(pillow(0.07, 0.07, 0.06, 2, 3), dark, [0.48, 0.28, 0])
    }
    wing = w.build()
  }
  const lum = new THREE.Color(k.c).getHSL({ h: 0, s: 0, l: 0 }).l
  const ink = lum < 0.32 ? '#f4ecff' : '#2a1d38'
  const noMouth = has('beak') || has('snout') || has('trunk')
  return {
    body: b.build(),
    wing,
    wingAt: [0.3, 0.55, -0.22],
    face: facePatch(HX, HY, HZ),
    faceMat: new THREE.MeshBasicMaterial({ map: faceTex(k.face ?? 'happy', ink, k.a, noMouth), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  }
}
const geoCache = new Map<string, PetGeo>()
export function petGeo(def: PetDef): PetGeo {
  let g = geoCache.get(def.id)
  if (!g) geoCache.set(def.id, (g = buildPet(def.look)))
  return g
}

// ---------------------------------------------------------------- auralar
const starRing = (n: number, r: number, size: number, cols: string[]) => {
  const b = new GB()
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2
    b.add(star(size * (i % 2 ? 0.65 : 1)), cols[i % cols.length], [Math.cos(a) * r, (i % 3) * 0.16, Math.sin(a) * r], [0, -a + PI / 2, 0], 1, true)
  }
  return b.build().glow!
}
const ringGeos = lazy(() => ({
  koca: starRing(8, 0.98, 0.12, ['#ffe14d', '#ffffff', '#ff9dde']),
  dev: starRing(14, 1.08, 0.11, ['#5ff5ff', '#ffffff', '#ffe14d']),
  ulu: starRing(20, 1.2, 0.1, ['#ff7be0', '#7df9ff', '#ffe14d', '#ffffff']),
  shiny: starRing(5, 0.72, 0.09, ['#ffffff', '#fff3a8']),
}))
const TIER_COL: Record<Tier, string> = { normal: '#ffffff', koca: '#ffd84f', dev: '#4ff0ff', ulu: '#c06bff' }

export interface PetObj extends THREE.Group {
  userData: { wings: THREE.Object3D[]; rings: THREE.Object3D[]; inner: THREE.Group; own: THREE.Material[] }
}
/** Tam pet modeli. Büyük petlerde malzeme kopyalanır ki kamerayı kapatınca saydamlaşabilsin. */
export function createPet(id: string, variant: Variant, shiny: boolean, opts: { aura?: boolean; shadow?: boolean } = {}): PetObj {
  const def = PET_BY_ID[id]
  const pg = petGeo(def)
  const root = new THREE.Group() as PetObj
  const inner = new THREE.Group()
  const own: THREE.Material[] = []
  const big = opts.aura !== false && (def.tier === 'dev' || def.tier === 'ulu')
  const m = <T extends THREE.Material>(x: T): T => {
    if (!big) return x
    const c = x.clone() as T
    c.onBeforeCompile = x.onBeforeCompile
    own.push(c)
    return c
  }
  const bm = m(bodyMat(variant))
  const gm = m(glowMat())
  const fm = m(pg.faceMat)
  const mesh = (g: THREE.BufferGeometry | undefined, mat: THREE.Material, parent: THREE.Object3D) => {
    if (!g) return
    const o = new THREE.Mesh(g, mat)
    o.castShadow = !!opts.shadow && mat !== gm && mat !== fm
    parent.add(o)
    return o
  }
  mesh(pg.body.solid, bm, inner)
  mesh(pg.body.glow, gm, inner)
  mesh(pg.face, fm, inner)!.position.set(...HC)
  const wings: THREE.Object3D[] = []
  if (pg.wing)
    for (const s of [1, -1]) {
      const w = new THREE.Group()
      const p = pg.wingAt!
      w.position.set(p[0] * s, p[1], p[2])
      w.scale.x = s
      mesh(pg.wing.solid, bm, w)
      mesh(pg.wing.glow, gm, w)
      wings.push(w)
      inner.add(w)
    }
  root.add(inner)
  const rings: THREE.Object3D[] = []
  if (opts.aura !== false) {
    const R = ringGeos()
    const ring = (g: THREE.BufferGeometry, y: number, sp: number, tilt = 0) => {
      const h = new THREE.Group()
      h.rotation.x = tilt
      h.position.y = y
      const r = new THREE.Mesh(g, glowMat())
      r.userData.sp = sp
      h.add(r)
      rings.push(r)
      root.add(h)
    }
    if (shiny) ring(R.shiny, 1.2, 1.6)
    if (def.tier === 'koca') ring(R.koca, 0.6, 1.1)
    if (def.tier === 'dev') {
      ring(R.dev, 0.35, 0.8, 0.12)
      ring(R.dev, 1.0, -0.6, -0.15)
    }
    if (def.tier === 'ulu') {
      ring(R.ulu, 0.3, 0.5, 0.1)
      ring(R.ulu, 0.8, -0.4, 0.35)
      ring(R.ulu, 1.2, 0.35, -0.3)
    }
    if (def.tier !== 'normal') {
      const disc = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 3.1),
        new THREE.MeshBasicMaterial({ map: def.tier === 'koca' ? glowTex() : swirlTex(), color: TIER_COL[def.tier], transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }),
      )
      disc.rotation.x = -PI / 2
      disc.position.y = 0.03
      disc.userData.disc = true
      own.push(disc.material)
      rings.push(disc)
      root.add(disc)
    }
  }
  root.userData = { wings, rings, inner, own }
  return root
}
export function animatePet(o: PetObj, t: number, dt: number) {
  const { wings, rings } = o.userData
  if (wings.length) {
    const f = Math.sin(t * 9) * 0.45
    wings[0].rotation.y = f
    wings[1].rotation.y = -f
  }
  for (const r of rings) {
    if (r.userData.disc) r.rotation.z += dt * 0.7
    else r.rotation.y += dt * r.userData.sp
  }
}
export function disposePet(o: PetObj) {
  o.userData.own.forEach((m) => m.dispose())
}
