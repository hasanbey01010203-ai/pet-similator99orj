import { sfx } from '../audio/sfx'
import { EGG_BY_ID } from '../data/eggs'
import { LOOK_BY_KEY, LOOKS, lookKey } from '../data/looks'
import { BOOSTS, DAILY, fmt, PLAY_GIFTS, REBIRTH_MAX, REBIRTH_PETS, rebirthCost, WHEEL, WHEEL_FREE } from '../data/meta'
import { PET_BY_ID, STARTERS } from '../data/pets'
import { ACHIEVEMENTS, DAILY_POOL, MAIN, NPCS, STAR_REWARDS, type Quest, type Reward } from '../data/quests'
import { WORLDS, ZONES } from '../data/worlds'
import { newPet, useGame, type SaveData } from '../store/game'
import { toast, useUI } from '../store/ui'
import { raceMedal } from './race'

/** Görev anahtarının şimdiki değeri: sayaç ya da kayıttan türetilen değer */
export function readKey(s: SaveData, k: string): number {
  if (k === 'team') return s.equipped.length
  if (k === 'zone') return s.maxZone
  if (k === 'zoneMax') return Math.max(s.maxZone, s.stats.bestZone ?? 0) + 1
  if (k === 'stars') return s.stars.length
  if (/^star\d+$/.test(k)) return s.stars.filter((x) => x.startsWith(k.slice(4) + '-')).length
  if (k === 'index') return s.index.length
  if (k === 'secrets') return s.secrets.length
  if (k === 'rebirth') return s.rebirth
  if (k === 'tower') return s.tower
  if (k === 'golds') return s.races.filter((t, w) => t > 0 && raceMedal(w, t) === 3).length
  return s.stats[k] ?? 0
}
export const questDone = (s: SaveData, q: Quest, from: number) => Math.min(q.need, Math.max(0, readKey(s, q.key) - (q.abs ? 0 : from)))

const rewardZone = (s: SaveData) => s.maxZone
export function rewardCoins(s: SaveData, mult: number) {
  const z = rewardZone(s)
  return { world: ZONES[z].world, coins: Math.round(EGG_BY_ID['z' + z].cost * mult) }
}
export function rewardText(s: SaveData, r: Reward): string {
  const out: string[] = []
  if (r.coins) {
    const c = rewardCoins(s, r.coins)
    out.push(`${fmt(c.coins)} ${WORLDS[c.world].currency}`)
  }
  if (r.gems) out.push(`${fmt(r.gems)} Gem`)
  if (r.ticket) out.push(`${r.ticket} Bilet`)
  if (r.potion) out.push(BOOSTS[r.potion].name)
  if (r.pet) out.push(r.pet === 'starter2' ? 'Yeni bir pet' : PET_BY_ID[r.pet].name)
  if (r.look) out.push(LOOK_BY_KEY[r.look].name)
  return out.join(' + ')
}
export function give(r: Reward) {
  const s = useGame.getState()
  if (r.coins) {
    const c = rewardCoins(s, r.coins)
    s.earn(c.world, c.coins, 0)
  }
  if (r.gems) s.earn(0, 0, r.gems)
  if (r.ticket) useGame.setState((g) => ({ tickets: g.tickets + r.ticket! }))
  if (r.potion) useGame.setState((g) => ({ potions: { ...g.potions, [r.potion!]: g.potions[r.potion!] + 1 } }))
  if (r.pet) {
    const id = r.pet === 'starter2' ? (STARTERS.find((d) => !s.index.includes(d)) ?? STARTERS[0]) : r.pet
    s.addPets([newPet(id)], [id])
    if (PET_BY_ID[id].tier !== 'normal') sfx.fanfare(1)
    if (s.equipped.length < 4) useGame.getState().equipBest()
  }
  if (r.look) ownLook(r.look)
}
export function ownLook(k: string) {
  const s = useGame.getState()
  if (!s.looks.includes(k)) useGame.setState({ looks: [...s.looks, k] })
}
export const hasLook = (s: SaveData, k: string) => LOOK_BY_KEY[k].gems === 0 || s.looks.includes(k) || s.admin.on
export function wearLook(k: string) {
  const it = LOOK_BY_KEY[k]
  const s = useGame.getState()
  if (!hasLook(s, k)) {
    if (!it.gems || s.gems < it.gems) {
      sfx.error()
      toast(it.gems ? 'Yeterli gemin yok' : `Kazanmak için: ${it.how ?? `${it.stars} Gizli Yıldız`}`, 'bad')
      return
    }
    useGame.setState({ gems: s.gems - it.gems })
    ownLook(k)
    sfx.buy()
  } else sfx.click()
  useGame.setState((g) => ({ look: { ...g.look, [it.slot]: it.id } }))
}
export function pickStarter(id: string) {
  const g = useGame.getState()
  if (!STARTERS.includes(id) || g.pets.length || g.vault.length || g.index.length) return
  const p = newPet(id)
  useGame.getState().addPets([p], [id])
  useGame.setState({ equipped: [p.u] })
  sfx.win()
}

