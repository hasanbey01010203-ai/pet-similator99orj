import { EGG_BY_ID } from '../data/eggs'
import { WORLDS, zoneCost, zoneCurrency, ZONES } from '../data/worlds'
import { useGame, type SaveData } from '../store/game'
import { useUI } from '../store/ui'
import { bossPos, BANK_POS, eggPos, LAYOUTS, npcPos, RACE_POS, TOWER_POS, WHEEL_POS, zoneCz } from './layout'
import { mainStep } from './progress'
import { rt } from './runtime'

type P = [number, number, number] | null
const at = ([x, z]: [number, number]): P => [x, 0, z]
/** Parasının yettiği en ileri bölge yumurtası */
export function bestEgg(s: SaveData): number | null {
  for (let z = s.maxZone; z >= 0; z--) if (s.coins[ZONES[z].world] >= EGG_BY_ID['z' + z].cost) return z
  return null
}
const nearestBreak = (): P => {
  let best: P = null
  let bd = Infinity
  for (const b of rt.breakables) {
    const d = Math.hypot(b.x - rt.pos.x, b.z - rt.pos.z)
    if (b.alive && !b.boss && !b.special && d < bd) {
      bd = d
      best = [b.x, 0, b.z]
    }
  }
  return best
}
/** Sıradaki ana görevin dünyadaki yeri; başka dünyadaysa ya da yeri yoksa null */
export function goalPos(): P {
  const s = useGame.getState()
  const ui = useUI.getState()
  const m = mainStep(s)
  if (!m || rt.world < 0 || rt.race || rt.tower || ui.inSecret !== null || !s.pets.length) return null
  const w = rt.world
  const here = ZONES[Math.min(m.zone, s.maxZone)].world === w
  switch (m.goal) {
    case 'break': return s.main.i === 0 ? nearestBreak() : null
    case 'egg': {
      const z = bestEgg(s)
      return z === null ? nearestBreak() : eggPos(z)
    }
    case 'upgrade': return w === 0 ? [-27, 0, 34] : null
    case 'golden': return m.key === 'rainbow' ? (w === 1 ? [22, 0, 22] : null) : w === 0 ? [22, 0, 22] : null
    case 'npc': return here ? at(npcPos(m.zone)) : null
    case 'gate': {
      const z = m.need
      if (z > s.maxZone + 1 || s.coins[zoneCurrency(z)] < zoneCost(z)) return null
      const from = z - 1
      if (ZONES[from].world !== w) return null
      return [0, 0, zoneCz(from) - (ZONES[z].world === w ? 45 : 40)]
    }
    case 'boss': return here && m.zone <= s.maxZone ? at(bossPos(m.zone)) : null
    case 'star': {
      const o = LAYOUTS[w].stars.filter((x) => !s.stars.includes(x.id) && +x.id.split('-')[0] <= s.maxZone).sort((a, b) => Math.hypot(a.x - rt.pos.x, a.z - rt.pos.z) - Math.hypot(b.x - rt.pos.x, b.z - rt.pos.z))[0]
      return o ? [o.x, 0, o.z] : null
    }
    case 'wheel': return at(WHEEL_POS)
    case 'tower': return at(TOWER_POS)
    case 'bank': return at(BANK_POS)
    case 'race': return w === 0 || s.maxZone >= WORLDS[w].zones.at(-1)! ? at(RACE_POS) : null
    case 'rebirth': return w === 3 ? [-25, 5.2, zoneCz(11) - 28] : null
    default: return null
  }
}
