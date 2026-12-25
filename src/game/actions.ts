import { sfx } from '../audio/sfx'
import { CODES, fmt } from '../data/meta'
import { EGG_BY_ID, rollEgg } from '../data/eggs'
import { bestNormalPower, PET_BY_ID, petPower, SHINY_CHANCE } from '../data/pets'
import type { Variant } from '../data/types'
import { WORLDS, zoneCost, zoneCurrency, ZONES } from '../data/worlds'
import { adm, luckMult, maxEquip, maxPets, newPet, useGame } from '../store/game'
import { toast, useUI, type HatchResult } from '../store/ui'
import { collectAll, ensureBreakables, syncPets } from './combat'
import { quitModes } from './events'
import { applyRebirth, readKey } from './progress'
import { GATE_HALF, PLAZA, zoneCz, zoneSpawn, ZL } from './layout'
import { burst, rt } from './runtime'

let key = 0
export function placePlayer(p: [number, number, number]) {
  rt.pos.set(...p)
  rt.velY = 0
  rt.lastSafe = [...p]
  rt.groundY = p[1]
  rt.panelT = 0
  rt.pets.forEach((o, i) => o.pos.set(p[0] + Math.sin(i * 2) * 3, p[1], p[2] + 3))
}
export function enterWorld(w: number, at: [number, number, number]) {
  quitModes()
  if (useUI.getState().hatch) useUI.setState({ hatch: null })
  if (rt.world !== w) {
    if (rt.world >= 0) collectAll()
    rt.world = w
    rt.breakables = []
    rt.manual = null
    rt.scraps.length = 0
    rt.portalOpen = false
    rt.pets.forEach((p) => (p.target = null))
    useGame.setState({ world: w })
  }
  placePlayer(at)
  ensureBreakables()
}
export function teleportZone(z: number) {
  if (!ZONES[z] || z > useGame.getState().maxZone) return sfx.error()
  stopAuto()
  sfx.warp()
  enterWorld(ZONES[z].world, zoneSpawn(z))
  rt.cam.yaw = 0
  rt.yaw = Math.PI
  useUI.setState({ panel: null })
  banner(ZONES[z].name, WORLDS[ZONES[z].world].name)
}
export function teleportPlaza() {
  stopAuto()
  sfx.warp()
  enterWorld(rt.world, [0, 0, PLAZA.z0 + 1])
  rt.cam.yaw = Math.PI
  rt.yaw = 0
  useUI.setState({ panel: null })
}
/** Dakikada bir faiz; oyuna dönünce birikeni de öder */
export function runBank() {
  const r = useGame.getState().bankTick()
  if (!r) return
  const parts = r.earned.flatMap((e, w) => (e >= 1 ? [`+${fmt(e)} ${WORLDS[w].currency}`] : []))
  if (!parts.length) return
  toast(`${r.minutes > 1 ? 'Yokken işleyen faiz' : 'Faiz'}: ${parts.join(', ')}`, 'good')
  sfx.coin()
}
export function banner(title: string, sub: string) {
  useUI.setState({ banner: { key: ++key, title, sub } })
}
export function unlockZone(z: number) {
  const g = useGame.getState()
  if (!ZONES[z] || z !== g.maxZone + 1) return
  const cost = zoneCost(z)
  const cur = zoneCurrency(z)
  if (!g.pay(cur, cost)) {
    sfx.error()
    toast(`${fmt(cost - g.coins[cur])} ${WORLDS[cur].currency} daha gerekli`, 'bad')
    return
  }
  useGame.setState({ maxZone: z, stats: { ...g.stats, bestZone: Math.max(z, g.stats.bestZone ?? 0) } })
  sfx.unlock()
  toast(`${ZONES[z].name} açıldı!`, 'good')
  if (ZONES[z].world === rt.world) {
    const gz = zoneCz(z) + ZL / 2
    for (let i = -2; i <= 2; i++) burst((i * GATE_HALF) / 2.5, 3, gz, 16, ['#ffffff', '#ffe14d', '#ff9dde', '#7df9ff'], 10, 0.4)
    ensureBreakables()
  } else teleportZone(z)
}

