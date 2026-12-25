import { PET_BY_ID, SECRET_ZONE, secretPetIds, zonePetIds, zoneScale } from './pets'
import { SECRETS, ZONES } from './worlds'

export interface Egg {
  id: string
  name: string
  world: number
  zone: number
  secret: boolean
  cost: number
  colors: [string, string]
  pool: { pet: string; chance: number }[]
}
const W_KOCA = ['k_minder', 'k_kugu', 'k_fenerbalik', 'k_ayi']
const W_DEV = ['d_mamut', 'd_simurg', 'd_fermuar', 'd_geceayi']
const ZONE_COLORS: [string, string][] = [
  ['#fff4e0', '#7ed957'], ['#38b6c9', '#ffe0a3'], ['#8a6fd1', '#66f0ff'], ['#ffffff', '#5fa8ee'],
  ['#ff6fae', '#c78be8'], ['#e2c391', '#a8693a'], ['#ffffff', '#ffd35c'], ['#34376a', '#36ffe0'],
  ['#ff4f9a', '#48f5ff'], ['#3d1a56', '#ff3df0'], ['#35336f', '#ffd84f'], ['#573373', '#ffb23f'],
]
const SECRET_COLORS: [string, string][] = [['#5e8f8a', '#ff6f61'], ['#fff7cf', '#6fc8ff'], ['#101820', '#39ff88'], ['#160f33', '#ff8be8']]
const SECRET_NAMES = ['Sır Yumurtası', 'Göksel Yumurta', 'Ters Yüz Yumurtası', 'Kozmik Ulu Yumurta']

export const EGGS: Egg[] = [
  ...ZONES.map((z): Egg => {
    const p = zonePetIds(z.id)
    return {
      id: 'z' + z.id, name: z.name.split(' ')[0] + ' Yumurtası', world: z.world, zone: z.id, secret: false,
      cost: 100 * zoneScale(z.id), colors: ZONE_COLORS[z.id],
      pool: [
        { pet: p[0], chance: 55 }, { pet: p[1], chance: 30 }, { pet: p[2], chance: 12.5 }, { pet: p[3], chance: 2.445 },
        { pet: W_KOCA[z.world], chance: 0.05 }, { pet: W_DEV[z.world], chance: 0.005 },
      ],
    }
  }),
  ...SECRETS.map((s, i): Egg => {
    const p = secretPetIds(i)
    const last = i === 3
    return {
      id: s.id, name: SECRET_NAMES[i], world: s.world, zone: SECRET_ZONE[i], secret: true,
      cost: 1000 * zoneScale(SECRET_ZONE[i]), colors: SECRET_COLORS[i],
      pool: [
        { pet: p[0], chance: last ? 60 : 62 }, { pet: p[1], chance: last ? 32 : 31 }, { pet: p[2], chance: last ? 7 : 6.1 },
        { pet: W_KOCA[i], chance: 0.8 }, { pet: W_DEV[i], chance: last ? 0.16 : 0.1 },
        ...(last ? [{ pet: 'u_ejder', chance: 0.02 }, { pet: 'u_vasak', chance: 0.02 }] : []),
      ],
    }
  }),
]
export const EGG_BY_ID: Record<string, Egg> = Object.fromEntries(EGGS.map((e) => [e.id, e]))

export const ONLY_BIG = 1000
/** Şans çarpanı uygulanmış gerçek olasılıklar (toplam 100). Hem kart hem çekiliş bunu kullanır. */
export function effectiveOdds(egg: Egg, luck: number): { pet: string; chance: number }[] {
  // yalnızca admin modunun "Hep Huge" ayarı bu kadar şans verebilir
  if (luck >= ONLY_BIG) {
    const big = egg.pool.filter((p) => PET_BY_ID[p.pet].tier !== 'normal')
    const sum = big.reduce((a, p) => a + p.chance, 0)
    return egg.pool.map((p) => ({ pet: p.pet, chance: big.includes(p) ? (p.chance / sum) * 100 : 0 }))
  }
  const rare = egg.pool.filter((p) => p.chance < 8)
  const common = egg.pool.filter((p) => p.chance >= 8)
  const rareSum = rare.reduce((a, p) => a + p.chance, 0)
  const m = Math.min(luck, 60 / rareSum)
  const commonSum = common.reduce((a, p) => a + p.chance, 0)
  const cm = (100 - rareSum * m) / commonSum
  return egg.pool.map((p) => ({ pet: p.pet, chance: p.chance * (p.chance < 8 ? m : cm) }))
}
export function rollEgg(egg: Egg, luck: number): string {
  const odds = effectiveOdds(egg, luck)
  let r = Math.random() * 100
  for (const o of odds) if ((r -= o.chance) < 0) return o.pet
  return odds.find((o) => o.chance > 0)!.pet
}
export function fmtChance(c: number): string {
  if (c <= 0) return '%0'
  const s = c >= 10 ? c.toFixed(1) : c >= 1 ? c.toFixed(2) : c.toPrecision(2)
  return '%' + String(Number(s)).replace('.', ',')
}
