import { create } from 'zustand'
import type { OwnedPet } from '../data/types'
import type { Interact } from '../game/layout'

export type PanelId = 'pets' | 'teleport' | 'upgrades' | 'index' | 'boosts' | 'codes' | 'settings' | 'golden' | 'rainbow' | 'bank' | 'menu' | 'admin'
export interface HatchResult { pet: OwnedPet; isNew: boolean; deleted: boolean }
export interface Toast { id: number; text: string; kind: 'good' | 'bad' | 'info' }
interface UI {
  panel: PanelId | null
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
}
export const useUI = create<UI>(() => ({
  panel: null, nearby: null, hatch: null, hatchPhase: 'shake', autoHatch: null, toasts: [], banner: null, zone: 0, plaza: false,
  inSecret: null, secretProgress: 0, board: false, riding: null, fly: false, hints: false, help: false,
}))
let tid = 0
export function toast(text: string, kind: Toast['kind'] = 'info') {
  const id = ++tid
  useUI.setState((s) => ({ toasts: [...s.toasts.filter((t) => t.text !== text).slice(-3), { id, text, kind }] }))
  setTimeout(() => useUI.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3400)
}
export const setPanel = (panel: PanelId | null) => useUI.setState({ panel })
