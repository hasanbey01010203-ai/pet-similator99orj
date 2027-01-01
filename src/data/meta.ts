import type { Reward } from './quests'

export type UpgradeId = 'slots' | 'damage' | 'speed' | 'magnet' | 'luck' | 'multi' | 'storage'
export interface Upgrade {
  id: UpgradeId
  name: string
  desc: string
  max: number
  base: number
  growth: number
  color: string
}
export const UPGRADES: Upgrade[] = [
  { id: 'slots', name: 'Pet Slotu', desc: '+1 takılı pet', max: 8, base: 80, growth: 1.8, color: '#ff8f70' },
  { id: 'damage', name: 'Pet Hasarı', desc: '+%20 hasar', max: 25, base: 50, growth: 1.3, color: '#ff5f6d' },
  { id: 'speed', name: 'Yürüme Hızı', desc: '+%6 hız', max: 10, base: 40, growth: 1.4, color: '#4fc3ff' },
  { id: 'magnet', name: 'Mıknatıs Menzili', desc: '+%20 menzil', max: 10, base: 30, growth: 1.4, color: '#b45cff' },
  { id: 'luck', name: 'Yumurta Şansı', desc: '+%10 şans', max: 15, base: 75, growth: 1.45, color: '#5fd068' },
  { id: 'multi', name: '8x Açma', desc: 'Aynı anda 8 yumurta', max: 1, base: 1500, growth: 1, color: '#ffb52e' },
]
export const upgradeCost = (u: Upgrade, lvl: number) => Math.round(u.base * Math.pow(u.growth, lvl))

// ---- banka
export const BANK_MAX = 10
export const bankCost = (lvl: number) => Math.round(200 * Math.pow(1.7, lvl))
/** dakikalık faiz oranı */
export const bankRate = (lvl: number) => 0.005 + lvl * 0.0025
export const vaultSize = (lvl: number) => 50 + lvl * 50
/** oyun kapalıyken en fazla bu kadar dakika faiz işler */
export const BANK_OFFLINE = 120

export type BoostId = 'coin' | 'damage' | 'luck'
export const BOOSTS: Record<BoostId, { name: string; desc: string; mult: number; secs: number; cost: number; color: string }> = {
  coin: { name: 'Bereket İksiri', desc: '2x para', mult: 2, secs: 600, cost: 120, color: '#ffc533' },
  damage: { name: 'Güç İksiri', desc: '2x pet hasarı', mult: 2, secs: 600, cost: 150, color: '#ff5f6d' },
  luck: { name: 'Süper Şans İksiri', desc: '3x yumurta şansı', mult: 3, secs: 600, cost: 250, color: '#5fd068' },
}

export interface CodeReward {
  coins?: number
  gems?: number
  boosts?: Partial<Record<BoostId, number>>
  pet?: string
  hints?: boolean
  text: string
}
export const CODES: Record<string, CodeReward> = {
  YUMAKYA: { coins: 50_000, gems: 500, boosts: { luck: 300 }, text: '50.000 Coin + 500 Gem + 5 dk Süper Şans' },
  COIN100K: { coins: 100_000, text: '100.000 Coin' },
  SANS: { boosts: { luck: 900, damage: 900 }, text: '15 dk Süper Şans + 15 dk 2x Hasar' },
  KOCAPET: { pet: 'k_volkan', text: 'Koca Volkan Kaplumbağa' },
  DEVPET: { pet: 'd_kilim', text: 'Dev Kilim Kaplanı (binilebilir!)' },
  ULUPET: { pet: 'u_ejder', text: 'Ulu Gece Dokuması' },
  SIR: { gems: 5000, hints: true, text: '5.000 Gem + gizli oda ipuçları' },
}

export const INDEX_REWARDS: { need: number; slots?: number; luck?: number; text: string }[] = [
  { need: 10, slots: 1, text: '+1 Pet Slotu' },
  { need: 20, luck: 0.1, text: '+%10 Şans' },
  { need: 30, slots: 1, text: '+1 Pet Slotu' },
  { need: 45, luck: 0.25, text: '+%25 Şans' },
  { need: 60, slots: 1, text: '+1 Pet Slotu' },
  { need: 82, luck: 0.5, text: '+%50 Şans' },
]