// ---- kasabalılar
export const npcState = (s: SaveData, z: number) => s.npc[z] ?? { i: 0, from: 0, on: false }
export function npcAccept(z: number) {
  const s = useGame.getState()
  const st = npcState(s, z)
  const q = NPCS[z].quests[st.i]
  if (!q || st.on) return
  useGame.setState({ npc: { ...s.npc, [z]: { ...st, on: true, from: readKey(s, q.key) } } })
  sfx.buy()
}
export const npcReady = (s: SaveData, z: number) => {
  const st = npcState(s, z)
  const q = NPCS[z].quests[st.i]
  return !!q && st.on && questDone(s, q, st.from) >= q.need
}
export function npcClaim(z: number) {
  const s = useGame.getState()
  if (!npcReady(s, z)) return
  const st = npcState(s, z)
  const q = NPCS[z].quests[st.i]
  useGame.setState({ npc: { ...s.npc, [z]: { i: st.i + 1, from: 0, on: false } } })
  toast(`Kazandın: ${rewardText(s, q.reward)}`, 'good')
  give(q.reward)
  sfx.unlock()
}

// ---- günlük
const dayOf = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
export const canStreak = (s: SaveData) => s.daily.last !== s.daily.day
function newDay(s: SaveData) {
  const day = dayOf()
  if (s.daily.day === day) return
  const pool = [...DAILY_POOL]
  const ids = Array.from({ length: 3 }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id)
  const from = Object.fromEntries(ids.map((id) => [id, readKey(s, DAILY_POOL.find((q) => q.id === id)!.key)]))
  const y = new Date()
  y.setDate(y.getDate() - 1)
  const kept = s.daily.last === dayOf(y)
  useGame.setState({ daily: { ...s.daily, day, ids, from, done: [], secs: 0, gifts: 0, streak: kept ? s.daily.streak : 0 } })
}
export function claimStreak() {
  const s = useGame.getState()
  if (!canStreak(s)) return
  const r = DAILY[s.daily.streak % DAILY.length]
  useGame.setState({ daily: { ...s.daily, last: s.daily.day, streak: s.daily.streak + 1 } })
  toast(`Kazandın: ${rewardText(s, r)}`, 'good')
  give(r)
  sfx.unlock()
}
export const giftReady = (s: SaveData) => s.daily.gifts < PLAY_GIFTS.length && s.daily.secs >= PLAY_GIFTS[s.daily.gifts].min * 60
export function claimGift() {
  const s = useGame.getState()
  if (!giftReady(s)) return
  const r = PLAY_GIFTS[s.daily.gifts].r
  useGame.setState({ daily: { ...s.daily, gifts: s.daily.gifts + 1 } })
  toast(`Kazandın: ${rewardText(s, r)}`, 'good')
  give(r)
  sfx.unlock()
}
export const dailyQuests = (s: SaveData) =>
  s.daily.ids.flatMap((id) => {
    const q = DAILY_POOL.find((x) => x.id === id)
    return q ? [{ q, have: questDone(s, q, s.daily.from[id] ?? 0), done: s.daily.done.includes(id) }] : []
  })
export function claimDaily(id: string) {
  const s = useGame.getState()
  const d = dailyQuests(s).find((x) => x.q.id === id)
  if (!d || d.done || d.have < d.q.need) return
  useGame.setState({ daily: { ...s.daily, done: [...s.daily.done, id] } })
  toast(`Kazandın: ${rewardText(s, d.q.reward)}`, 'good')
  give(d.q.reward)
  sfx.unlock()
}

