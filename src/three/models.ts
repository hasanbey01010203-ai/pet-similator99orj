import * as THREE from 'three'
import type { DecorKind } from '../data/worlds'
import type { BreakKind } from '../game/runtime'
import * as G from './geo'
import { addButton, box, type Built, GB, star } from './geo'

const PI = Math.PI
// Dünya modelleri küplerden kurulur: aynı tarifler köşeli parçalarla çizilir
const cyl = (rt: number, rb: number, h: number, _seg?: number) => {
  const g = new THREE.BoxGeometry(2, h, 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const r = (p.getY(i) > 0 ? rt : rb) * 0.9
    p.setX(i, p.getX(i) * r)
    p.setZ(i, p.getZ(i) * r)
  }
  g.computeVertexNormals()
  return g
}
const cone = (r: number, h: number, _seg?: number) => cyl(r * 0.12, r, h)
const pillow = (x: number, y: number, z: number, _n?: number, _seg?: number) => new THREE.BoxGeometry(x * 1.84, y * 1.84, z * 1.84)
const ball = (r: number, _seg?: number) => pillow(r * 0.9, r * 0.9, r * 0.9)
const torus = (r: number, t: number, a?: number, b?: number, arc?: number) => {
  if (arc !== undefined || r > 2) return G.torus(r, t, a, b, arc)
  // kare halka
  const g = new THREE.TorusGeometry(r * 1.27, t * 1.3, 4, 4).toNonIndexed()
  g.rotateZ(PI / 4)
  g.computeVertexNormals()
  return g
}
const memo = new Map<string, Built>()
const keep = (k: string, f: (b: GB) => void): Built => {
  let v = memo.get(k)
  if (!v) {
    const b = new GB()
    f(b)
    memo.set(k, (v = b.build()))
  }
  return v
}

