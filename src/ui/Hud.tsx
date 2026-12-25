import { ArrowDown, ArrowUp, Feather, Flame, LogOut, Lock, Menu, PawPrint, ShieldCheck, Zap } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { initAudio, sfx } from '../audio/sfx'
import { EGG_BY_ID, effectiveOdds, fmtChance } from '../data/eggs'
import { BOOSTS, fmt, fmtTime, type BoostId } from '../data/meta'
import { PET_BY_ID, RARITIES, TIERS } from '../data/pets'
import { MAIN, NPCS } from '../data/quests'
import { WORLDS, zoneCost, zoneCurrency, ZONES } from '../data/worlds'
import { eggLocked, hatchEgg, interact, stopAuto, toggleAuto, toggleBoard, toggleFly, toggleRide } from '../game/actions'
import { leaveTower, popRage } from '../game/events'
import { mainStep, questDone, rewardText } from '../game/progress'
import { endRace } from '../game/race'
import { rt } from '../game/runtime'
import { adm, luckMult, useGame } from '../store/game'
import { setPanel, useUI } from '../store/ui'
import { hatchLayout, VIEW_H } from '../three/Hatch'
import { Btn, CoinIcon, Cost, GemIcon, isTouch, PetImg, petTitle, rarityBg } from './kit'

function Balance() {
  const world = useGame((s) => s.world)
  const coins = useGame((s) => s.coins[s.world])
  const gems = useGame((s) => s.gems)
  const boosts = useGame((s) => s.boosts)
  const pill = 'stitch flex min-w-32 items-center gap-2 rounded-2xl border-4 border-ink py-0.5 pl-1.5 pr-3 shadow-[0_4px_0_#3b2a4a] sm:min-w-40'
  return (
    <div className="absolute right-2 top-2 flex flex-col items-end gap-1.5 sm:right-4 sm:top-4">
      <div className={pill} style={{ background: WORLDS[world].color2 }} title={WORLDS[world].currency}>
        <CoinIcon world={world} size={30} />
        <span className="outline-text flex-1 text-right text-xl font-extrabold tabular-nums sm:text-2xl">{fmt(coins)}</span>
      </div>
      <div className={pill} style={{ background: '#2aa5d6' }} title="Gem">
        <GemIcon size={30} />
        <span className="outline-text flex-1 text-right text-xl font-extrabold tabular-nums sm:text-2xl">{fmt(gems)}</span>
      </div>
      {(Object.keys(BOOSTS) as BoostId[]).filter((b) => boosts[b] > 0).map((b) => (
        <div key={b} className="flex items-center gap-1 rounded-xl border-[3px] border-ink px-2 text-sm font-extrabold text-white" style={{ background: BOOSTS[b].color }}>
          <span className="outline-text outline-sm flex items-center gap-1">{BOOSTS[b].desc} {fmtTime(boosts[b])}</span>
        </div>
      ))}
    </div>
  )
}

