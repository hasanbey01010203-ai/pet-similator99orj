import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { initAudio } from '../audio/sfx'
import { ZONES, type Theme } from '../data/worlds'
import { stopAuto } from '../game/actions'
import { pick, tick } from '../game/systems'
import { rt } from '../game/runtime'
import { useGame } from '../store/game'
import { useUI } from '../store/ui'
import { BreakablesView, LootView, PetsView, Player } from './Actors'
import { Ambient, Clouds, EventsView, Guide, RaceView } from './Extras'
import { HatchView } from './Hatch'
import { drawOverlay } from './overlay'
import { makeEnv, rainbowTime, setMetalEnv } from './petModel'
import { WorldView } from './World'

const SECRET_THEME: Partial<Theme>[] = [
  { top: '#2a1f4a', bottom: '#6b4a8f', sunI: 1.4, hemiI: 1.5, hemi: '#ffcfa8' },
  { top: '#5aa8ff', bottom: '#fff0fb' },
  { top: '#020806', bottom: '#0d3a28', sunI: 0.9, hemiI: 1.4, hemi: '#8affc0', sea: '#020a08' },
  { top: '#020008', bottom: '#3a1470', sunI: 1.5, hemiI: 1.5, sea: '#07021a' },
]
function Atmosphere() {
  const { scene, gl } = useThree()
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const sky = useRef<THREE.Mesh>(null)
  const sea = useRef<THREE.Mesh>(null)
  const quality = useGame((s) => s.settings.quality)
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
        uniforms: { top: { value: new THREE.Color('#4fb4ff') }, bot: { value: new THREE.Color('#d9f4ff') }, stars: { value: 0 }, t: { value: 0 } },
        vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 p; uniform vec3 top, bot; uniform float stars, t;
          float h(vec3 q){ return fract(sin(dot(q, vec3(12.98,78.23,37.71)))*43758.54); }
          void main(){
            float y = smoothstep(-.08,.62,p.y);
            vec3 c = mix(bot, top, y);
            vec3 q = p*34.; vec3 i = floor(q); vec3 f = fract(q)-.5; float r = h(i);
            float s = step(.93,r)*smoothstep(.24,.02,length(f+(vec3(h(i+1.),h(i+2.),h(i+3.))-.5)*.5))*(.65+.35*sin(t*2.+r*90.));
            c += stars*s*smoothstep(-.05,.3,p.y);
            gl_FragColor = vec4(c,1.);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
  useLayoutEffect(() => {
    const env = makeEnv(gl)
    scene.environment = env
    scene.environmentIntensity = 0.3
    setMetalEnv(env)
    scene.fog = new THREE.Fog('#d9f4ff', 60, 190)
    return () => {
      env.dispose()
      scene.environment = null
      setMetalEnv(null)
    }
  }, [scene, gl])
  const tmp = useMemo(() => new THREE.Color(), [])
  const first = useRef(true)
  useFrame(({ camera }, dt) => {
    const ui = useUI.getState()
    const th: Theme = { ...ZONES[ui.zone].theme, ...(ui.inSecret !== null ? SECRET_THEME[ui.inSecret] : null) }
    const k = first.current ? 1 : Math.min(1, dt * 2.2)
    first.current = false
    const u = mat.uniforms
    u.top.value.lerp(tmp.set(th.top), k)
    u.bot.value.lerp(tmp.set(th.bottom), k)
    u.stars.value += ((th.stars ? 1 : 0) - u.stars.value) * k
    u.t.value = rt.t
    ;(scene.fog as THREE.Fog).color.copy(u.bot.value)
    const s = sun.current!
    s.color.lerp(tmp.set(th.sun), k)
    s.intensity += (th.sunI * 0.86 - s.intensity) * k
    s.position.set(rt.pos.x + 22, rt.pos.y + 46, rt.pos.z + 20)
    s.target.position.copy(rt.pos)
    s.target.updateMatrixWorld()
    hemi.current!.color.lerp(tmp.set(th.hemi), k)
    hemi.current!.intensity += (th.hemiI * 0.62 - hemi.current!.intensity) * k
    sky.current!.position.copy(camera.position)
    const sm = sea.current!
    sm.position.set(rt.pos.x, -9, rt.pos.z)
    ;(sm.material as THREE.MeshStandardMaterial).color.lerp(tmp.set(th.sea), k)
    rainbowTime.value = rt.t
  })
  const map = quality === 'high' ? 2048 : 1024
  return (
    <>
      <mesh ref={sky} material={mat} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[100, 24, 16]} />
      </mesh>
      <mesh ref={sea} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[700, 700]} />
        <meshStandardMaterial roughness={0.9} color="#6cc7f2" />
      </mesh>
      <hemisphereLight ref={hemi} args={['#ffffff', '#9a86b8', 1.3]} />
      <directionalLight key={map} ref={sun} castShadow={quality !== 'low'} shadow-mapSize={[map, map]} shadow-bias={-0.0006} shadow-normalBias={0.06}>
        <orthographicCamera attach="shadow-camera" args={[-38, 38, 38, -38, 1, 120]} />
      </directionalLight>
    </>
  )
}