export const decorGeo = (kind: DecorKind): Built =>
  keep('d_' + kind, (b) => {
    switch (kind) {
      case 'cottonTree':
        b.add(cyl(0.42, 0.6, 3, 8), '#b57a4a', [0, 1.5, 0])
        for (let i = 0; i < 4; i++) b.add(torus(0.55 - i * 0.03, 0.09, 5, 12), '#8f5a30', [0, 0.5 + i * 0.6, 0], [PI / 2, 0, 0])
        for (const [x, y, z, r] of [[0, 4.4, 0, 1.7], [1.2, 3.7, 0.4, 1.1], [-1.2, 3.8, -0.3, 1.15], [0.2, 3.6, -1.2, 1.05], [-0.3, 3.6, 1.2, 1.1], [0.4, 5.6, 0.1, 1.05]]) b.add(pillow(r, r * 0.88, r, 2.3, 6), y > 4 ? '#ffffff' : '#e8ffe0', [x, y, z])
        for (let i = 0; i < 5; i++) b.add(ball(0.2, 3), '#ff7fa8', [Math.cos(i * 1.3) * 1.6, 3.6 + (i % 3) * 0.7, Math.sin(i * 1.3) * 1.5])
        break
      case 'tuft':
        for (let i = 0; i < 5; i++) b.add(cone(0.09, 0.7, 4), i % 2 ? '#f0ffd8' : '#c9f5a0', [(i - 2) * 0.13, 0.32, (i % 2) * 0.12], [0, 0, (2 - i) * 0.22])
        break
      case 'flower':
        b.add(cyl(0.04, 0.05, 0.7, 5), '#3f9a48', [0, 0.35, 0])
        for (let i = 0; i < 5; i++) b.add(pillow(0.16, 0.06, 0.12, 2, 3), '#ffffff', [Math.cos(i * 1.257) * 0.2, 0.74, Math.sin(i * 1.257) * 0.2], [0, -i * 1.257, 0.2])
        b.add(cyl(0.13, 0.13, 0.08, 8), '#ffd23f', [0, 0.78, 0])
        break
      case 'palm':
        for (let i = 0; i < 7; i++) b.add(cyl(0.3, 0.38, 0.75, 8), i % 2 ? '#d9a566' : '#c28a4b', [Math.sin(i * 0.28) * 0.7, 0.35 + i * 0.7, 0], [0, 0, -0.12])
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * PI * 2
          b.add(pillow(1.35, 0.09, 0.42, 2.2, 6), i % 2 ? '#3fbf6b' : '#5fd87a', [0.72 + Math.cos(a) * 1.25, 5.0, Math.sin(a) * 1.25], [0, -a, -0.32])
        }
        for (let i = 0; i < 3; i++) b.add(ball(0.26, 4), '#8a4f2a', [0.72 + Math.cos(i * 2.1) * 0.4, 4.75, Math.sin(i * 2.1) * 0.4])
        break
      case 'parasol':
        b.add(cyl(0.08, 0.08, 3.4, 6), '#ffffff', [0, 1.7, 0])
        for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(0.1, 2, 0.9, 3, 1, false, (i / 8) * PI * 2, PI / 4), i % 2 ? '#ffffff' : '#ff5f6d', [0, 3.3, 0])
        b.add(ball(0.17, 3), '#ffd23f', [0, 3.85, 0])
        b.add(pillow(0.7, 0.1, 1.3, 5, 4), '#38b6c9', [1.6, 0.12, 0])
        break
      case 'shell':
        for (let i = 0; i < 5; i++) b.add(pillow(0.09, 0.05, 0.25, 2, 3), i % 2 ? '#ffd1e0' : '#ff9dbb', [(i - 2) * 0.1, 0.08, 0], [0, (i - 2) * 0.28, 0])
        break
      case 'beadCluster':
        for (const [x, z, h, c] of [[0, 0, 2.6, '#a78bff'], [0.8, 0.3, 1.6, '#66f0ff'], [-0.7, 0.4, 1.9, '#ff8be8'], [0.2, -0.8, 1.3, '#66f0ff'], [-0.4, -0.6, 0.9, '#ffe14d']] as [number, number, number, string][]) {
          b.add(new THREE.OctahedronGeometry(0.5), c, [x, h * 0.5, z], [x * 0.2, h, z * -0.2], [0.8, h, 0.8], h > 1.5)
          b.add(torus(0.42, 0.1, 5, 10), '#5b437a', [x, 0.1, z], [PI / 2, 0, 0])
        }
        break
      case 'cart':
        b.add(pillow(1.3, 0.75, 0.95, 5, 5), '#8f5a30', [0, 1.1, 0])
        b.add(box(2.8, 0.18, 2.1), '#ffd23f', [0, 1.75, 0])
        for (const x of [-0.8, 0.8]) for (const z of [-1, 1]) addButton(b, '#4a5570', '#cfd8e6', [x, 0.45, z], [PI / 2, 0, 0], 0.45)
        for (let i = 0; i < 9; i++) b.add(new THREE.OctahedronGeometry(0.42), ['#66f0ff', '#ff8be8', '#ffe14d'][i % 3], [Math.cos(i * 0.7) * 0.75, 2 + (i % 3) * 0.2, Math.sin(i * 0.7) * 0.5], [i, i, 0], 1, true)
        for (const z of [-0.8, 0.8]) for (let i = 0; i < 9; i++) b.add(box(0.36, 0.08, 0.4), '#cfd8e6', [-2.4 + i * 0.6, 0.05, z + (i % 2 ? 0.12 : -0.12)])
        break
      case 'woolHill':
        b.add(pillow(4, 5, 4, 2, 8), '#ffffff', [0, 0, 0])
        for (let i = 0; i < 6; i++) b.add(torus(4 - i * 0.42, 0.28, 5, 26), i % 2 ? '#dcebff' : '#b9d6fa', [0, i * 0.8, 0], [PI / 2 + 0.1, 0, 0])
        break
      case 'knitPine':
        b.add(cyl(0.3, 0.36, 1, 7), '#8f5a30', [0, 0.5, 0])
        for (let i = 0; i < 4; i++) {
          b.add(cone(1.6 - i * 0.34, 1.6, 9), i % 2 ? '#2f9a86' : '#3db39c', [0, 1.5 + i * 0.95, 0])
          b.add(torus(1.42 - i * 0.32, 0.13, 5, 16), '#ffffff', [0, 0.85 + i * 0.95, 0], [PI / 2, 0, 0])
        }
        b.add(ball(0.38, 4), '#ff6b7a', [0, 5.3, 0])
        break
      case 'icicle':
        for (const [x, z, h] of [[0, 0, 2.4], [0.6, 0.2, 1.4], [-0.5, 0.3, 1.7], [0.1, -0.6, 1.1]]) b.add(cone(0.34, h, 5), h > 2 ? '#c9f2ff' : '#7fd8ff', [x, h / 2, z], [z * 0.2, h, -x * 0.25], 1, h < 1.5)
        break
      case 'pompomTree':
        b.add(cyl(0.26, 0.44, 3.4, 7), '#7a4a9e', [0, 1.7, 0])
        for (const [x, y, z, r, c] of [[0, 4.3, 0, 1.5, '#ff8fd0'], [1.4, 3.4, 0.2, 0.95, '#c98bff'], [-1.3, 3.6, 0.5, 1.05, '#ffb3e4'], [0, 3.3, -1.3, 0.9, '#9d6bff']] as [number, number, number, number, string][]) {
          b.add(ball(r, 6), c, [x, y, z])
          for (let i = 0; i < 12; i++) {
            const t = 1 - (i / 11) * 2
            const q = Math.sqrt(1 - t * t)
            b.add(cone(r * 0.2, r * 0.42, 4), c, [x + Math.cos(i * 2.4) * q * r, y + t * r, z + Math.sin(i * 2.4) * q * r], [Math.sin(i * 2.4) * q * 1.4, 0, -Math.cos(i * 2.4) * q * 1.4])
          }
        }
        break
      case 'pincushion':
        b.add(cyl(0.2, 0.28, 0.8, 8), '#fff0dd', [0, 0.4, 0])
        b.add(pillow(0.75, 0.42, 0.75, 2.2, 6), '#ff5f8f', [0, 0.95, 0])
        for (let i = 0; i < 5; i++) {
          const a = i * 1.3
          b.add(cyl(0.02, 0.02, 0.5, 4), '#e6edf7', [Math.cos(a) * 0.35, 1.4, Math.sin(a) * 0.35], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4])
          b.add(ball(0.11, 3), ['#7df9ff', '#ffe14d', '#ffffff'][i % 3], [Math.cos(a) * 0.45, 1.65, Math.sin(a) * 0.45], [0, 0, 0], 1, true)
        }
        break
      case 'spoolColumn':
        for (let i = 0; i < 3; i++) {
          b.add(cyl(1.15, 1.15, 0.28, 14), '#f7e6c4', [0, 0.14 + i * 1.9, 0])
          b.add(cyl(0.85, 0.85, 1.6, 14), ['#e08a5a', '#5fb5b0', '#e0b04a'][i], [0, 1.05 + i * 1.9, 0])
          for (let j = 0; j < 5; j++) b.add(torus(0.86, 0.08, 4, 16), '#fff6e0', [0, 0.45 + j * 0.3 + i * 1.9, 0], [PI / 2 + 0.05, 0, 0])
        }
        b.add(cyl(1.3, 1.3, 0.3, 14), '#f7e6c4', [0, 5.8, 0])
        break
      case 'thimble':
        b.add(cyl(0.95, 1.35, 2.4, 14), '#ffce3a', [0, 1.2, 0])
        b.add(pillow(0.95, 0.42, 0.95, 2.2, 5), '#ffdc6b', [0, 2.4, 0])
        b.add(torus(1.35, 0.14, 5, 18), '#fff0b0', [0, 0.14, 0], [PI / 2, 0, 0])
        for (let i = 0; i < 24; i++) b.add(ball(0.09, 2), '#b97f10', [Math.cos(i * 0.785) * (1.27 - Math.floor(i / 8) * 0.13), 0.75 + Math.floor(i / 8) * 0.6, Math.sin(i * 0.785) * (1.27 - Math.floor(i / 8) * 0.13)])
        break
      case 'laceArch':
        for (const x of [-2.6, 2.6]) b.add(cyl(0.45, 0.6, 5, 10), '#fffaf0', [x, 2.5, 0])
        b.add(torus(2.6, 0.4, 7, 22, PI), '#fffaf0', [0, 5, 0])
        for (let i = 0; i < 11; i++) b.add(torus(0.34, 0.1, 5, 10), '#ffe6c9', [Math.cos((i / 10) * PI) * 2.0, 5 + Math.sin((i / 10) * PI) * 2.0, 0])
        break
      case 'stuffing':
        for (const [x, y, z, r] of [[0, 0.7, 0, 1.2], [1.2, 0.5, 0.2, 0.85], [-1.2, 0.5, -0.1, 0.9], [0.3, 0.5, 0.9, 0.75], [-0.4, 1.3, -0.2, 0.8]]) b.add(pillow(r, r * 0.8, r, 2.1, 5), r > 0.88 ? '#ffffff' : '#f1f6ff', [x, y, z])
        break
      case 'kite':
        b.add(cyl(0.03, 0.03, 6, 4), '#ffffff', [0, 3, 0], [0, 0, 0.1])
        b.add(new THREE.OctahedronGeometry(1.1), '#ff7fc4', [-0.35, 6.2, 0], [0, 0, 0.3], [0.85, 1.25, 0.1])
        b.add(new THREE.OctahedronGeometry(0.6), '#ffe14d', [-0.35, 6.2, 0], [0, 0, 0.3], [0.85, 1.25, 0.3])
        for (let i = 0; i < 4; i++) b.add(new THREE.OctahedronGeometry(0.22), ['#7df9ff', '#ff9dde'][i % 2], [Math.sin(i) * 0.3 - 0.2, 4.5 - i * 0.6, 0], [0, 0, 0], [1.4, 0.7, 0.3])
        break
      case 'zipTower':
        b.add(pillow(1.7, 4.2, 1.7, 7, 5), '#23264d', [0, 4.2, 0])
        for (const [x, z, r] of [[0, 1.72, 0], [1.72, 0, PI / 2], [-1.72, 0, PI / 2], [0, -1.72, 0]]) {
          for (let i = 0; i < 13; i++) b.add(box(0.4, 0.14, 0.1), '#36ffe0', [x + (r ? 0 : i % 2 ? 0.14 : -0.14), 0.9 + i * 0.5, z + (r ? (i % 2 ? 0.14 : -0.14) : 0)], [0, r, 0], 1, true)
          b.add(box(0.5, 0.8, 0.14), '#ff4fd0', [x, 7.4, z], [0, r, 0], 1, true)
        }
        b.add(cyl(0.05, 0.05, 1.6, 4), '#8a94c8', [0, 9, 0])
        b.add(ball(0.18, 3), '#ff4f6d', [0, 9.8, 0], [0, 0, 0], 1, true)
        break
      case 'hologram':
        b.add(cyl(0.9, 1.1, 0.35, 12), '#3a3f70', [0, 0.18, 0])
        b.add(torus(0.8, 0.06, 5, 18), '#36ffe0', [0, 0.38, 0], [PI / 2, 0, 0], 1, true)
        b.add(star(0.8), '#7df9ff', [0, 2, 0], [0, 0, 0], 1, true)
        b.add(torus(1.1, 0.04, 4, 22), '#ff7be0', [0, 2, 0], [0.5, 0.4, 0], 1, true)
        break
      case 'pin':
        b.add(cyl(0.13, 0.05, 4.6, 7), '#dfe8f2', [0, 2.3, 0])
        b.add(ball(0.62, 6), '#ff4f9a', [0, 4.9, 0], [0, 0, 0], 1, true)
        b.add(torus(0.7, 0.18, 5, 14), '#2a4a55', [0, 0.1, 0], [PI / 2, 0, 0])
        break
      case 'capsule':
        b.add(cyl(1.25, 1.4, 0.6, 14), '#23404c', [0, 0.3, 0])
        b.add(cyl(1.25, 1.25, 0.5, 14), '#23404c', [0, 4, 0])
        b.add(pillow(0.85, 1.55, 0.85, 3, 6), '#48f5ff', [0, 2.2, 0], [0, 0, 0], 1, true)
        for (let i = 0; i < 6; i++) b.add(cyl(0.08, 0.08, 3.4, 5), '#cfe6ee', [Math.cos(i * 1.047) * 1.15, 2.2, Math.sin(i * 1.047) * 1.15])
        break
      case 'bobbin':
        for (const y of [0.25, 3.8]) {
          b.add(cyl(1.9, 1.9, 0.35, 18), '#c9b3dd', [0, y, 0])
          for (let i = 0; i < 6; i++) b.add(ball(0.2, 3), '#ff3df0', [Math.cos(i * 1.047) * 1.4, y + 0.2, Math.sin(i * 1.047) * 1.4], [0, 0, 0], 1, true)
        }
        b.add(cyl(1.3, 1.3, 3.2, 16), '#7a2f9e', [0, 2, 0])
        for (let i = 0; i < 9; i++) b.add(torus(1.32, 0.12, 4, 20), i % 3 ? '#a24fd0' : '#ff8bf5', [0, 0.65 + i * 0.34, 0], [PI / 2 + 0.06, 0, 0], 1, i % 3 === 0)
        break
      case 'yarnRock':
        b.add(ball(1.5, 7), '#5f58b0', [0, 1.2, 0])
        for (let i = 0; i < 9; i++) b.add(torus(1.5, 0.11, 4, 22), i % 3 ? '#7d74d6' : '#ffd84f', [0, 1.2, 0], [i * 1.1, i * 0.7, 0], 1, i % 3 === 0)
        break
      case 'crystalStar':
        b.add(star(0.8, 0.35), '#ffe680', [0, 1.1, 0], [0.1, 0, 0.15], 1, true)
        b.add(cyl(0.04, 0.04, 0.6, 4), '#ffffff', [0, 0.25, 0])
        break
      case 'scissorArch':
        for (const s of [-1, 1]) {
          b.add(cone(0.7, 8, 4), '#dfe6f2', [s * 1.7, 4.6, 0], [0, PI / 4, s * 0.42], [1, 1, 0.35])
          b.add(torus(1, 0.28, 7, 18), '#ff5f8f', [s * 3.4, 0.9, 0])
        }
        addButton(b, '#ffd23f', '#8a5a00', [0, 7.4, 0.2], [PI / 2, 0, 0], 0.6)
        break
      case 'lantern':
        b.add(cyl(0.09, 0.14, 3.2, 6), '#4a3a5e', [0, 1.6, 0])
        b.add(pillow(0.5, 0.6, 0.5, 2.6, 5), '#ffe9a0', [0, 3.5, 0], [0, 0, 0], 1, true)
        b.add(cone(0.65, 0.45, 8), '#4a3a5e', [0, 4.25, 0])
        break
    }
  })