/** Ekranda yalnızca Menü ve Hoverboard durur; geri kalan her şey menü panelinde */
function Corner() {
  const badge = useUI((s) => Object.values(s.badges).reduce((a, n) => a + (n ? 1 : 0), 0))
  const admin = useGame((s) => s.admin.on)
  return (<>
    {admin && (
      <button onClick={() => { sfx.click(); setPanel('admin') }} className="stitch absolute left-2 top-[72px] flex h-11 items-center gap-1.5 rounded-2xl border-4 border-ink bg-[#e2243c] px-2.5 text-white shadow-[0_4px_0_#3b2a4a] transition-transform hover:brightness-110 active:scale-95 sm:left-4 sm:top-20">
        <ShieldCheck size={22} strokeWidth={3} />
        <span className="outline-text outline-sm text-base font-extrabold">Admin</span>
      </button>
    )}
    <button onClick={() => { sfx.click(); setPanel('menu') }} className="stitch absolute left-2 top-2 flex h-14 items-center gap-2 rounded-2xl border-4 border-ink bg-[#ff7a59] px-3 text-white shadow-[0_4px_0_#3b2a4a] transition-transform hover:brightness-110 active:scale-95 sm:left-4 sm:top-4">
      <Menu size={28} strokeWidth={4} />
      <span className="outline-text text-xl font-extrabold">Menü</span>
      {badge > 0 && <span className="absolute -right-2 -top-2 z-10 grid h-7 w-7 place-items-center rounded-full border-[3px] border-ink bg-[#ff3f5f] text-sm font-extrabold">{badge}</span>}
    </button>
  </>)
}
function ActionBar() {
  const board = useUI((s) => s.board)
  const riding = useUI((s) => s.riding)
  const admin = useGame((s) => s.admin.on)
  const fly = useUI((s) => s.fly)
  const rage = useUI((s) => s.rage)
  const rageT = useUI((s) => s.rageT)
  const items: [string, string, string, boolean, ReactNode, () => void][] = [
    ...(rage >= 1 || rageT > 0 ? [[rageT > 0 ? `${rageT} sn` : 'COŞKU!', 'G', '#ff4b2b', rageT > 0, <Flame key="i" />, popRage] as [string, string, string, boolean, ReactNode, () => void]] : []),
    riding ? ['Petten İn', 'R', '#b45cff', true, <PawPrint key="i" />, () => toggleRide()] : ['Hoverboard', 'Q', '#4fc3ff', board, <Zap key="i" />, toggleBoard],
    ...(admin ? [[fly ? 'İn' : 'Uç', 'V', '#ff9f1c', fly, <Feather key="i" />, () => toggleFly()] as [string, string, string, boolean, ReactNode, () => void]] : []),
  ]
  return (
    <div className={`absolute bottom-3 flex gap-3 ${isTouch ? 'right-3 flex-row-reverse' : 'left-1/2 -translate-x-1/2'}`}>
      {items.map(([name, key, color, on, icon, fn]) => (
        <button key={key} aria-pressed={on} onClick={fn} style={{ background: key === 'G' ? 'linear-gradient(180deg,#ffb52e,#ff3f2f)' : on ? '#3fc562' : color }}
          className={`${key === 'G' && !on ? 'animate-bounce ' : ''}stitch relative flex h-16 w-[84px] flex-col items-center justify-center rounded-2xl border-4 border-ink text-white shadow-[0_4px_0_#3b2a4a] transition-transform hover:brightness-110 active:scale-95 [&>svg]:h-7 [&>svg]:w-7 [&>svg]:stroke-[3]`}>
          {icon}
          <span className="outline-text outline-sm text-[13px] font-extrabold leading-tight">{name}</span>
          {!isTouch && <span className="absolute -right-2 -top-2.5 z-10 grid h-6 w-6 place-items-center rounded-lg border-[3px] border-ink bg-white text-xs font-extrabold text-ink">{key}</span>}
        </button>
      ))}
    </div>
  )
}

/** Tek satırlık hedef: o an süren iş (yarış, kule, etkinlik) ya da sıradaki ana görev */
function Goal() {
  const s = useGame()
  const { race, tower, event, inSecret, zone, plaza } = useUI(useShallow((u) => ({ race: u.race, tower: u.tower, event: u.event, inSecret: u.inSecret, zone: u.zone, plaza: u.plaza })))
  if (inSecret !== null || !s.pets.length) return null
  const wrap = 'absolute left-1/2 top-[124px] w-[min(330px,94vw)] -translate-x-1/2 text-center md:top-3'
  const pill = 'pointer-events-none relative overflow-hidden rounded-2xl border-4 border-ink px-3 py-0.5 text-white shadow-[0_4px_0_#3b2a4a]'
  if (race || tower)
    return (
      <div className={wrap}>
        <div className={pill} style={{ background: race ? '#2f8fe0' : '#6a4fd1' }}>
          <span className="outline-text text-2xl font-extrabold tabular-nums">{race ? `${race.t.toFixed(1)} sn · ${race.i}/${race.n}` : `${tower!.floor}. Kat · ${tower!.left} sn`}</span>
        </div>
        <Btn className="mt-2" color="#ff5f6d" onClick={() => (race ? endRace('Yarıştan çıktın') : leaveTower())}><LogOut size={17} strokeWidth={3} />Çık</Btn>
      </div>
    )
  if (event)
    return (
      <div className={wrap}>
        <div className={pill} style={{ background: '#e2476a' }}>
          <span className="outline-text block text-xl font-extrabold leading-tight">{event.name} · {event.left} sn</span>
          <span className="outline-text outline-sm text-sm font-extrabold">{event.note}</span>
        </div>
      </div>
    )
  const m = mainStep(s)
  if (!m) return <div className={`${wrap} pointer-events-none hidden md:block`}><div className="outline-text text-2xl font-extrabold">{plaza ? 'Yumurta Meydanı' : ZONES[zone].name}</div></div>
  const gate = m.key === 'zone' && m.need === s.maxZone + 1
  const cur = zoneCurrency(m.need)
  const have = gate ? s.coins[cur] : questDone(s, m, s.main.from)
  const need = gate ? zoneCost(m.need) : m.need
  const f = Math.min(1, have / need)
  return (
    <div className={wrap}>
      <button aria-label={`Görev: ${m.text}`} onClick={() => { sfx.click(); setPanel('quests') }} className="relative w-full overflow-hidden rounded-2xl border-4 border-ink bg-[#6a5478] px-3 py-0.5 text-white shadow-[0_4px_0_#3b2a4a] active:scale-[.98]">
        <span className="absolute inset-y-0 left-0 bg-[#3fb865] transition-[width]" style={{ width: `${f * 100}%` }} />
        <span className="outline-text outline-sm relative block text-lg font-extrabold leading-tight">{gate && f >= 1 ? `${m.text}: hazır!` : m.text}</span>
        <span className="outline-text outline-sm relative block truncate text-sm font-extrabold leading-tight">{fmt(Math.min(have, need))}/{fmt(need)}{s.main.i < MAIN.length ? ` · ${rewardText(s, m.reward)}` : ''}</span>
      </button>
    </div>
  )
}