// ---- yeniden doğuş
export const REBIRTH_MAX = 10
/** Gece Coin ile ödenir */
export const rebirthCost = (r: number) => Math.round(4e12 * Math.pow(4, r))
export const REBIRTH = { coin: 0.5, damage: 0.25, luck: 0.15, slots: 3 }
export const REBIRTH_PETS: Record<number, string> = { 1: 'k_alev', 3: 'd_buz', 5: 'u_safak' }

// ---- hediyeler
export const DAILY: Reward[] = [
  { gems: 100 }, { potion: 'coin', ticket: 1 }, { gems: 250 }, { potion: 'luck', ticket: 2 }, { gems: 500 }, { ticket: 4, potion: 'damage' }, { pet: 'k_hediye', gems: 1000 },
]
/** bugün oynanan dakika -> hediye */
export const PLAY_GIFTS: { min: number; r: Reward }[] = [
  { min: 1, r: { coins: 3 } }, { min: 4, r: { gems: 60 } }, { min: 8, r: { ticket: 1 } }, { min: 13, r: { potion: 'damage' } },
  { min: 20, r: { gems: 150 } }, { min: 28, r: { ticket: 2 } }, { min: 38, r: { potion: 'luck' } }, { min: 50, r: { gems: 400, ticket: 1 } },
]

// ---- şans çarkı
export const WHEEL_FREE = 600
export const WHEEL: { r: Reward; w: number; name: string; color: string }[] = [
  { name: '5x Coin', r: { coins: 5 }, w: 24, color: '#ffc533' },
  { name: '40 Gem', r: { gems: 40 }, w: 22, color: '#4fc3ff' },
  { name: 'Güç İksiri', r: { potion: 'damage' }, w: 11, color: '#ff5f6d' },
  { name: '15x Coin', r: { coins: 15 }, w: 13, color: '#ff9f1c' },
  { name: '120 Gem', r: { gems: 120 }, w: 12, color: '#2f8fe0' },
  { name: 'Şans İksiri', r: { potion: 'luck' }, w: 9, color: '#5fd068' },
  { name: '2 Bilet', r: { ticket: 2 }, w: 8, color: '#b45cff' },
  { name: 'KOCA PET', r: { pet: 'k_minder' }, w: 1, color: '#ff4fa8' },
]

export const BOARDS = [
  { id: 'mavi', name: 'Klasik Mavi', colors: ['#1f6fd6', '#8fd8ff', '#ffffff', '#ffc533'], trail: '#5fd0ff' },
  { id: 'pembe', name: 'Neon Pembe', colors: ['#ff2f9a', '#ffb3dc', '#6b1fb8', '#fff06b'], trail: '#ff5fc4' },
  { id: 'altin', name: 'Altın Sırma', colors: ['#ffb300', '#fff0a8', '#a85a00', '#ffffff'], trail: '#ffd84f' },
  { id: 'galaksi', name: 'Galaksi', colors: ['#23135c', '#8d5bff', '#ff7be0', '#5ff5ff'], trail: '#a97bff' },
] as const
export type BoardId = (typeof BOARDS)[number]['id']

const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc']
export function fmt(n: number): string {
  if (!isFinite(n)) return '∞'
  if (n < 1000) return String(Math.floor(n))
  let i = Math.min(SUFFIX.length - 1, Math.floor(Math.log10(n) / 3))
  let v = n / Math.pow(1000, i)
  if (v >= 999.95 && i < SUFFIX.length - 1) {
    v /= 1000
    i++
  }
  // aşağı yuvarla: gösterilen bakiye gerçekte olandan büyük görünmesin
  const d = v < 100 ? 10 : 1
  return Math.floor(v * d + 1e-9) / d + SUFFIX[i]
}
export function fmtTime(s: number): string {
  const m = Math.floor(s / 60)
  return m + ':' + String(Math.floor(s % 60)).padStart(2, '0')
}