export const breakGeo = (kind: BreakKind, c1: string, c2: string): Built =>
  keep(['b', kind, c1].join(), (b) => {
    const btn = (p: [number, number, number], r: [number, number, number], s: number, i = 0) => addButton(b, i % 4 === 3 ? '#fff6da' : c1, c2, p, r, s)
    switch (kind) {
      case 'pile':
        for (let i = 0; i < 6; i++) btn([Math.cos(i * 1.05) * 0.72, 0.16, Math.sin(i * 1.05) * 0.72], [0.12 * Math.sin(i), i, 0.1], 0.5, i)
        for (let i = 0; i < 3; i++) btn([Math.cos(i * 2.1 + 0.4) * 0.36, 0.44, Math.sin(i * 2.1 + 0.4) * 0.36], [0.25, i, 0.2], 0.48, i + 2)
        btn([0, 0.78, 0], [1.15, 0.4, 0.1], 0.5)
        break
      case 'tower':
        for (const [x, z, n] of [[0, 0, 7], [0.85, 0.35, 4], [-0.6, 0.75, 3], [-0.3, -0.85, 5]]) for (let i = 0; i < n; i++) btn([x + Math.sin(i * 2) * 0.05, 0.16 + i * 0.29, z + Math.cos(i * 3) * 0.05], [0, i, 0], 0.55, i + n)
        break
      case 'crate':
        b.add(G.pillow(1.15, 0.8, 0.9, 7, 4), '#c98a4e', [0, 0.8, 0])
        b.add(G.pillow(1.2, 0.25, 0.95, 6, 4), '#a86632', [0, 1.6, 0])
        for (const x of [-0.62, 0.62]) b.add(box(0.2, 1.62, 1.86), '#8f5328', [x, 0.82, 0])
        b.add(G.torus(0.42, 0.09, 5, 12, PI), '#ffd23f', [0, 1.82, 0])
        b.add(G.pillow(0.36, 0.3, 0.05, 6, 3), '#ff8f70', [0, 0.8, 0.92])
        for (let i = 0; i < 4; i++) b.add(box(0.04, 0.13, 0.04), '#fff7e0', [Math.cos(i * 1.57) * 0.34, 0.8 + Math.sin(i * 1.57) * 0.28, 0.98], [0, 0, i * 1.57])
        b.add(G.cyl(0.03, 0.01, 1, 5), '#e6edf7', [0.75, 2.1, 0.2], [0.2, 0, -0.35])
        b.add(G.ball(0.11, 3), '#ff4f7e', [0.92, 2.56, 0.3])
        break
      case 'safe':
        b.add(G.cyl(1.35, 1.35, 1.35, 20), '#2f6fd0', [0, 0.72, 0])
        b.add(G.cyl(1.45, 1.45, 0.35, 20), '#3f86ea', [0, 1.55, 0])
        for (const y of [0.1, 1.35]) b.add(G.torus(1.4, 0.08, 5, 22), '#ffd23f', [0, y, 0], [PI / 2, 0, 0])
        for (let i = 0; i < 8; i++) b.add(star(0.24), '#ffffff', [Math.sin(i * 0.785) * 1.37, 0.72, Math.cos(i * 0.785) * 1.37], [0, i * 0.785, 0])
        addButton(b, '#ffd23f', '#8a5a00', [0, 1.75, 0], [0, 0, 0], 0.62)
        break
      case 'gems':
        for (let i = 0; i < 11; i++) {
          const q = i < 7 ? 0.8 : 0.35
          b.add(new THREE.OctahedronGeometry(0.44), ['#7df9ff', '#4fc3ff', '#ff9de6', '#ffffff'][i % 4], [Math.cos(i * 0.9) * q, i < 7 ? 0.38 : 0.9, Math.sin(i * 0.9) * q], [i, i * 2, 0], 1, i % 2 === 0)
        }
        b.add(new THREE.OctahedronGeometry(0.62), '#7df9ff', [0, 1.35, 0], [0, 0.5, 0], [0.9, 1.2, 0.9], true)
        break
      case 'pinata': {
        const cols = ['#ff5f8a', '#ffd23f', '#4fc3ff', '#5fd068', '#b45cff']
        for (let i = 0; i < 6; i++) b.add(box(1.3, 0.3, 2.5), cols[i % 5], [0, 1.35 + i * 0.27, 0], [0, 0, 0], [1 + (i % 2) * 0.06, 1, 1 + (i % 2) * 0.04])
        for (let i = 0; i < 5; i++) b.add(box(0.9, 0.3, 0.9), cols[(i + 2) % 5], [0, 2.7 + i * 0.27, 1.15 + i * 0.05], [0, 0, 0], [1 + (i % 2) * 0.08, 1, 1])
        b.add(box(0.75, 0.6, 0.8), '#ffd23f', [0, 3.5, 1.95])
        for (const x of [-0.3, 0.3]) {
          b.add(G.cone(0.2, 0.7, 5), '#ff5f8a', [x, 4.35, 1.2])
          b.add(G.ball(0.13, 3), '#3b2a4a', [x * 1.55, 3.7, 1.7])
          for (const z of [-0.9, 0.9]) for (let i = 0; i < 4; i++) b.add(box(0.42, 0.33, 0.42), cols[(i + (z > 0 ? 1 : 3)) % 5], [x * 1.5, 0.17 + i * 0.32, z])
        }
        b.add(box(0.2, 0.9, 0.5), '#4fc3ff', [0, 2.6, -1.4], [0.6, 0, 0])
        break
      }
      case 'mini':
      case 'boss': {
        const boss = kind === 'boss'
        const k = boss ? 2.35 : 0.85
        const v = boss ? '#6b34c4' : '#c93b6b'
        const v2 = boss ? '#8a4fe6' : '#e25585'
        b.add(G.pillow(1.5 * k, 0.62 * k, 1.0 * k, 7, 5), v, [0, 0.62 * k, 0])
        b.add(G.pillow(1.55 * k, 0.6 * k, 1.05 * k, 3.4, 6), v2, [0, 1.42 * k, 0])
        b.add(box(3.12 * k, 0.16 * k, 2.12 * k), '#ffd23f', [0, 1.2 * k, 0])
        b.add(box(2.9 * k, 0.08 * k, 2.16 * k), '#fff6c0', [0, 1.2 * k, 0], [0, 0, 0], 1, true)
        for (const x of [-0.95, 0.95]) {
          b.add(G.pillow(0.17 * k, 0.68 * k, 1.08 * k, 8, 4), '#ffc32e', [x * k, 0.62 * k, 0])
          b.add(G.pillow(0.17 * k, 0.65 * k, 1.12 * k, 3.4, 5), '#ffc32e', [x * k, 1.42 * k, 0])
        }
        addButton(b, '#ffe27a', '#8a5a00', [0, 1.12 * k, 1.1 * k], [PI / 2, 0, 0], 0.42 * k)
        for (let i = 0; i < 9; i++) b.add(box(0.2 * k, 0.05 * k, 0.05 * k), '#ffffff', [(i - 4) * 0.33 * k, 0.28 * k, 1.01 * k])
        if (boss) {
          for (let i = 0; i < 5; i++) {
            b.add(G.cone(0.24 * k, 0.75 * k, 6), '#ffd23f', [(i - 2) * 0.5 * k, (2.25 - Math.abs(i - 2) * 0.12) * k, 0], [0, 0, (2 - i) * 0.14])
            b.add(G.ball(0.15 * k, 4), i % 2 ? '#7df9ff' : '#ff7be0', [(i - 2) * 0.55 * k, (2.7 - Math.abs(i - 2) * 0.15) * k, 0], [0, 0, 0], 1, true)
          }
          for (const x of [-1, 1]) b.add(star(0.34 * k), '#ffffff', [x * 0.5 * k, 1.5 * k, 1.02 * k], [-0.2, 0, 0], 1, true)
        }
      }
    }
  })