function EggCard({ id }: { id: string }) {
  const egg = EGG_BY_ID[id]
  const s = useGame()
  const auto = useUI((u) => u.autoHatch)
  const [n, setN] = useState(1)
  const odds = effectiveOdds(egg, luckMult(s))
  const have = new Set(s.index)
  const free = adm(s).free
  const cost = free ? 0 : egg.cost
  const coins = s.coins[egg.world]
  const shut = eggLocked(id, s.maxZone)
  return (
    <div className={`anim-pop stitch stitch-dark absolute left-1/2 ${isTouch ? 'bottom-[168px]' : 'bottom-24'} w-[min(430px,96vw)] -translate-x-1/2 rounded-[26px] border-4 border-ink bg-cream p-3 shadow-[0_6px_0_#3b2a4a] md:bottom-auto md:left-auto md:right-4 md:top-1/2 md:-translate-y-1/2 md:translate-x-0`}>
      <div className="relative z-10">
        <div className="mb-2 flex items-center justify-between rounded-xl border-4 border-ink px-3" style={{ background: egg.secret ? '#7a3fd1' : '#ff7a59' }}>
          <span className="outline-text text-xl font-extrabold">{egg.name}</span>
          <span className="outline-text outline-sm text-lg font-extrabold">{free ? 'Bedava' : <Cost world={egg.world} n={egg.cost} />}</span>
        </div>
        <div className={`grid gap-1.5 ${egg.pool.length > 6 ? 'grid-cols-4' : 'grid-cols-3'}`}>
          {odds.map((o) => {
            const d = PET_BY_ID[o.pet]
            return (
              <div key={o.pet} style={rarityBg(o.pet)} className="relative flex flex-col items-center overflow-hidden rounded-xl border-[3px] border-ink" title={have.has(o.pet) ? `${d.name} (${RARITIES[d.rarity].label})` : 'Keşfedilmedi'}>
                {d.tier !== 'normal' && <span className="absolute left-0.5 top-0.5 z-10 rounded border-2 border-ink bg-white px-1 text-[10px] font-extrabold leading-3">{TIERS[d.tier].label}</span>}
                <PetImg id={o.pet} hidden={!have.has(o.pet)} className="h-14 w-14 md:h-[68px] md:w-[68px]" />
                <span className="w-full bg-ink/85 text-center text-sm font-extrabold text-white">{fmtChance(o.chance)}</span>
              </div>
            )
          })}
        </div>
        {shut ? (
          <div className="mt-2 flex items-center justify-center gap-2 rounded-2xl border-4 border-ink bg-[#d8cbd9] p-2 text-center text-lg font-extrabold leading-tight">
            <Lock size={24} strokeWidth={3} className="shrink-0" />Kilitli! Önce {ZONES[egg.zone].name} bölgesini aç.
          </div>
        ) : (<>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {[1, 3, 8].map((k) => {
            const locked = k === 8 && !s.upgrades.multi && !s.admin.on
            return (
              <Btn key={k} color={n === k ? '#2fae54' : '#5fd068'} disabled={locked || coins < cost * k} title={locked ? 'Yükseltmeler menüsünden açılır' : undefined} onClick={() => { setN(k); hatchEgg(id, k) }}>
                {k}x Aç{k === 1 && !isTouch && <kbd className="text-xs">(E)</kbd>}{locked && <span className="text-xs">Kilitli</span>}
              </Btn>
            )
          })}
        </div>
        <Btn className="mt-1.5 w-full" color={auto ? '#ff5f6d' : '#4fc3ff'} disabled={!auto && coins < cost} onClick={() => toggleAuto(id, n)}>{auto ? 'Auto-Hatch durdur' : `Auto-Hatch (${n}x)`}</Btn>
        </>)}
      </div>
    </div>
  )
}
function Nearby() {
  const n = useUI((s) => s.nearby)
  const hatch = useUI((s) => s.hatch)
  const max = useGame((s) => s.maxZone)
  if (!n || hatch) return null
  if (n.type === 'egg') return <EggCard key={n.egg} id={n.egg!} />
  const locked = (n.type === 'gate' || n.type === 'portal') && n.zone! > max
  return (
    <div className="anim-pop absolute bottom-44 left-1/2 w-max max-w-[96vw] -translate-x-1/2 text-center">
      {locked && n.zone! > max + 1 ? (
        <div className="outline-text text-xl font-extrabold">Önce {ZONES[max + 1].name} bölgesini aç</div>
      ) : (
        <Btn color={locked ? '#ff8f1c' : '#5fd068'} className="px-5 py-2 text-xl whitespace-nowrap" onClick={interact}>
          {!isTouch && <kbd className="grid h-8 w-8 place-items-center rounded-lg border-[3px] border-ink bg-white text-lg text-ink [-webkit-text-stroke:0]">E</kbd>}
          {locked ? <>{ZONES[n.zone!].name} aç <Cost world={zoneCurrency(n.zone!)} n={zoneCost(n.zone!)} /></> : n.type === 'portal' ? `${WORLDS[ZONES[n.zone!].world].name} dünyasına git` : n.type === 'npc' ? `${NPCS[n.zone!].name} ile konuş` : n.label}
        </Btn>
      )}
    </div>
  )
}