// ---- başarılar ve yıldızlar
export const achReady = (s: SaveData, id: string) => {
  const a = ACHIEVEMENTS.find((x) => x.id === id)!
  const i = s.ach[id] ?? 0
  return i < a.steps.length && readKey(s, a.key) >= a.steps[i]
}
export function claimAch(id: string) {
  const s = useGame.getState()
  if (!achReady(s, id)) return
  const a = ACHIEVEMENTS.find((x) => x.id === id)!
  const i = s.ach[id] ?? 0
  useGame.setState({ ach: { ...s.ach, [id]: i + 1 }, gems: s.gems + a.gems[i] })
  sfx.unlock()
  toast(`${a.name}: +${a.gems[i]} Gem`, 'good')
}
export const starReady = (s: SaveData) => s.starGifts < STAR_REWARDS.length && s.stars.length >= STAR_REWARDS[s.starGifts].need
export function claimStars() {
  const s = useGame.getState()
  if (!starReady(s)) return
  const r = STAR_REWARDS[s.starGifts]
  useGame.setState({ starGifts: s.starGifts + 1 })
  give(r.reward)
  sfx.unlock()
  toast(`Kazandın: ${r.text}`, 'good')
}

// ---- çark
export const wheelFree = (s: SaveData) => Date.now() - s.wheelAt >= WHEEL_FREE * 1000 || s.wheelAt > Date.now()
/** Dilim sırasını döndürür; ödül hemen yazılır ki pencere kapansa da kaybolmasın */
export function spinWheel(): number {
  const s = useGame.getState()
  if (wheelFree(s)) useGame.setState({ wheelAt: Date.now() })
  else if (s.tickets > 0) useGame.setState({ tickets: s.tickets - 1 })
  else return -1
  let r = Math.random() * WHEEL.reduce((a, x) => a + x.w, 0)
  const i = Math.max(0, WHEEL.findIndex((x) => (r -= x.w) < 0))
  useGame.getState().count('spins')
  give(WHEEL[i].r)
  return i
}

// ---- yeniden doğuş
export function rebirthNeed(s: SaveData): string | null {
  if (s.rebirth >= REBIRTH_MAX) return 'En yüksek seviyedesin'
  if (s.maxZone < ZONES.length - 1) return 'Önce 12 bölgenin hepsini aç'
  if (s.coins[3] < rebirthCost(s.rebirth)) return `${fmt(rebirthCost(s.rebirth))} Gece Coin gerekli`
  return null
}
/** Coin ve bölgeler sıfırlanır; petler, gem, yükseltmeler ve koleksiyon kalır */
export function applyRebirth() {
  const s = useGame.getState()
  if (rebirthNeed(s)) return false
  const n = s.rebirth + 1
  useGame.setState({ rebirth: n, coins: [100, 0, 0, 0], bank: { ...s.bank, coins: [0, 0, 0, 0] }, maxZone: 0, lastZone: 0, stats: { ...s.stats, bestZone: 11 } })
  if (REBIRTH_PETS[n]) give({ pet: REBIRTH_PETS[n] })
  if (n === 1) ownLook('outfit:kral')
  if (n === 3) ownLook('back:ejder')
  return true
}

// ---- düzenli denetim
let badgeKey = ''
export function refreshBadges(s: SaveData) {
  const quests = dailyQuests(s).filter((d) => !d.done && d.have >= d.q.need).length + NPCS.filter((_, z) => npcReady(s, z)).length
  const b = {
    quests, gifts: Number(canStreak(s)) + Number(giftReady(s)), wheel: Number(wheelFree(s)) + s.tickets,
    ach: ACHIEVEMENTS.filter((a) => achReady(s, a.id)).length + Number(starReady(s)), rebirth: Number(!rebirthNeed(s)),
  }
  const k = JSON.stringify(b)
  if (k === badgeKey) return
  badgeKey = k
  useUI.setState({ badges: b })
}
export const mainStep = (s: SaveData) => MAIN[s.main.i]
/** Saniyede bir çalışır: gün değişimi, oyun süresi */
export function everySecond() {
  let s = useGame.getState()
  newDay(s)
  s = useGame.getState()
  if (!document.hidden && !useUI.getState().help)
    useGame.setState({ daily: { ...s.daily, secs: s.daily.secs + 1 }, stats: { ...s.stats, secs: (s.stats.secs ?? 0) + 1, minutes: Math.floor(((s.stats.secs ?? 0) + 1) / 60) } })
  refreshBadges(useGame.getState())
}
/** Ana görev bittiyse ödülünü verip sıradakine geçer */
export function checkMain() {
  const s = useGame.getState()
  const m = mainStep(s)
  if (!m || questDone(s, m, s.main.from) < m.need) return
  const next = MAIN[s.main.i + 1]
  useGame.setState({ main: { i: s.main.i + 1, from: next ? readKey(s, next.key) : 0 } })
  toast(`Görev tamam: ${rewardText(s, m.reward)}`, 'good')
  give(m.reward)
  sfx.unlock()
}
export { LOOKS, lookKey }