export const coinGeo = (c1: string, c2: string) => keep('coin' + c1, (b) => addButton(b, c1, c2, [0, 0, 0], [PI / 2, 0, 0], 0.36))
export const gemGeo = () => keep('gem', (b) => b.add(new THREE.OctahedronGeometry(0.32), '#66e8ff', [0, 0, 0], [0, 0, 0], [0.85, 1.15, 0.85], true).add(new THREE.OctahedronGeometry(0.2), '#ffffff', [0, 0.06, 0.1], [0, 0, 0], 1, true))

export const spoolGeo = (c: string) =>
  keep('spool' + c, (b) => {
    b.add(cyl(1.7, 1.9, 0.4, 20), '#f7e0b8', [0, 0.2, 0])
    b.add(cyl(1.25, 1.25, 0.9, 18), c, [0, 0.8, 0])
    for (let i = 0; i < 4; i++) b.add(torus(1.27, 0.09, 4, 22), '#fff6e0', [0, 0.52 + i * 0.2, 0], [PI / 2 + 0.03, 0, 0])
    b.add(cyl(1.8, 1.7, 0.35, 20), '#f7e0b8', [0, 1.4, 0])
    b.add(torus(1.5, 0.09, 5, 24), '#ffffff', [0, 1.6, 0], [PI / 2, 0, 0], 1, true)
  })
