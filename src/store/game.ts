import { create } from 'zustand'
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware'
import { BOARDS, BANK_MAX, BANK_OFFLINE, bankCost, bankRate, BOOSTS, vaultSize, INDEX_REWARDS, REBIRTH, UPGRADES, upgradeCost, type BoardId, type BoostId, type UpgradeId } from '../data/meta'
import { bestNormalPower, PET_BY_ID, petPower } from '../data/pets'
import { DEFAULT_LOOK, type DollLook } from '../data/looks'
import { MAIN } from '../data/quests'
import type { OwnedPet, Variant } from '../data/types'
import { WORLDS, ZONES } from '../data/worlds'
import { zoneScale } from '../data/pets'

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
    sfx: boolean; music: boolean; autoFarm: boolean; delBasic: boolean; delRare: boolean; autoBest: boolean
    board: BoardId; quality: Quality
  }
  /** görev ve başarı sayaçları (bkz. data/quests.ts) */
  stats: Record<string, number>
  seenHelp: boolean
  bank: { coins: [number, number, number, number]; level: number; at: number }
  /** bankadaki pet kasası */
  vault: OwnedPet[]
  admin: Admin
  stars: string[]
  /** ana görev: sıradaki adım ve adım başladığındaki sayaç */
  main: { i: number; from: number }
  /** kasabalı başına: biten görev sayısı, sürenin başlangıç sayacı, görev alındı mı */
  npc: Record<number, { i: number; from: number; on: boolean }>
  daily: { day: string; streak: number; last: string; ids: string[]; from: Record<string, number>; done: string[]; secs: number; gifts: number }
  ach: Record<string, number>
  starGifts: number
  rebirth: number
  /** pist başına en iyi süre (sn), 0 = hiç bitirilmedi */
  races: [number, number, number, number]
  tower: number
  tickets: number
  wheelAt: number
  look: DollLook
  looks: string[]
}
/** Özel kodla açılan admin modu; `on` kapalıyken hiçbir çarpan işlemez */
export interface Admin { on: boolean; speed: number; damage: number; luck: number; coin: number; free: boolean; walls: boolean; slots: boolean }
const NO_ADMIN: Admin = { on: false, speed: 1, damage: 1, luck: 1, coin: 1, free: false, walls: false, slots: false }
export const adm = (s: SaveData) => (s.admin.on ? s.admin : NO_ADMIN)
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
export const newPet = (d: string, v: Variant = 'normal', s = false): OwnedPet => ({ u: uid(), d, v, s, l: false })

/** Görevlerden önceki kayıtlar için: açık bölgenin ilk adımı */
const oldStep = (maxZone: number) => (maxZone === 0 ? 0 : MAIN.findIndex((m) => m.key === 'zone' && m.need === maxZone) + 1)

