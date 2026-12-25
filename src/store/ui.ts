import { create } from 'zustand'
import type { OwnedPet } from '../data/types'
import type { Interact } from '../game/layout'

export type PanelId = 'pets' | 'teleport' | 'upgrades' | 'index' | 'boosts' | 'codes' | 'settings' | 'golden' | 'rainbow' | 'bank' | 'menu' | 'admin' | 'quests' | 'gifts' | 'wheel' | 'ach' | 'look' | 'rebirth' | 'tower' | 'race' | 'npc'
export interface HatchResult { pet: OwnedPet; isNew: boolean; deleted: boolean }
export interface Toast { id: number; text: string; kind: 'good' | 'bad' | 'info' }
interface UI {
  panel: PanelId | null
  /** menüden açılan panel kapanınca menüye döner */
  from: PanelId | null
  npc: number
  /** Coşku: 0-1 dolum ve kalan saniye */
  rage: number
  rageT: number
  event: { name: string; note: string; left: number } | null
  race: { t: number; i: number; n: number } | null
  tower: { floor: number; left: number } | null
  /** alınabilir hediye/ödül var */
  badges: Partial<Record<PanelId, number>>
  nearby: Interact | null
  hatch: { key: number; eggId: string; results: HatchResult[]; fast: boolean } | null
  hatchPhase: 'shake' | 'reveal'
  autoHatch: { eggId: string; count: number } | null
  toasts: Toast[]
  banner: { key: number; title: string; sub: string } | null
  zone: number
  plaza: boolean
  inSecret: number | null
  secretProgress: number
  board: boolean
  riding: string | null
  fly: boolean
  hints: boolean
  help: boolean
  otherTab: boolean
}
export const useUI = create<UI>(() => ({
  panel: null, from: null, npc: 0, rage: 0, rageT: 0, event: null, race: null, tower: null, badges: {}, nearby: null, hatch: null, hatchPhase: 'shake', autoHatch: null, toasts: [], banner: null, zone: 0, plaza: false,
  inSecret: null, secretProgress: 0, board: false, riding: null, fly: false, hints: false, help: false, otherTab: false,
}))
let tid = 0
export function toast(text: string, kind: Toast['kind'] = 'info') {
  const id = ++tid
  useUI.setState((s) => ({ toasts: [...s.toasts.filter((t) => t.text !== text).slice(-3), { id, text, kind }] }))
  setTimeout(() => useUI.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3400)
}
export const setPanel = (panel: PanelId | null) => useUI.setState({ panel, from: null })
export const openFromMenu = (panel: PanelId) => useUI.setState({ panel, from: 'menu' })
export const backPanel = () => useUI.setState((s) => ({ panel: s.from, from: null }))