export const gateGeo = (c: string) =>
  keep('gate' + c, (b) => {
    for (const x of [-8, 8]) {
      b.add(cyl(1.5, 1.6, 0.6, 16), '#f7e0b8', [x, 0.3, 0])
      b.add(cyl(1.05, 1.05, 8.6, 16), c, [x, 4.8, 0])
      for (let i = 0; i < 11; i++) b.add(torus(1.07, 0.11, 4, 18), i % 2 ? '#ffffff' : '#fff0c9', [x, 1 + i * 0.76, 0], [PI / 2 + 0.06, 0, 0])
      b.add(cyl(1.6, 1.5, 0.6, 16), '#f7e0b8', [x, 9.3, 0])
      b.add(ball(0.95, 6), '#ffd23f', [x, 10.3, 0])
    }
    b.add(pillow(8.2, 0.4, 0.45, 8, 4), '#b9743c', [0, 8.6, 0])
  })
export const ringGeo = (c: string) =>
  keep('ring' + c, (b) => {
    b.add(torus(3.1, 0.42, 8, 34), c, [0, 3.6, 0])
    for (let i = 0; i < 16; i++) b.add(torus(0.46, 0.1, 4, 10), '#ffffff', [Math.cos((i / 16) * PI * 2) * 3.1, 3.6 + Math.sin((i / 16) * PI * 2) * 3.1, 0], [PI / 2, 0, 0])
    b.add(cyl(2.2, 2.5, 0.5, 16), '#f7e0b8', [0, 0.25, 0])
  })