export const canMulti = (n: number) => n < 8 || useGame.getState().upgrades.multi > 0 || useGame.getState().admin.on
export function stopAuto() {
  if (useUI.getState().autoHatch) useUI.setState({ autoHatch: null })
}
/** Bölgesi açılmamış yumurta açılamaz (gizli yumurtalar odaları bulununca açıktır) */
export const eggLocked = (eggId: string, maxZone: number) => !EGG_BY_ID[eggId].secret && EGG_BY_ID[eggId].zone > maxZone
export function hatchEgg(eggId: string, want: number, auto = false): boolean {
  const ui = useUI.getState()
  if (ui.hatch) return false
  const egg = EGG_BY_ID[eggId]
  const g = useGame.getState()
  if (eggLocked(eggId, g.maxZone)) {
    toast(`Kilitli! Önce ${ZONES[egg.zone].name} bölgesini aç.`, 'bad')
    sfx.error()
    return false
  }
  if (!canMulti(want)) {
    toast('8x açma için önce Yükseltmeler\'den satın al', 'bad')
    sfx.error()
    return false
  }
  const room = maxPets(g) - g.pets.length
  const cost = adm(g).free ? 0 : egg.cost
  // otomatik modda son parayla açılabilecek kadarı açılır
  const n = auto ? Math.min(want, cost ? Math.floor(g.coins[egg.world] / cost) : want, room) : want
  if (room < n || room <= 0) {
    toast('Çantan dolu! Petlerini bankadaki kasaya koy.', 'bad')
    sfx.error()
    return false
  }
  if (n < 1 || !g.pay(egg.world, cost * n)) {
    toast(`Yetersiz ${WORLDS[egg.world].currency}`, 'bad')
    sfx.error()
    return false
  }
  const luck = luckMult(g)
  rt.skip = false
  const known = new Set(g.index)
  const results: HatchResult[] = Array.from({ length: n }, () => {
    const id = rollEgg(egg, luck)
    const pet = newPet(id, 'normal', Math.random() < SHINY_CHANCE)
    const isNew = !known.has(id)
    known.add(id)
    const r = PET_BY_ID[id].rarity
    // ilk kez bulunan ve parıltılı petler asla otomatik silinmez
    const deleted = !pet.s && !isNew && ((r === 'basic' && g.settings.delBasic) || (r === 'rare' && g.settings.delRare))
    return { pet, isNew, deleted }
  })
  g.addPets(results.filter((r) => !r.deleted).map((r) => r.pet), results.map((r) => r.pet.d))
  // boş slot varsa ya da takımdan güçlüyse kendiliğinden takılır
  autoEquip()
  useGame.setState((s) => ({ stats: { ...s.stats, eggs: s.stats.eggs + n } }))
  useUI.setState({ hatch: { key: ++key, eggId, results, fast: auto }, hatchPhase: 'shake', panel: null })
  return true
}
function autoEquip() {
  const s = useGame.getState()
  const best = bestNormalPower(s.pets)
  const worst = Math.min(...s.pets.filter((p) => s.equipped.includes(p.u)).map((p) => petPower(p, best)))
  const free = s.equipped.length < maxEquip(s) && s.pets.length > s.equipped.length
  if (free || (s.settings.autoBest && s.pets.some((p) => !s.equipped.includes(p.u) && petPower(p, best) > worst * 1.001))) s.equipBest()
}
export function finishHatch() {
  const ui = useUI.getState()
  useUI.setState({ hatch: null })
  const a = ui.autoHatch
  if (!a) return
  if (useUI.getState().nearby?.egg !== a.eggId || !hatchEgg(a.eggId, a.count, true)) stopAuto()
}
export function toggleAuto(eggId: string, count: number) {
  if (useUI.getState().autoHatch) return stopAuto()
  useUI.setState({ autoHatch: { eggId, count } })
  if (!useUI.getState().hatch && !hatchEgg(eggId, count, true)) stopAuto()
}