function Loop({ overlay }: { overlay: React.RefObject<HTMLCanvasElement | null> }) {
  const cam = useThree((s) => s.camera)
  // Hud kendi kamerasını varsayılan yapabildiği için oyun kamerası sabit tutulur
  const main = useRef(cam)
  useFrame((_, dt) => {
    if (rt.world < 0) return
    tick(main.current, dt)
    const cv = overlay.current
    if (!cv) return
    const W = cv.clientWidth
    const H = cv.clientHeight
    const r = Math.min(devicePixelRatio, 2)
    if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) {
      cv.width = Math.round(W * r)
      cv.height = Math.round(H * r)
    }
    const c = cv.getContext('2d')!
    c.setTransform(r, 0, 0, r, 0, 0)
    main.current.updateMatrixWorld()
    drawOverlay(c, main.current, W, H, Math.min(dt, 0.05))
  })
  return null
}

/** Fare/dokunma: sürükleyince kamera döner, kısa tıklama nesneye saldırır */
function Pointer() {
  const { gl, camera } = useThree()
  useEffect(() => {
    const el = gl.domElement
    const ptr = new Map<number, { x: number; y: number; moved: number; btn: number }>()
    const ray = new THREE.Raycaster()
    let pinch = 0
    const down = (e: PointerEvent) => {
      initAudio()
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0, btn: e.button })
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* işaretçi çoktan bırakılmış olabilir */
      }
      ;(document.activeElement as HTMLElement | null)?.blur?.()
    }
    const move = (e: PointerEvent) => {
      const p = ptr.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      p.moved += Math.abs(dx) + Math.abs(dy)
      if (ptr.size === 2) {
        const [a, b] = [...ptr.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch) zoom((pinch - d) * 0.05)
        pinch = d
        return
      }
      if (p.moved < 6) return
      rt.cam.yaw -= dx * 0.0058
      rt.cam.pitch = THREE.MathUtils.clamp(rt.cam.pitch + dy * 0.0045, -0.12, 1.35)
    }
    const up = (e: PointerEvent) => {
      const p = ptr.get(e.pointerId)
      ptr.delete(e.pointerId)
      pinch = 0
      if (!p || p.moved >= 6 || p.btn !== 0 || e.type === 'pointercancel') return
      const r = el.getBoundingClientRect()
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1), camera)
      if (useUI.getState().hatch) rt.skip = true
      else pick(ray.ray)
    }
    const zoom = (d: number) => (rt.cam.dist = THREE.MathUtils.clamp(rt.cam.dist + d, 5, 34))
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom(Math.sign(e.deltaY) * 1.6)
    }
    const ctx = (e: Event) => e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('contextmenu', ctx)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('contextmenu', ctx)
    }
  }, [gl, camera])
  return null
}

export function Scene() {
  const world = useGame((s) => s.world)
  const quality = useGame((s) => s.settings.quality)
  const overlay = useRef<HTMLCanvasElement>(null)
  useEffect(() => () => stopAuto(), [])
  return (
    <div className="absolute inset-0">
      <Canvas
        key={quality === 'low' ? 'low' : 'std'}
        shadows={quality !== 'low' && { type: THREE.PCFShadowMap }}
        dpr={quality === 'low' ? 1 : quality === 'medium' ? [1, 1.5] : [1, 2]}
        camera={{ fov: 58, near: 0.2, far: 420, position: [0, 10, 52] }}
        gl={{ antialias: quality !== 'low', toneMapping: THREE.NoToneMapping, powerPreference: 'high-performance' }}
        style={{ touchAction: 'none' }}
      >
        <Loop overlay={overlay} />
        <Atmosphere />
        <Pointer />
        <WorldView key={world} world={world} />
        <BreakablesView key={'b' + world} world={world} />
        <LootView key={'l' + world} world={world} />
        <Player />
        <PetsView />
        <EventsView />
        <RaceView />
        <Guide />
        <Clouds />
        {quality !== 'low' && <Ambient />}
        <HatchView />
      </Canvas>
      <canvas ref={overlay} className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  )
}