/** Altın ve gökkuşağı makineleri: dev dikiş makinesi */
export const machineGeo = (rainbow: boolean) =>
  keep('machine' + rainbow, (b) => {
    const c = rainbow ? ['#ff5f7e', '#ffb52e', '#ffe14d', '#5fd068', '#4fc3ff', '#b45cff'] : ['#ffc021', '#ffd75e', '#ffb300', '#ffe58f', '#ffc021', '#ffcf45']
    b.add(pillow(2.6, 0.45, 1.4, 6, 5), '#5a3a78', [0, 0.45, 0])
    b.add(box(4.6, 0.12, 2.4), '#ffffff', [0, 0.92, 0])
    for (let i = 0; i < 4; i++) b.add(pillow(0.75, 0.45, 0.75, 4, 4), c[i], [1.5, 1.3 + i * 0.68, 0])
    for (let i = 0; i < 6; i++) b.add(pillow(0.42, 0.62, 0.7, 4, 4), c[i], [1.6 - i * 0.62, 3.9, 0])
    b.add(pillow(0.6, 0.85, 0.7, 4, 5), c[5], [-1.55, 3.45, 0])
    b.add(cyl(0.07, 0.03, 1.5, 6), '#e6edf7', [-1.55, 1.9, 0])
    b.add(ball(0.2, 3), '#ffffff', [-1.55, 1.2, 0], [0, 0, 0], 1, true)
    addButton(b, '#ffffff', '#5a3a78', [2.4, 3.7, 0], [0, 0, PI / 2], 0.8)
    b.add(cyl(0.5, 0.5, 0.9, 12), rainbow ? '#ff7be0' : '#ff8f70', [0.7, 5, 0])
    b.add(cyl(0.62, 0.62, 0.12, 12), '#f7e0b8', [0.7, 5.45, 0])
    for (const x of [-0.7, 0, 0.7]) b.add(star(0.3), '#fff3a8', [x + 0.2, 3.9, 0.78], [0, 0, 0], 1, true)
  })