export function toggleBoard() {
  toggleFly(false)
  if (rt.riding) dismount()
  rt.board = !rt.board
  sfx.board(rt.board)
  useUI.setState({ board: rt.board })
}
function dismount() {
  rt.riding = null
  useUI.setState({ riding: null })
}
export function toggleRide(u?: string) {
  if (rt.riding && (!u || u === rt.riding)) {
    dismount()
    sfx.jump()
    return
  }
  const g = useGame.getState()
  const isDev = (x: string) => PET_BY_ID[g.pets.find((p) => p.u === x)?.d ?? '']?.tier === 'dev'
  const target = u ?? g.equipped.find(isDev) ?? g.pets.find((p) => isDev(p.u))?.u
  if (!target || !isDev(target)) {
    toast('Binmek için bir DEV pet bulmalısın', 'bad')
    sfx.error()
    return
  }
  if (!g.equipped.includes(target) && !g.toggleEquip(target)) {
    toast('Boş pet slotu yok', 'bad')
    sfx.error()
    return
  }
  toggleFly(false)
  syncPets()
  if (rt.board) {
    rt.board = false
    useUI.setState({ board: false })
  }
  rt.riding = target
  useUI.setState({ riding: target, panel: null })
  sfx.warp()
}
// ---- admin modu
/** Kodun kendisi kaynakta yazmaz, yalnızca özeti durur */
const ADMIN = 'pwnf53ed4l'
function digest(t: string) {
  let a = 0xdeadbeef ^ t.length
  let b = 0x41c6ce57 ^ t.length
  for (let i = 0; i < t.length; i++) {
    a = Math.imul(a ^ t.charCodeAt(i), 2654435761)
    b = Math.imul(b ^ t.charCodeAt(i), 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
export function toggleFly(want = !rt.fly) {
  if (want === rt.fly || (want && !useGame.getState().admin.on)) return
  if (want && rt.riding) dismount()
  if (want && rt.board) {
    rt.board = false
    useUI.setState({ board: false })
  }
  rt.fly = want
  rt.lift = 0
  if (want) rt.velY = 9
  useUI.setState({ fly: want })
  sfx.board(want)
}
export function closeAdmin() {
  toggleFly(false)
  useGame.getState().setAdmin({ on: false })
  useUI.setState({ panel: null })
  toast('Admin modu kapandı')
}
/** Admin menüsünden pet verme; çantada yer kalmadıysa sığdığı kadar verir */
export function givePets(ids: string[], v: Variant, shiny: boolean, count: number) {
  const g = useGame.getState()
  const all = ids.flatMap((d) => Array.from({ length: count }, () => newPet(d, v, shiny))).slice(0, Math.max(0, maxPets(g) - g.pets.length))
  if (!all.length) {
    sfx.error()
    toast('Çantan dolu', 'bad')
    return 0
  }
  g.addPets(all, all.map((p) => p.d))
  return all.length
}
export function openAllZones() {
  useGame.setState({ maxZone: ZONES.length - 1 })
  ensureBreakables()
  sfx.unlock()
  toast('Bütün bölgeler açıldı', 'good')
}
export function toggleFarm() {
  const g = useGame.getState()
  const v = !g.settings.autoFarm
  g.setSetting('autoFarm', v)
  if (!v) rt.pets.forEach((p) => (p.target = null))
  sfx.click()
  toast(v ? 'Petler kendiliğinden saldırıyor' : 'Otomatik saldırı kapalı', v ? 'good' : 'info')
}
export function equipBest() {
  useGame.getState().equipBest()
  sfx.buy()
  toast('En iyi petler takıldı', 'good')
}
export function interact() {
  const ui = useUI.getState()
  const n = ui.nearby
  if (!n || ui.hatch || ui.panel) return
  if (n.type === 'egg') hatchEgg(n.egg!, 1)
  else if (n.type === 'gate') unlockZone(n.zone!)
  else if (n.type === 'portal') {
    if (n.zone! > useGame.getState().maxZone) unlockZone(n.zone!)
    else teleportZone(n.zone!)
  } else if (n.type === 'npc') {
    const s = useGame.getState()
    if (!s.stats['talk' + n.zone]) s.count('talk' + n.zone)
    sfx.click()
    useUI.setState({ panel: 'npc', npc: n.zone!, from: null })
  } else if (n.type === 'panel') {
    sfx.click()
    useUI.setState({ panel: n.panel!, from: null })
  } else warp(n.to!)
}
export function warp(to: [number, number, number]) {
  sfx.warp()
  stopAuto()
  placePlayer(to)
}
export function redeem(raw: string): { ok: boolean; text: string; pet?: string; admin?: boolean } {
  const code = raw.trim().toLocaleUpperCase('en-US')
  const g = useGame.getState()
  if (digest('yumakya:' + code) === ADMIN) {
    g.setAdmin({ on: true })
    sfx.fanfare(1)
    return { ok: true, text: 'Admin modu açıldı!', admin: true }
  }
  const r = Object.hasOwn(CODES, code) ? CODES[code] : undefined
  if (!r) return { ok: false, text: code ? 'Geçersiz kod!' : 'Bir kod yaz.' }
  if (g.codes.includes(code)) return { ok: false, text: 'Bu kod zaten kullanıldı!' }
  useGame.setState({ codes: [...g.codes, code] })
  if (r.coins || r.gems) g.earn(0, r.coins ?? 0, r.gems ?? 0)
  for (const [b, s] of Object.entries(r.boosts ?? {})) g.addBoost(b as 'coin', s)
  if (r.pet) {
    g.addPets([newPet(r.pet)], [r.pet])
    const t = PET_BY_ID[r.pet].tier
    sfx.fanfare(t === 'ulu' ? 3 : t === 'dev' ? 2 : 1)
  } else sfx.unlock()
  if (r.hints) useUI.setState({ hints: true })
  return { ok: true, text: r.text, pet: r.pet }
}
export function rebirth() {
  collectAll()
  if (!applyRebirth()) return sfx.error()
  rt.world = -1
  enterWorld(0, zoneSpawn(0))
  rt.cam.yaw = 0
  rt.yaw = Math.PI
  useUI.setState({ panel: null, from: null })
  sfx.fanfare(3)
  banner(`${readKey(useGame.getState(), 'rebirth')}. Doğuş`, 'YENİDEN DOĞDUN')
}
export function resetGame() {
  toggleFly(false)
  if (rt.riding) dismount()
  rt.board = false
  rt.loot.length = 0
  rt.bankC = rt.bankG = 0
  useGame.getState().reset()
  useUI.setState({ panel: null, hatch: null, autoHatch: null, board: false, help: true, inSecret: null })
  rt.world = -1
  syncPets()
  enterWorld(0, zoneSpawn(0))
}
