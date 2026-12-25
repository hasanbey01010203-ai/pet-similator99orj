import { useEffect, useState } from 'react'
import * as THREE from 'three'
import type { Variant } from '../data/types'
import { createPet, makeEnv, rainbowTime, setMetalEnv } from './petModel'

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
