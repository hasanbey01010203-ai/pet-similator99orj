import { sfx } from '../audio/sfx'
import { WORLDS } from '../data/worlds'
import { useGame } from '../store/game'
import { toast, useUI } from '../store/ui'
import { banner, stopAuto, toggleBoard, toggleFly } from './actions'
import { ZL } from './layout'
import { give, rewardText } from './progress'
import { burst, rt } from './runtime'

const path = (w: number): [number, number][] => {
  const n = WORLDS[w].zones.length
  const out: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const cz = -i * ZL
    out.push([i % 2 ? 9 : -8, cz + 12], [i % 2 ? -6 : 10, cz - 14])
    if (i < n - 1) out.push([0, cz - ZL / 2])
  }
  for (let i = n - 1; i >= 0; i--) {
    const cz = -i * ZL
    out.push([20, cz - 4])
    if (i) out.push([0, cz + ZL / 2])
  }
  out.push([0, 30])
  return out
}
export const RACES = WORLDS.map((w) => path(w.id))
const START: [number, number] = [0, 34]
export const RACE_LEN = RACES.map((p) => p.reduce((a, [x, z], i) => a + Math.hypot(x - (p[i - 1] ?? START)[0], z - (p[i - 1] ?? START)[1]), 0))
/** 3 altın, 2 gümüş, 1 bronz */
export const raceMedal = (w: number, t: number) => (RACE_LEN[w] / t >= 25 ? 3 : RACE_LEN[w] / t >= 19 ? 2 : 1)
export const medalTime = (w: number, m: 2 | 3) => RACE_LEN[w] / (m === 3 ? 25 : 19)
export const MEDAL = ['', 'Bronz', 'Gümüş', 'Altın']
export const MEDAL_C = ['', '#d98a4e', '#d5dbe6', '#ffd23f']
/** Pist dünyanın bütün bölgelerinden geçer */
export const raceOpen = (w: number, maxZone: number) => maxZone >= WORLDS[w].zones.at(-1)!

export function startRace() {
  if (!raceOpen(rt.world, useGame.getState().maxZone) || rt.tower) return
  stopAuto()
  useUI.setState({ panel: null })
  toggleFly(false)
  if (!rt.board) toggleBoard()
  rt.pos.set(START[0], 0, START[1])
  rt.velY = 0
  rt.speed = 0
  rt.yaw = Math.PI
  rt.cam.yaw = 0
  rt.race = { rings: RACES[rt.world], i: 0, t: 0, wait: 2.4 }
  banner('Hazır ol!', 'Halkaların içinden geç')
}
export function endRace(msg?: string) {
  if (!rt.race) return
  rt.race = null
  useUI.setState({ race: null })
  if (msg) toast(msg)
}
export function updateRace(dt: number) {
  const r = rt.race
  if (!r) return
  if (r.wait > 0) {
    r.wait -= dt
    if (r.wait <= 0) {
      banner('BAŞLA!', '')
      sfx.unlock()
    }
  } else r.t += dt
  if (!rt.board) return endRace('Hoverboarddan indin, yarış bitti')
  if (r.t > 150) return endRace('Süre doldu')
  const [x, z] = r.rings[r.i]
  if (Math.hypot(rt.pos.x - x, rt.pos.z - z) < 5.2) {
    r.i++
    sfx.gem()
    burst(x, 2, z, 10, ['#ffe14d', '#ffffff', '#4fc3ff'], 8, 0.3)
    if (r.i >= r.rings.length) return finish(r.t)
  }
  const ui = useUI.getState().race
  if (!ui || Math.abs(ui.t - r.t) > 0.09 || ui.i !== r.i) useUI.setState({ race: { t: r.t, i: r.i, n: r.rings.length } })
}
function finish(t: number) {
  const w = rt.world
  const g = useGame.getState()
  const m = raceMedal(w, t)
  const best = g.races[w]
  const races = [...g.races] as typeof g.races
  const firstMedal = !best || raceMedal(w, best) < m
  if (!best || t < best) races[w] = t
  useGame.setState({ races })
  g.count('races')
  const rw = { gems: (firstMedal ? 60 : 12) * m, coins: m, ticket: firstMedal && m === 3 ? 2 : 0 }
  endRace()
  give(rw)
  banner(`${t.toFixed(1)} sn`, `${MEDAL[m]} madalya${!best || t < best ? ', yeni rekor!' : ''}`)
  toast(`Kazandın: ${rewardText(g, rw)}`, 'good')
  sfx.fanfare(m - 1)
}