export const boothGeo = (c: string, icon: 'arrow' | 'ticket') =>
  keep('booth' + c, (b) => {
    b.add(pillow(2, 0.75, 0.9, 7, 4), '#c98a4e', [0, 0.75, 0])
    b.add(box(4.3, 0.16, 2.1), '#fff0d6', [0, 1.55, 0])
    for (const x of [-1.8, 1.8]) b.add(cyl(0.12, 0.12, 2.6, 7), '#ffffff', [x, 2.8, -0.5])
    for (let i = 0; i < 6; i++) b.add(pillow(0.38, 0.16, 1.3, 4, 3), i % 2 ? '#ffffff' : c, [(i - 2.5) * 0.74, 4.1, 0.1], [0.28, 0, 0])
    if (icon === 'arrow') {
      b.add(cone(0.7, 0.9, 4), '#7dff6b', [0, 6, 0], [0, PI / 4, 0], [1, 1, 0.5], true)
      b.add(box(0.45, 0.8, 0.3), '#7dff6b', [0, 5.2, 0], [0, 0, 0], 1, true)
    } else {
      b.add(pillow(1.1, 0.55, 0.12, 6, 4), '#ffe14d', [0, 5.4, 0], [0, 0, 0.2], 1, true)
      b.add(star(0.35), '#ff5f8f', [0, 5.4, 0.2], [0, 0, 0.2], 1, true)
    }
  })
export const needleGeo = () =>
  keep('needle', (b) => {
    b.add(torus(3.4, 0.5, 8, 36), '#e6edf7', [0, 4.6, 0], [0, 0, 0], [0.8, 1.25, 1])
    b.add(cone(0.8, 13, 8), '#e6edf7', [0, 15, 0])
    for (let i = 0; i < 5; i++) b.add(torus(0.7, 0.1, 5, 14), '#ff7be0', [0, 10 + i * 0.7, 0], [PI / 2 + 0.2, 0, 0], 1, true)
  })

/** Yumurta kabuğu yarısı; iki yarı kapalıyken tam yumurta olur */
export function eggShell(top: boolean, c1: string, c2: string) {
  return keep(['egg', top, c1, c2].join(), (b) => {
    const cut = PI * 0.46
    const g = new THREE.SphereGeometry(1, 28, 10, 0, PI * 2, top ? 0 : cut, top ? cut : PI - cut)
    const p = g.attributes.position
    const row = top ? 10 : 0
    for (let j = 0; j <= 10; j++)
      for (let i = 0; i <= 28; i++) {
        const k = j * 29 + i
        let y = p.getY(k)
        const t = 1 - 0.2 * y
        if (j === row) y += i % 4 < 2 ? 0.1 : -0.1
        p.setXYZ(k, p.getX(k) * t, y * 1.32, p.getZ(k) * t)
      }
    g.computeVertexNormals()
    b.add(g, c1)
    const at = (a: number, y: number) => {
      const q = Math.sqrt(1 - y * y) * (1 - 0.2 * y) * 1.0
      return [Math.cos(a) * q, y * 1.32, Math.sin(a) * q] as [number, number, number]
    }
    if (top) {
      for (let i = 0; i < 16; i++) b.add(G.pillow(0.15, 0.08, 0.05, 2.4, 3), c2, at((i / 16) * PI * 2, 0.42 + (i % 2) * 0.12), [0, PI / 2 - (i / 16) * PI * 2, i % 2 ? 0.6 : -0.6])
      for (let i = 0; i < 5; i++) b.add(G.ball(0.11, 3), c2, at((i / 5) * PI * 2, 0.82))
    } else {
      for (let i = 0; i < 16; i++) b.add(G.pillow(0.15, 0.08, 0.05, 2.4, 3), c2, at((i / 16) * PI * 2, -0.42 + (i % 2) * 0.12), [0, PI / 2 - (i / 16) * PI * 2, i % 2 ? 0.6 : -0.6])
      for (let i = 0; i < 7; i++) b.add(G.ball(0.13, 3), i % 2 ? c2 : '#ffffff', at((i / 7) * PI * 2, -0.1))
    }
  })
}