function fresh(): SaveData {
  return {
    coins: [100, 0, 0, 0], gems: 50, pets: [], equipped: [], maxZone: 0, world: 0, lastZone: 0,
    upgrades: { slots: 0, damage: 0, speed: 0, magnet: 0, luck: 0, multi: 0, storage: 0 },
    potions: { coin: 1, damage: 0, luck: 1 }, boosts: { coin: 0, damage: 0, luck: 0 },
    codes: [], index: [], secrets: [],
    settings: { sfx: true, music: true, autoFarm: true, delBasic: false, delRare: false, autoBest: true, board: 'mavi', quality: 'medium' },
    stats: { eggs: 0, broken: 0 }, seenHelp: false,
    stars: [], main: { i: 0, from: 0 }, npc: {}, daily: { day: '', streak: 0, last: '', ids: [], from: {}, done: [], secs: 0, gifts: 0 }, ach: {}, starGifts: 0,
    rebirth: 0, races: [0, 0, 0, 0], tower: 0, tickets: 0, wheelAt: 0, look: { ...DEFAULT_LOOK }, looks: [],
    bank: { coins: [0, 0, 0, 0], level: 0, at: Date.now() }, vault: [], admin: { ...NO_ADMIN },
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
  bankMove: (world: number, frac: number, dir: 'in' | 'out') => number
  bankUpgrade: () => boolean
  /** Geçen her tam dakika için faiz işler; dünya başına kazancı döndürür */
  bankTick: () => { earned: number[]; minutes: number } | null
  vaultIn: (us: string[]) => number
  vaultOut: (us: string[]) => number
  setAdmin: (a: Partial<Admin>) => void
  setSetting: <K extends keyof SaveData['settings']>(k: K, v: SaveData['settings'][K]) => void
  /** sayaç artırır */
  count: (k: string, n?: number) => void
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
    if (frozen) return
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
/** Aynı kayıt başka sekmede açılırsa bu sekme yazmayı bırakır; iki sekme birbirinin üstüne yazmaz */
let frozen = false
export function freezeSave() {
  frozen = true
  pending = null
}
addEventListener('pagehide', flushSave)
document.addEventListener('visibilitychange', () => document.hidden && flushSave())

export const indexBonus = (n: number) =>
  INDEX_REWARDS.reduce((a, r) => (n >= r.need ? { slots: a.slots + (r.slots ?? 0), luck: a.luck + (r.luck ?? 0) } : a), { slots: 0, luck: 0 })
export const maxEquip = (s: SaveData) => (adm(s).slots ? 25 : Math.min(18, 4 + s.upgrades.slots + indexBonus(s.index.length).slots + Math.min(REBIRTH.slots, s.rebirth)))
export const maxPets = (s: SaveData) => (s.admin.on ? 1000 : 200 + s.upgrades.storage * 100)
/** Dakikada en fazla bu kadar faiz işler (dünyadaki en ileri açık bölgenin yumurta fiyatına bağlı) */
export function interestCap(s: SaveData, world: number): number {
  const top = Math.max(...WORLDS[world].zones.filter((z) => z <= s.maxZone), WORLDS[world].zones[0])
  return 100 * zoneScale(top) * (5 + s.bank.level * 5)
}
export const nextInterest = (s: SaveData, world: number) => Math.min(s.bank.coins[world] * bankRate(s.bank.level), interestCap(s, world))
export const luckMult = (s: SaveData) =>
  (1 + s.upgrades.luck * 0.1 + indexBonus(s.index.length).luck + s.rebirth * REBIRTH.luck) * (s.boosts.luck > 0 ? BOOSTS.luck.mult : 1) * adm(s).luck
export const damageMult = (s: SaveData) => (1 + s.upgrades.damage * 0.2) * (1 + s.rebirth * REBIRTH.damage) * (s.boosts.damage > 0 ? BOOSTS.damage.mult : 1) * adm(s).damage
export const coinMult = (s: SaveData) => (1 + s.rebirth * REBIRTH.coin) * (s.boosts.coin > 0 ? BOOSTS.coin.mult : 1) * adm(s).coin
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
        get().count('upgrades')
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
        get().count('potions')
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
        get().count('fuse')
        if (made.v === 'rainbow') get().count('rainbow')
        return made
      },
      bankMove: (world, frac, dir) => {
        const s = get()
        const n = Math.floor((dir === 'in' ? s.coins[world] : s.bank.coins[world]) * frac)
        if (n < 1) return 0
        const coins = [...s.coins] as SaveData['coins']
        const inBank = [...s.bank.coins] as SaveData['coins']
        coins[world] += dir === 'in' ? -n : n
        inBank[world] += dir === 'in' ? n : -n
        set({ coins, bank: { ...s.bank, coins: inBank } })
        if (dir === 'in') get().count('bankin')
        return n
      },
      bankUpgrade: () => {
        const s = get()
        const cost = bankCost(s.bank.level)
        if (s.bank.level >= BANK_MAX || s.gems < cost) return false
        set({ gems: s.gems - cost, bank: { ...s.bank, level: s.bank.level + 1 } })
        return true
      },
      bankTick: () => {
        const s = get()
        const now = Date.now()
        // bilgisayar saati geri alınmışsa sayaç yeniden başlar
        if (now < s.bank.at) {
          set({ bank: { ...s.bank, at: now } })
          return null
        }
        const minutes = Math.floor((now - s.bank.at) / 60000)
        if (minutes < 1) return null
        const n = Math.min(minutes, BANK_OFFLINE)
        const r = bankRate(s.bank.level)
        const earned = s.bank.coins.map((c, w) => {
          const cap = interestCap(s, w)
          let b = c
          for (let i = 0; i < n; i++) b += Math.min(b * r, cap)
          return b - c
        })
        set({ bank: { ...s.bank, coins: s.bank.coins.map((c, w) => c + earned[w]) as SaveData['coins'], at: s.bank.at + minutes * 60000 } })
        return { earned, minutes }
      },
      vaultIn: (us) => {
        const s = get()
        const pick = new Set(us.slice(0, Math.max(0, vaultSize(s.bank.level) - s.vault.length)))
        const moved = s.pets.filter((p) => pick.has(p.u))
        if (moved.length) set({ pets: s.pets.filter((p) => !pick.has(p.u)), vault: [...s.vault, ...moved], equipped: s.equipped.filter((u) => !pick.has(u)) })
        return moved.length
      },
      vaultOut: (us) => {
        const s = get()
        const pick = new Set(us.slice(0, Math.max(0, maxPets(s) - s.pets.length)))
        const moved = s.vault.filter((p) => pick.has(p.u))
        if (moved.length) set({ vault: s.vault.filter((p) => !pick.has(p.u)), pets: [...s.pets, ...moved] })
        return moved.length
      },
      setAdmin: (a) => set((s) => ({ admin: { ...s.admin, ...a } })),
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
      count: (k, n = 1) => set((s) => ({ stats: { ...s.stats, [k]: (s.stats[k] ?? 0) + n } })),
      reset: () => {
        set(fresh())
        flushSave()
      },
    }),
    {
      name: 'yumakya-save-v1',
      storage,
      version: 3,
      // 2: petler artık kendiliğinden saldırır; eski kayıtlarda da açılır
      migrate: (old, v) => {
        let p = old as SaveData
        if (v < 2 && p?.settings) p = { ...p, settings: { ...p.settings, autoFarm: true } }
        // 3: görevler geldi; eski oyuncu ilk bölgelerin adımlarını baştan yapmaz
        if (v < 3 && p) p = { ...p, main: { i: oldStep(p.maxZone ?? 0), from: 0 }, stats: { ...p.stats, bestZone: p.maxZone ?? 0 } }
        return p
      },
      partialize: (s): SaveData => ({
        coins: s.coins, gems: s.gems, pets: s.pets, equipped: s.equipped, maxZone: s.maxZone, world: s.world, lastZone: s.lastZone,
        upgrades: s.upgrades, potions: s.potions, boosts: s.boosts, codes: s.codes, index: s.index, secrets: s.secrets,
        settings: s.settings, stats: s.stats, seenHelp: s.seenHelp, bank: s.bank, vault: s.vault, admin: s.admin,
        stars: s.stars, main: s.main, npc: s.npc, daily: s.daily, ach: s.ach, starGifts: s.starGifts, rebirth: s.rebirth, races: s.races,
        tower: s.tower, tickets: s.tickets, wheelAt: s.wheelAt, look: s.look, looks: s.looks,
      }),
      merge: (saved, cur) => {
        const p = { ...((saved ?? {}) as Partial<SaveData>) }
        // bozuk alanlar atılır, gerisi korunur
        const four = (v: unknown) => Array.isArray(v) && v.length === 4 && v.every((n) => Number.isFinite(n) && n >= 0)
        for (const k of ['pets', 'vault', 'equipped', 'index', 'stars', 'looks', 'secrets'] as const) if (!Array.isArray(p[k])) delete p[k]
        if (!four(p.coins)) delete p.coins
        if (p.bank && !four(p.bank.coins)) delete p.bank
        if (!Number.isFinite(p.gems)) delete p.gems
        p.maxZone = Math.min(ZONES.length - 1, Math.max(0, Math.floor(p.maxZone || 0)))
        if (p.settings && !BOARDS.some((b) => b.id === p.settings!.board)) p.settings = { ...p.settings, board: cur.settings.board }
        const pets = (p.pets ?? cur.pets).filter((x) => PET_BY_ID[x?.d])
        return {
          ...cur, ...p, pets, bank: { ...cur.bank, ...p.bank }, vault: (p.vault ?? []).filter((x) => PET_BY_ID[x?.d]),
          upgrades: { ...cur.upgrades, ...p.upgrades }, potions: { ...cur.potions, ...p.potions },
          boosts: { ...cur.boosts, ...p.boosts }, settings: { ...cur.settings, ...p.settings }, stats: { ...cur.stats, ...p.stats }, admin: { ...cur.admin, ...p.admin },
          main: { ...cur.main, ...p.main }, daily: { ...cur.daily, ...p.daily }, look: { ...cur.look, ...p.look },
        }
      },
    },
  ),
)
