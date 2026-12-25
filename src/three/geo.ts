import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type V3 = [number, number, number]
export interface Built { solid?: THREE.BufferGeometry; glow?: THREE.BufferGeometry }

/** Köşe renkli parçaları tek geometride birleştirir: model başına tek çizim çağrısı */
export class GB {
  private s: THREE.BufferGeometry[] = []
  private g: THREE.BufferGeometry[] = []
  add(geo: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], sc: number | V3 = 1, glow = false) {
    // çokyüzlüler indekssiz gelir; birleştirme için hepsi indeksli olmalı
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      typeof sc === 'number' ? new THREE.Vector3(sc, sc, sc) : new THREE.Vector3(...sc),
    )
    geo.applyMatrix4(m)
    const c = new THREE.Color(color)
    const n = geo.attributes.position.count
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3)
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3))
    ;(glow ? this.g : this.s).push(geo)
    return this
  }
  build(): Built {
    const m = (a: THREE.BufferGeometry[]) => {
      if (!a.length) return undefined
      const r = mergeGeometries(a)!
      a.forEach((x) => x.dispose())
      return r
    }
    return { solid: m(this.s), glow: m(this.g) }
  }
}

/** Yastık biçimi: küp ile küre arası (p-norm). n=2 küre, n büyüdükçe küpe yaklaşır */
export function pillow(hx: number, hy: number, hz: number, n = 3.4, seg = 7): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(2, 2, 2, seg, seg, seg)
  const p = g.attributes.position
  const nor = g.attributes.normal
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    // köşelerde yığılmayı azalt
    v.set(Math.tan(v.x * 0.7), Math.tan(v.y * 0.7), Math.tan(v.z * 0.7))
    const l = Math.pow(Math.abs(v.x) ** n + Math.abs(v.y) ** n + Math.abs(v.z) ** n, 1 / n)
    v.divideScalar(l)
    p.setXYZ(i, v.x * hx, v.y * hy, v.z * hz)
    v.set(
      (Math.sign(v.x) * Math.abs(v.x) ** (n - 1)) / hx,
      (Math.sign(v.y) * Math.abs(v.y) ** (n - 1)) / hy,
      (Math.sign(v.z) * Math.abs(v.z) ** (n - 1)) / hz,
    ).normalize()
    nor.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}
export const ball = (r: number, seg = 5) => pillow(r, r, r, 2, seg)
export const cyl = (rt: number, rb: number, h: number, seg = 14) => new THREE.CylinderGeometry(rt, rb, h, seg)
export const cone = (r: number, h: number, seg = 10) => new THREE.ConeGeometry(r, h, seg)
export const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z)
export const torus = (r: number, t: number, a = 6, b = 18, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc)

/** pillow() yüzeyinin ön tarafına oturan yüz yaması */
export function facePatch(hx: number, hy: number, hz: number, n = 3.4, k = 0.86): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(2 * k, 2 * k, 10, 10)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = Math.pow(Math.max(0.02, 1 - Math.abs(x) ** n - Math.abs(y) ** n), 1 / n)
    p.setXYZ(i, x * hx, y * hy, z * hz + 0.008)
  }
  g.computeVertexNormals()
  return g
}
export function onPillow(d: V3, hx: number, hy: number, hz: number, n = 3.4): V3 {
  const l = Math.pow(Math.abs(d[0]) ** n + Math.abs(d[1]) ** n + Math.abs(d[2]) ** n, 1 / n)
  return [(d[0] / l) * hx, (d[1] / l) * hy, (d[2] / l) * hz]
}

export function star(r: number, depth = 0.3, pts = 5, inner = 0.45): THREE.BufferGeometry {
  const v: number[] = [0, 0, depth * r, 0, 0, -depth * r]
  const n = pts * 2
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 2
    const q = i % 2 ? r * inner : r
    v.push(Math.cos(a) * q, Math.sin(a) * q, 0)
  }
  const idx: number[] = []
  for (let i = 0; i < n; i++) {
    const a = 2 + i
    const b = 2 + ((i + 1) % n)
    idx.push(0, a, b, 1, b, a)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((n + 2) * 2).fill(0.5), 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Dört delikli düğme biçimli coin; yüzü +Y'ye bakar */
export function addButton(b: GB, color: string, dark: string, p: V3, rot: V3, r = 1) {
  const e = new THREE.Euler(...rot)
  const at = (x: number, y: number, z: number): V3 => {
    const v = new THREE.Vector3(x * r, y * r, z * r).applyEuler(e)
    return [v.x + p[0], v.y + p[1], v.z + p[2]]
  }
  b.add(cyl(r, r, r * 0.26, 16), color, p, rot)
  const q = new THREE.Quaternion().setFromEuler(e).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2))
  const tr = new THREE.Euler().setFromQuaternion(q)
  b.add(torus(r * 0.88, r * 0.13, 5, 16), color, at(0, 0.13, 0), [tr.x, tr.y, tr.z])
  for (const [x, z] of [[0.24, 0.24], [-0.24, 0.24], [0.24, -0.24], [-0.24, -0.24]])
    b.add(cyl(r * 0.13, r * 0.13, r * 0.3, 7), dark, at(x, 0.0, z), rot)
}