/** Kilitli yumurtanın önündeki asma kilit */
export const lockGeo = () =>
  keep('lock', (b) => {
    b.add(box(1.5, 1.25, 0.6), '#ffc32e', [0, 0, 0])
    for (const x of [-0.45, 0.45]) b.add(box(0.24, 0.8, 0.26), '#cfd8e6', [x, 0.95, 0])
    b.add(box(1.14, 0.24, 0.26), '#cfd8e6', [0, 1.4, 0])
    b.add(box(0.26, 0.5, 0.1), '#5a3a10', [0, -0.05, 0.31])
    b.add(box(0.42, 0.26, 0.1), '#5a3a10', [0, 0.16, 0.31])
  })
/** Banka binası */
export const bankGeo = () =>
  keep('bank', (b) => {
    for (let i = 0; i < 3; i++) b.add(box(9.4 - i * 0.7, 0.35, 6.6 - i * 0.7), '#e9e2f2', [0, 0.17 + i * 0.35, 0])
    b.add(box(7.2, 4.4, 4), '#fff4e0', [0, 3.2, -0.6])
    for (let i = 0; i < 4; i++) {
      const x = -3.1 + i * 2.07
      b.add(box(0.75, 3.9, 0.75), '#ffffff', [x, 3, 2])
      b.add(box(1.05, 0.35, 1.05), '#ffc32e', [x, 1.2, 2])
      b.add(box(1.05, 0.35, 1.05), '#ffc32e', [x, 5, 2])
    }
    b.add(box(8.4, 0.7, 6), '#3fae74', [0, 5.55, 0])
    for (let i = 0; i < 4; i++) b.add(box(7.4 - i * 1.7, 0.55, 5.6 - i * 0.5), i % 2 ? '#4fc487' : '#3fae74', [0, 6.15 + i * 0.55, 0])
    b.add(box(1.7, 2.6, 0.3), '#6b4526', [0, 2.3, 1.45])
    addButton(b, '#ffd23f', '#a86a00', [0, 6.6, 3], [PI / 2, 0, 0], 1)
    for (const x of [-2.1, 2.1]) b.add(box(1, 1.3, 0.2), '#7fe3ff', [x, 3.2, 1.45], [0, 0, 0], 1, true)
  })

/** Duvarlardaki evler: ön yüz +z, taban y=0. `v` biçimi, renkler temadan bağımsız */
export const HOUSE_KINDS = 4
export const houseGeo = (v: number) =>
  keep('house' + v, (b) => {
    const wall = ['#fff0d2', '#ffd9e4', '#d9f0ff', '#e9dcff'][v]
    const roof = ['#e8574f', '#4f8fe0', '#f09a2e', '#8a55d8'][v]
    const trim = '#ffffff'
    const wood = '#7a4b2a'
    const W = [5, 4.4, 6, 4][v]
    const H = [3.6, 5.6, 3.6, 7.2][v]
    const D = 4.4
    const f = D / 2
    b.add(box(W + 0.5, 0.5, D + 0.5), '#b9aec4', [0, 0.25, 0])
    b.add(box(W, H, D), wall, [0, 0.5 + H / 2, 0])
    for (const s of [-1, 1]) b.add(box(0.35, H, 0.35), trim, [s * (W / 2 - 0.05), 0.5 + H / 2, f])
    // basamaklı çatı
    for (let i = 0; i < 4; i++) b.add(box(W + 1 - i * (W / 4.4), 0.6, D + 1 - i * 0.25), roof, [0, 0.8 + H + i * 0.6, 0])
    b.add(box(0.8, 1.9, 0.8), '#a5583e', [W * 0.28, H + 2.6, -0.8])
    b.add(box(1.05, 0.3, 1.05), trim, [W * 0.28, H + 3.6, -0.8])
    // kapı, basamak, tente
    const dx = v === 2 ? -1.6 : 0
    b.add(box(1.5, 2.3, 0.2), trim, [dx, 1.6, f + 0.05])
    b.add(box(1.15, 2, 0.25), wood, [dx, 1.5, f + 0.1])
    b.add(box(0.18, 0.18, 0.2), '#ffd23f', [dx + 0.35, 1.5, f + 0.25])
    b.add(box(1.9, 0.25, 0.9), roof, [dx, 3, f + 0.35])
    // ışıklı pencereler
    const win = (x: number, y: number) => {
      b.add(box(1.15, 1.25, 0.18), trim, [x, y, f + 0.05])
      b.add(box(0.85, 0.95, 0.22), '#ffe58a', [x, y, f + 0.08], [0, 0, 0], 1, true)
      b.add(box(0.1, 0.95, 0.26), trim, [x, y, f + 0.09])
      b.add(box(1.25, 0.35, 0.45), wood, [x, y - 0.8, f + 0.25])
      for (const q of [-0.35, 0, 0.35]) b.add(box(0.26, 0.26, 0.26), ['#ff7fae', '#ffd23f', '#ff8f5a'][Math.round(q * 3 + 1)], [x + q, y - 0.52, f + 0.28])
    }
    if (v === 2) for (const x of [0.4, 2]) win(x, 2.3)
    else if (W > 4.5) for (const x of [-1.7, 1.7]) win(x, 2.3)
    if (H > 5) for (const x of [-1.1, 1.1]) win(x, 4.8)
    if (H > 7) win(0, 6.7)
  })
