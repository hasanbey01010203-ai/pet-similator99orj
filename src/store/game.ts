import { create } from 'zustand'
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware'
import { BOOSTS, INDEX_REWARDS, UPGRADES, upgradeCost, type BoardId, type BoostId, type UpgradeId } from '../data/meta'
import { bestNormalPower, PET_BY_ID, petPower } from '../data/pets'
import type { OwnedPet, Variant } from '../data/types'

export type Quality = 'low' | 'medium' | 'high'
export interface SaveData {
  coins: [number, number, number, number]
  gems: number
  pets: OwnedPet[]
  equipped: string[]
  /** açılmış en yüksek bölge */
  maxZone: number
  world: number
  lastZone: number
  upgrades: Record<UpgradeId, number>
  potions: Record<BoostId, number>
  boosts: Record<BoostId, number>
  codes: string[]
  index: string[]
  secrets: string[]
  settings: {
    sfx: boolean; music: boolean; autoFarm: boolean; delBasic: boolean; delRare: boolean
    board: BoardId; quality: Quality
  }
  stats: { eggs: number; broken: number }
  seenHelp: boolean
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
export const newPet = (d: string, v: Variant = 'normal', s = false): OwnedPet => ({ u: uid(), d, v, s, l: false })

function fresh(): SaveData {
  const starter = newPet('tekir')
  return {
    coins: [300, 0, 0, 0], gems: 50, pets: [starter], equipped: [starter.u], maxZone: 0, world: 0, lastZone: 0,
    upgrades: { slots: 0, damage: 0, speed: 0, magnet: 0, luck: 0, multi: 0, storage: 0 },
    potions: { coin: 1, damage: 0, luck: 1 }, boosts: { coin: 0, damage: 0, luck: 0 },
    codes: [], index: ['tekir'], secrets: [],
    settings: { sfx: true, music: true, autoFarm: false, delBasic: false, delRare: false, board: 'mavi', quality: 'medium' },
    stats: { eggs: 0, broken: 0 }, seenHelp: false,
  }
}

interface Actions {
  earn: (world: number, coins: number, gems: number) => void
  pay: (world: number, coins: number) => boolean
  buyUpgrade: (id: UpgradeId) => boolean
  buyPotion: (id: BoostId) => boolean
  drinkPotion: (id: BoostId) => boolean
  addBoost: (id: BoostId, secs: number) => void
  tickBoosts: (dt: number) => void
  addPets: (pets: OwnedPet[], discovered: string[]) => void
  toggleEquip: (u: string) => boolean
  equipBest: () => void
  unequipAll: () => void
  toggleLock: (u: string) => void
  deletePets: (us: string[]) => void
  fuse: (d: string, from: Variant, shiny: boolean) => OwnedPet | null
  setSetting: <K extends keyof SaveData['settings']>(k: K, v: SaveData['settings'][K]) => void
  reset: () => void
}
export type GameState = SaveData & Actions

// ---- LocalStorage: durum her değiştiğinde yazılır, ama art arda gelen değişiklikler tek yazmada toplanır
let pending: { name: string; value: StorageValue<SaveData> } | null = null
let timer: ReturnType<typeof setTimeout> | null = null
export function flushSave() {
  if (timer) clearTimeout(timer)
  timer = null
  if (!pending) return
  try {
    localStorage.setItem(pending.name, JSON.stringify(pending.value))
  } catch {
    /* depolama kapalıysa oyun kayıtsız sürer */
  }
  pending = null
}
const storage: PersistStorage<SaveData> = {
  getItem: (name) => {
    try {
      const s = localStorage.getItem(name)
      return s ? JSON.parse(s) : null
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    pending = { name, value }
    timer ??= setTimeout(flushSave, 300)
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      /* yok say */
    }
  },
}
addEventListener('pagehide', flushSave)
document.addEventListener('visibilitychange', () => document.hidden && flushSave())

export const indexBonus = (n: number) =>
  INDEX_REWARDS.reduce((a, r) => (n >= r.need ? { slots: a.slots + (r.slots ?? 0), luck: a.luck + (r.luck ?? 0) } : a), { slots: 0, luck: 0 })
export const maxEquip = (s: SaveData) => Math.min(15, 4 + s.upgrades.slots + indexBonus(s.index.length).slots)
export const maxPets = (s: SaveData) => 200 + s.upgrades.storage * 100
export const luckMult = (s: SaveData) =>
  (1 + s.upgrades.luck * 0.1 + indexBonus(s.index.length).luck) * (s.boosts.luck > 0 ? BOOSTS.luck.mult : 1)
export const damageMult = (s: SaveData) => (1 + s.upgrades.damage * 0.2) * (s.boosts.damage > 0 ? BOOSTS.damage.mult : 1)
export const coinMult = (s: SaveData) => (s.boosts.coin > 0 ? BOOSTS.coin.mult : 1)
export function teamPower(s: SaveData): number {
  const best = bestNormalPower(s.pets)
  const eq = new Set(s.equipped)
  return s.pets.reduce((a, p) => (eq.has(p.u) ? a + petPower(p, best) : a), 0) * damageMult(s)
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...fresh(),
      earn: (world, c, g) =>
        set((s) => {
          const coins = [...s.coins] as SaveData['coins']
          coins[world] += c
          return { coins, gems: s.gems + g }
        }),
      pay: (world, c) => {
        const s = get()
        if (s.coins[world] < c) return false
        const coins = [...s.coins] as SaveData['coins']
        coins[world] -= c
        set({ coins })
        return true
      },
      buyUpgrade: (id) => {
        const s = get()
        const u = UPGRADES.find((x) => x.id === id)!
        const lvl = s.upgrades[id]
        const cost = upgradeCost(u, lvl)
        if (lvl >= u.max || s.gems < cost) return false
        set({ gems: s.gems - cost, upgrades: { ...s.upgrades, [id]: lvl + 1 } })
        return true
      },
      buyPotion: (id) => {
        const s = get()
        if (s.gems < BOOSTS[id].cost) return false
        set({ gems: s.gems - BOOSTS[id].cost, potions: { ...s.potions, [id]: s.potions[id] + 1 } })
        return true
      },
      drinkPotion: (id) => {
        const s = get()
        if (s.potions[id] < 1) return false
        set({ potions: { ...s.potions, [id]: s.potions[id] - 1 }, boosts: { ...s.boosts, [id]: s.boosts[id] + BOOSTS[id].secs } })
        return true
      },
      addBoost: (id, secs) => set((s) => ({ boosts: { ...s.boosts, [id]: s.boosts[id] + secs } })),
      tickBoosts: (dt) => {
        const b = get().boosts
        if (b.coin <= 0 && b.damage <= 0 && b.luck <= 0) return
        set({ boosts: { coin: Math.max(0, b.coin - dt), damage: Math.max(0, b.damage - dt), luck: Math.max(0, b.luck - dt) } })
      },
      addPets: (pets, discovered) =>
        set((s) => {
          const news = [...new Set(discovered)].filter((d) => !s.index.includes(d))
          return { pets: [...s.pets, ...pets], index: news.length ? [...s.index, ...news] : s.index }
        }),
      toggleEquip: (u) => {
        const s = get()
        if (s.equipped.includes(u)) {
          set({ equipped: s.equipped.filter((x) => x !== u) })
          return true
        }
        if (s.equipped.length >= maxEquip(s)) return false
        set({ equipped: [...s.equipped, u] })
        return true
      },
      equipBest: () => {
        const s = get()
        const best = bestNormalPower(s.pets)
        const equipped = [...s.pets].sort((a, b) => petPower(b, best) - petPower(a, best)).slice(0, maxEquip(s)).map((p) => p.u)
        set({ equipped })
      },
      unequipAll: () => set({ equipped: [] }),
      toggleLock: (u) => set((s) => ({ pets: s.pets.map((p) => (p.u === u ? { ...p, l: !p.l } : p)) })),
      deletePets: (us) =>
        set((s) => {
          const kill = new Set(us)
          const pets = s.pets.filter((p) => p.l || !kill.has(p.u))
          const alive = new Set(pets.map((p) => p.u))
          return { pets, equipped: s.equipped.filter((u) => alive.has(u)) }
        }),
      fuse: (d, from, shiny) => {
        const s = get()
        // önce takılı olmayanlar harcanır
        const group = s.pets
          .filter((p) => p.d === d && p.v === from && p.s === shiny && !p.l)
          .sort((a, b) => Number(s.equipped.includes(a.u)) - Number(s.equipped.includes(b.u)))
          .slice(0, 5)
        if (group.length < 5 || from === 'rainbow') return null
        const used = new Set(group.map((p) => p.u))
        const made = newPet(d, from === 'normal' ? 'golden' : 'rainbow', shiny)
        set({ pets: [...s.pets.filter((p) => !used.has(p.u)), made], equipped: s.equipped.filter((u) => !used.has(u)) })
        return made
      },
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
      reset: () => {
        set(fresh())
        flushSave()
      },
    }),
    {
      name: 'yumakya-save-v1',
      storage,
      version: 1,
      partialize: (s): SaveData => ({
        coins: s.coins, gems: s.gems, pets: s.pets, equipped: s.equipped, maxZone: s.maxZone, world: s.world, lastZone: s.lastZone,
        upgrades: s.upgrades, potions: s.potions, boosts: s.boosts, codes: s.codes, index: s.index, secrets: s.secrets,
        settings: s.settings, stats: s.stats, seenHelp: s.seenHelp,
      }),
      merge: (saved, cur) => {
        const p = (saved ?? {}) as Partial<SaveData>
        const pets = (p.pets ?? cur.pets).filter((x) => PET_BY_ID[x.d])
        return {
          ...cur, ...p, pets,
          upgrades: { ...cur.upgrades, ...p.upgrades }, potions: { ...cur.potions, ...p.potions },
          boosts: { ...cur.boosts, ...p.boosts }, settings: { ...cur.settings, ...p.settings }, stats: { ...cur.stats, ...p.stats },
        }
      },
    },
  ),
)