function HatchLabels() {
  const h = useUI((s) => s.hatch)
  const phase = useUI((s) => s.hatchPhase)
  const auto = useUI((s) => s.autoHatch)
  const [asp, setAsp] = useState(innerWidth / innerHeight)
  useEffect(() => {
    const f = () => setAsp(innerWidth / innerHeight)
    addEventListener('resize', f)
    return () => removeEventListener('resize', f)
  }, [])
  if (!h) return null
  const pos = hatchLayout(h.results.length, asp)
  const u = 100 / VIEW_H
  const top = h.results.map((r) => PET_BY_ID[r.pet.d]).filter((d) => d.tier !== 'normal').sort((a, b) => TIERS[b.tier].ratio - TIERS[a.tier].ratio)[0]
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {phase === 'reveal' && h.results.map((r, i) => {
        const d = PET_BY_ID[r.pet.d]
        const p = pos[i]
        return (
          <div key={r.pet.u} className="anim-pop absolute w-0" style={{ left: `calc(50% + ${p.x * u}vh)`, top: `min(calc(50% - ${(p.y - p.s * 1.15) * u}vh), calc(100% - 74px))` }}>
            <div className="flex w-52 -translate-x-1/2 flex-col items-center text-center" style={{ zoom: Math.max(0.62, Math.min(1.25, p.s)) }}>
              <span className="outline-text text-2xl font-extrabold leading-tight">{petTitle(r.pet)}</span>
              <span className="outline-text outline-sm text-lg font-extrabold leading-tight" style={{ color: RARITIES[d.rarity].color }}>{RARITIES[d.rarity].label}</span>
              {(r.isNew || r.deleted) && <span className={`mt-0.5 rounded-lg border-[3px] border-ink px-2 text-sm font-extrabold ${r.deleted ? 'bg-[#ffb3b9]' : 'bg-[#ffe14d]'}`}>{r.deleted ? 'Otomatik silindi' : 'YENİ!'}</span>}
            </div>
          </div>
        )
      })}
      {phase === 'reveal' && top && (
        <div className="anim-pop absolute inset-x-0 top-[6%] text-center">
          <div className="rainbow-text text-4xl font-extrabold sm:text-6xl">{TIERS[top.tier].label} PET ÇIKTI!</div>
          <div className="outline-text text-2xl font-extrabold">{top.name}</div>
        </div>
      )}
      {!auto && phase !== 'reveal' && <div className="outline-text outline-sm absolute inset-x-0 bottom-4 text-center text-base font-extrabold">{isTouch ? 'Geçmek için dokun' : 'Geçmek için tıkla ya da E'}</div>}
      {auto && <div className="pointer-events-auto absolute inset-x-0 bottom-28 flex justify-center"><Btn color="#ff5f6d" className="px-6 text-lg" onClick={stopAuto}>Auto-Hatch durdur</Btn></div>}
    </div>
  )
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const id = useRef<number | null>(null)
  const fly = useUI((s) => s.fly)
  const still = () => void (rt.lift = 0)
  const set = (x: number, y: number) => {
    rt.joy.x = x
    rt.joy.y = -y
    if (knob.current) knob.current.style.transform = `translate(${x * 42}px, ${y * 42}px)`
  }
  const move = (e: React.PointerEvent) => {
    if (e.pointerId !== id.current) return
    const r = base.current!.getBoundingClientRect()
    let x = (e.clientX - r.left - r.width / 2) / 50
    let y = (e.clientY - r.top - r.height / 2) / 50
    const l = Math.hypot(x, y)
    if (l > 1) {
      x /= l
      y /= l
    }
    set(x, y)
  }
  const end = (e: React.PointerEvent) => {
    if (e.pointerId !== id.current) return
    id.current = null
    set(0, 0)
  }
  useEffect(() => () => void (rt.joy.x = rt.joy.y = 0), [])
  return (
    <>
      <div ref={base} className="absolute bottom-6 left-5 grid h-32 w-32 touch-none place-items-center rounded-full border-4 border-ink/70 bg-white/35"
        onPointerDown={(e) => { initAudio(); id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <div ref={knob} className="stitch h-14 w-14 rounded-full border-4 border-ink bg-[#ff8f70]" />
      </div>
      <button aria-label={fly ? 'Yüksel' : 'Zıpla'} className="absolute bottom-[92px] right-3 grid h-16 w-16 touch-none place-items-center rounded-full border-4 border-ink bg-[#5fd068] text-white active:scale-90" onPointerDown={() => { rt.jump = true; rt.lift = fly ? 1 : 0 }} onPointerUp={still} onPointerCancel={still} onPointerLeave={still}><ArrowUp size={34} strokeWidth={4} /></button>
      {fly && <button aria-label="Alçal" className="absolute bottom-[92px] right-[84px] grid h-16 w-16 touch-none place-items-center rounded-full border-4 border-ink bg-[#ff9f1c] text-white active:scale-90" onPointerDown={() => (rt.lift = -1)} onPointerUp={still} onPointerCancel={still} onPointerLeave={still}><ArrowDown size={34} strokeWidth={4} /></button>}
    </>
  )
}

function Toasts() {
  const ts = useUI((s) => s.toasts)
  const b = useUI((s) => s.banner)
  return (
    <>
      {b && (
        <div key={b.key} className="anim-drop pointer-events-none absolute inset-x-0 top-[250px] text-center md:top-[28%]">
          <div className="outline-text text-lg font-extrabold" style={{ color: '#ffe14d' }}>{b.sub}</div>
          <div className="outline-text text-4xl font-extrabold leading-none [-webkit-text-stroke-width:8px] sm:text-6xl">{b.title}</div>
        </div>
      )}
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[196px] z-40 flex flex-col items-center gap-1.5 px-2 text-center md:top-28">
        {ts.map((t) => (
          <div key={t.id} className={`anim-pop rounded-2xl border-4 border-ink px-4 py-1 font-extrabold shadow-[0_4px_0_#3b2a4a] ${t.kind === 'bad' ? 'anim-shake bg-[#ffb3b9]' : t.kind === 'good' ? 'bg-[#a8f0b4]' : 'bg-white'}`}>{t.text}</div>
        ))}
      </div>
    </>
  )
}
function closeHelp() {
  initAudio()
  sfx.unlock()
  useGame.setState({ seenHelp: true })
  useUI.setState({ help: false })
}
/** Oyun başka sekmede sürüyorsa bu sekme kayda dokunmaz */
export function OtherTab() {
  if (!useUI((s) => s.otherTab)) return null
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-ink/70 p-4">
      <div className="max-w-md rounded-[28px] border-4 border-ink bg-cream p-5 text-center">
        <p className="mb-3 text-xl font-extrabold">Oyun başka bir sekmede açık. Kaydın karışmasın diye burası durdu.</p>
        <Btn className="px-8 py-2 text-xl" onClick={() => location.reload()}>Burada devam et</Btn>
      </div>
    </div>
  )
}
function Help() {
  const open = useUI((s) => s.help)
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (!['Enter', 'NumpadEnter', 'Space', 'KeyE', 'Escape'].includes(e.code)) return
      e.preventDefault()
      closeHelp()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open])
  const seen = useGame((s) => s.seenHelp)
  if (!open) return null
  const rows: [string, string][] = isTouch
    ? [['Sol çubuk', 'Yürü'], ['Sürükle', 'Kamerayı çevir'], ['İki parmak', 'Yakınlaş, uzaklaş'], ['Nesneye dokun', 'Petlerini saldırt']]
    : [['WASD', 'Yürü'], ['Boşluk', 'Zıpla'], ['Fareyi sürükle', 'Kamerayı çevir'], ['Tekerlek', 'Yakınlaş, uzaklaş'], ['Nesneye tıkla', 'Petlerini saldırt'], ['Petine tıkla', 'Sev'], ['E', 'Yumurta aç, kapı aç, kullan'], ['Q', 'Ücretsiz hoverboard'], ['M', 'Menü'], ['G', 'Coşku doluysa patlat'], ['F / B / R', 'Otomatik saldırı, en iyileri tak, Dev pete bin']]
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/45 p-3" onPointerDown={(e) => e.target === e.currentTarget && closeHelp()}>
      <div className="anim-pop stitch stitch-dark scroll max-h-full w-full max-w-lg rounded-[30px] border-4 border-ink bg-cream p-6 text-center shadow-[0_8px_0_#3b2a4a]">
        <div className="relative z-10">
          <h1 className="rainbow-text text-6xl font-extrabold leading-none">YUMAKYA</h1>
          <p className="mb-3 text-lg font-bold">Kır, topla, yumurta aç, en dev peti bul!</p>
          {!seen ? (
            <p className="mb-4 text-lg font-semibold">{isTouch ? 'Sol çubukla yürü. Petlerin kendiliğinden saldırır.' : 'WASD ile yürü. Petlerin kendiliğinden saldırır.'}<br />Diğer her şey sol üstteki Menü'de.</p>
          ) : (
          <dl className="mb-4 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-left font-bold">
            {rows.map(([k, v]) => (
              <div key={k} className="contents"><dt className="rounded-lg border-[3px] border-ink bg-white px-2 text-center">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          )}
          <Btn color="#5fd068" className="px-12 py-2 text-3xl" onClick={closeHelp}>OYNA</Btn>
        </div>
      </div>
    </div>
  )
}
function SecretBar() {
  const p = useUI((s) => s.secretProgress)
  if (!p) return null
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/3 w-64 -translate-x-1/2 text-center">
      <div className="outline-text text-lg font-extrabold" style={{ color: '#39ff88' }}>Bağlanıyor…</div>
      <div className="h-6 overflow-hidden rounded-full border-4 border-ink bg-[#0c1512]"><div className="h-full bg-[#39ff88]" style={{ width: `${p * 100}%` }} /></div>
    </div>
  )
}

export function Hud() {
  const hatching = useUI((s) => s.hatch !== null)
  const help = useUI((s) => s.help)
  // karşılama penceresi açıkken arkada düğme kalabalığı olmasın
  if (help) return null
  return (
    <div className="pointer-events-none absolute inset-0 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_nav]:pointer-events-auto">
      <Balance />
      {!hatching && (
        <>
          <Corner />
          <ActionBar />
          <Goal />
          <SecretBar />
          {isTouch && <div className="[&>div]:pointer-events-auto"><Joystick /></div>}
        </>
      )}
      <Nearby />
      <HatchLabels />
      <Toasts />
    </div>
  )
}
export { Help }
