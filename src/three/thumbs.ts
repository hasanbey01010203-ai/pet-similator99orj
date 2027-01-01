import { useEffect, useState } from 'react'
import * as THREE from 'three'
import type { Variant } from '../data/types'
import type { DollLook } from '../data/looks'
import { dollFace, dollGeo } from './Doll'
import { blockMat, createPet, glowMat, makeEnv, rainbowTime, setMetalEnv } from './petModel'

/** Envanter/Index ikonları: tek küçük renderer ile bir kez çizilip saklanır */
let R: { gl: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera } | null = null
const done = new Map<string, string>()
const wait = new Map<string, Set<(u: string) => void>>()
let running = false

function init() {
  const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  gl.setSize(144, 144, false)
  const scene = new THREE.Scene()
  scene.environment = makeEnv(gl)
  scene.environmentIntensity = 0.6
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9a8d0', 1.6))
  const d = new THREE.DirectionalLight('#fff4dd', 2.4)
  d.position.set(2, 4, 4)
  scene.add(d)
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20)
  cam.position.set(1.7, 1.75, 4.1)
  cam.lookAt(0, 0.92, 0)
  return { gl, scene, cam }
}
function pump() {
  const first = wait.entries().next()
  if (first.done) {
    running = false
    return
  }
  const [key, subs] = first.value
  wait.delete(key)
  R ??= init()
  const [id, v] = key.split('|')
  const o = createPet(id, v as Variant, false, { aura: false })
  R.scene.add(o)
  const t = rainbowTime.value
  rainbowTime.value = 0
  const env = setMetalEnv(R.scene.environment)
  R.gl.render(R.scene, R.cam)
  rainbowTime.value = t
  setMetalEnv(env)
  const url = R.gl.domElement.toDataURL('image/png')
  R.scene.remove(o)
  done.set(key, url)
  subs.forEach((f) => f(url))
  setTimeout(pump, 0)
}
export function usePetThumb(id: string, v: Variant): string | undefined {
  const key = id + '|' + v
  const [url, setUrl] = useState<{ key: string; url: string } | null>(null)
  useEffect(() => {
    if (done.has(key)) return
    const cb = (u: string) => setUrl({ key, url: u })
    let s = wait.get(key)
    if (!s) wait.set(key, (s = new Set()))
    s.add(cb)
    if (!running) {
      running = true
      setTimeout(pump, 0)
    }
    return () => void s.delete(cb)
  }, [key])
  return done.get(key) ?? (url?.key === key ? url.url : undefined)
}

/** Görünüş panelindeki karakter önizlemesi */
export function useLookThumb(look: DollLook): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const t = setTimeout(() => {
      R ??= init()
      const d = dollGeo(look)
      const root = new THREE.Group()
      const put = (g: { solid?: THREE.BufferGeometry; glow?: THREE.BufferGeometry }, x = 0, y = 0, rz = 0) => {
        for (const [geo, mat] of [[g.solid, blockMat()], [g.glow, glowMat()]] as const) {
          if (!geo) continue
          const m = new THREE.Mesh(geo, mat)
          m.position.set(x, y, 0)
          m.rotation.z = rz
          root.add(m)
        }
      }
      put(d.torso, 0, 0.86)
      if (d.back) put(d.back, 0, 0.86)
      put(d.head, 0, 1.86)
      put(d.arm, 0.6, 1.72, 0.14)
      put(d.arm, -0.6, 1.72, -0.14)
      put(d.leg, 0.23, 0.86)
      put(d.leg, -0.23, 0.86)
      const face = new THREE.Mesh(d.face, dollFace())
      face.position.y = 2.3
      root.add(face)
      root.scale.setScalar(0.62)
      root.position.y = -0.04
      root.rotation.y = 0.12
      R.gl.setSize(384, 384, false)
      R.scene.add(root)
      R.gl.render(R.scene, R.cam)
      setUrl(R.gl.domElement.toDataURL('image/png'))
      R.scene.remove(root)
      R.gl.setSize(144, 144, false)
    }, 30)
    return () => clearTimeout(t)
  }, [look])
  return url
}
