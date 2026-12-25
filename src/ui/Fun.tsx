import { Award, CalendarDays, Dices, Flag, Gift, MessageCircle, RefreshCw, ScrollText, Shirt, Star, TowerControl, Check } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { sfx } from '../audio/sfx'
import { HAIRS, LOOKS, lookKey, OUTFITS, SKINS, type LookSlot } from '../data/looks'
import { DAILY, fmt, fmtTime, PLAY_GIFTS, REBIRTH, REBIRTH_MAX, REBIRTH_PETS, rebirthCost, WHEEL, WHEEL_FREE } from '../data/meta'
import { PET_BY_ID, STARTERS } from '../data/pets'
import { ACHIEVEMENTS, MAIN, NPCS, STAR_REWARDS, type Quest } from '../data/quests'
import { WORLDS, ZONES } from '../data/worlds'
import { rebirth } from '../game/actions'
import { enterTower, FLOOR_SECS, floorHp, floorReward, towerStart } from '../game/events'
import { achReady, canStreak, claimAch, claimDaily, claimGift, claimStars, claimStreak, dailyQuests, giftReady, hasLook, mainStep, npcAccept, npcClaim, npcReady, npcState, pickStarter, questDone, readKey, rebirthNeed, rewardText, spinWheel, starReady, wearLook, wheelFree } from '../game/progress'
import { MEDAL, MEDAL_C, medalTime, raceMedal, raceOpen, startRace } from '../game/race'
import { teamPower, useGame } from '../store/game'
import { setPanel, toast, useUI } from '../store/ui'
import { useLookThumb } from '../three/thumbs'
import { Btn, GemIcon, Panel, PetImg, rarityBg } from './kit'

const icon = (I: typeof Award) => <I size={28} strokeWidth={3} />
const card = 'rounded-2xl border-4 border-ink bg-white px-3 py-2'
const Bar = ({ f, text, color = '#5fe07a' }: { f: number; text: string; color?: string }) => (
  <div className="relative h-6 overflow-hidden rounded-full border-[3px] border-ink bg-[#6a5478]">
    <div className="absolute inset-y-0 left-0 transition-[width]" style={{ width: `${Math.min(1, f) * 100}%`, background: color }} />
    <span className="outline-text outline-sm absolute inset-0 text-center text-sm font-extrabold leading-[18px]">{text}</span>
  </div>
)
function QuestRow({ q, have, done, on, children }: { q: Quest; have: number; done?: boolean; on?: () => void; children?: ReactNode }) {
  const s = useGame()
  return (
    <div className={`${card} flex items-center gap-3 ${done ? 'opacity-60' : ''}`}>
      <div className="min-w-0 flex-1">
        <b className="block text-lg leading-tight">{q.text}</b>
        <span className="text-sm font-bold text-[#9a5a00]">Ödül: {rewardText(s, q.reward)}</span>
        {!done && <Bar f={have / q.need} text={`${fmt(have)}/${fmt(q.need)}`} />}
      </div>
      {children ?? (done ? <Check size={30} strokeWidth={5} className="text-[#2fb457]" /> : <Btn disabled={have < q.need} onClick={on}>Al</Btn>)}
    </div>
  )
}
export function QuestsPanel() {
  const s = useGame()
  const m = mainStep(s)
  const npcs = NPCS.map((n, z) => ({ n, z, st: npcState(s, z), q: n.quests[npcState(s, z).i] })).filter((o) => o.z <= Math.max(s.maxZone, s.stats.bestZone ?? 0))
  return (
    <Panel title="Görevler" icon={icon(ScrollText)} color="#ff8f1c" wide>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="space-y-2">
          <h3 className="text-xl font-extrabold">Ana görev {Math.min(s.main.i + 1, MAIN.length)}/{MAIN.length}</h3>
          {m ? <QuestRow q={m} have={questDone(s, m, s.main.from)}><span /></QuestRow> : <p className={`${card} font-bold`}>Bütün ana görevleri bitirdin!</p>}
          <h3 className="pt-2 text-xl font-extrabold">Bugünün görevleri</h3>
          {dailyQuests(s).map((d) => <QuestRow key={d.q.id} q={d.q} have={d.have} done={d.done} on={() => claimDaily(d.q.id)} />)}
        </section>
        <section className="space-y-2">
          <h3 className="text-xl font-extrabold">Kasabalılar</h3>
          {npcs.map(({ n, z, st, q }) => (
            <div key={z} className={`${card} flex items-center gap-2`}>
              <div className="min-w-0 flex-1">
                <b className="block leading-tight">{n.name} <span className="text-sm font-semibold">({ZONES[z].name})</span></b>
                <span className="text-sm font-bold">{!q ? 'Bütün işleri bitti' : st.on ? `${q.text}: ${fmt(questDone(s, q, st.from))}/${fmt(q.need)}` : 'Seni bekliyor, konuş'}</span>
              </div>
              {npcReady(s, z) ? <Btn onClick={() => npcClaim(z)}>Al</Btn> : !q && <Check size={26} strokeWidth={5} className="text-[#2fb457]" />}
            </div>
          ))}
        </section>
      </div>
    </Panel>
  )
}

export function NpcPanel() {
  const z = useUI((u) => u.npc)
  const s = useGame()
  const n = NPCS[z]
  const st = npcState(s, z)
  const q = n.quests[st.i]
  const ready = npcReady(s, z)
  return (
    <Panel title={n.name} icon={icon(MessageCircle)} color={ZONES[z].theme.edge}>
      <p className="mb-3 rounded-2xl border-4 border-ink bg-white p-3 text-lg font-bold">{!q ? n.bye : ready ? n.mid : st.on ? 'Henüz bitmedi, devam et!' : st.i ? n.mid : n.hello}</p>
      {q && (
        <QuestRow q={q} have={st.on || q.abs ? questDone(s, q, st.from) : 0}>
          {ready ? <Btn onClick={() => npcClaim(z)}>Ödülü al</Btn> : st.on ? <Btn color="#8f86a8" onClick={() => setPanel(null)}>Tamam</Btn> : <Btn color="#4fc3ff" onClick={() => npcAccept(z)}>Kabul et</Btn>}
        </QuestRow>
      )}
      <p className="mt-2 text-center text-sm font-bold">Görev {Math.min(st.i + 1, 3)}/3</p>
    </Panel>
  )
}

export function GiftsPanel() {
  const s = useGame()
  const can = canStreak(s)
  const day = s.daily.streak % DAILY.length
  const g = s.daily.gifts
  return (
    <Panel title="Hediyeler" icon={icon(Gift)} color="#ff5fa8" wide>
      <h3 className="flex items-center gap-1.5 text-xl font-extrabold"><CalendarDays size={22} strokeWidth={3} />Günlük hediye</h3>
      <div className="my-2 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
        {DAILY.map((r, i) => {
          const got = i < day || (!can && i === day - 1) || (!can && day === 0 && s.daily.streak > 0)
          return (
            <div key={i} className={`flex min-h-24 flex-col items-center justify-between rounded-2xl border-4 border-ink p-1.5 text-center ${got ? 'bg-[#c9f5d2]' : can && i === day ? 'bg-[#ffe14d]' : 'bg-white'}`}>
              <b>{i + 1}. gün</b>
              {r.pet && <PetImg id={r.pet} className="h-12 w-12" />}
              <span className="text-sm font-bold leading-tight">{rewardText(s, r)}</span>
              {got && <Check size={18} strokeWidth={5} className="text-[#2fb457]" />}
            </div>
          )
        })}
      </div>
      <Btn color="#5fd068" className="w-full py-2 text-lg" disabled={!can} onClick={claimStreak}>{can ? 'Bugünkü hediyeyi al' : 'Yarın yine gel'}</Btn>
      <h3 className="mt-4 text-xl font-extrabold">Oynadıkça hediye ({Math.floor(s.daily.secs / 60)} dk)</h3>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PLAY_GIFTS.map((p, i) => (
          <button key={p.min} disabled={i !== g || !giftReady(s)} onClick={claimGift} className={`min-h-20 rounded-2xl border-4 border-ink p-1.5 text-center active:scale-95 ${i < g ? 'bg-[#c9f5d2]' : i === g && giftReady(s) ? 'bg-[#ffe14d]' : 'bg-white'}`}>
            <b className="block">{i < g ? 'Alındı' : i === g && giftReady(s) ? 'AL!' : i === g ? fmtTime(Math.max(0, p.min * 60 - s.daily.secs)) : `${p.min} dk`}</b>
            <span className="text-sm font-bold leading-tight">{rewardText(s, p.r)}</span>
          </button>
        ))}
      </div>
    </Panel>
  )
}

export function WheelPanel() {
  const s = useGame()
  const [rot, setRot] = useState(0)
  const [busy, setBusy] = useState(false)
  const [won, setWon] = useState('')
  const [now, setNow] = useState(Date.now())
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => {
      clearInterval(t)
      clearTimeout(timer.current)
    }
  }, [])
  const free = wheelFree(s)
  const spin = () => {
    const text = WHEEL.map((w) => rewardText(useGame.getState(), w.r))
    const i = spinWheel()
    if (i < 0) return
    setBusy(true)
    setWon('')
    sfx.warp()
    setRot((r) => Math.ceil(r / 360) * 360 + 1440 + 360 - (i * 45 + 22.5))
    timer.current = setTimeout(() => {
      setBusy(false)
      setWon(text[i])
      sfx.win()
    }, 2600)
  }
  const grad = WHEEL.map((w, i) => `${w.color} ${i * 45}deg ${(i + 1) * 45}deg`).join(',')
  const pct = (w: number) => '%' + Math.round((w / WHEEL.reduce((a, x) => a + x.w, 0)) * 100)
  return (
    <Panel title="Şans Çarkı" icon={icon(Dices)} color="#ff4fa8">
      <div className="relative mx-auto aspect-square w-full max-w-[320px]">
        <div className="absolute left-1/2 top-[-6px] z-10 h-0 w-0 -translate-x-1/2 border-x-[16px] border-t-[28px] border-x-transparent border-t-ink" />
        <div className="absolute inset-2 rounded-full border-[6px] border-ink" style={{ background: `conic-gradient(${grad})`, transform: `rotate(${rot}deg)`, transition: busy ? 'transform 2.5s cubic-bezier(.12,.7,.15,1)' : 'none' }}>
          {WHEEL.map((w, i) => (
            <span key={w.name} className="outline-text outline-sm absolute left-1/2 top-1/2 origin-left text-[13px] font-extrabold leading-none" style={{ transform: `rotate(${i * 45 + 22.5 - 90}deg) translate(38px, -50%)` }}>{w.name}</span>
          ))}
          <span className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-ink bg-white" />
        </div>
      </div>
      <div aria-live="polite" className="my-2 min-h-8 text-center text-xl font-extrabold">{won && `Kazandın: ${won}`}</div>
      <Btn color="#5fd068" className="w-full py-2 text-xl" disabled={busy || (!free && !s.tickets)} onClick={spin}>{free ? 'Bedava çevir!' : `Biletle çevir (${s.tickets})`}</Btn>
      {!free && <p className="mt-1 text-center font-bold">Sonraki bedava çevirme: {fmtTime(Math.max(0, WHEEL_FREE - (now - s.wheelAt) / 1000))}</p>}
      <p className="mt-2 text-center text-xs font-semibold">{WHEEL.map((w) => `${w.name} ${pct(w.w)}`).join(' · ')}</p>
    </Panel>
  )
}

export function AchPanel() {
  const s = useGame()
  const gift = STAR_REWARDS[s.starGifts]
  return (
    <Panel title="Başarılar" icon={icon(Award)} color="#f0a800" wide>
      <div className={`${card} mb-3 bg-[#fff3b8]`}>
        <b className="flex items-center gap-1.5 text-lg"><Star size={22} strokeWidth={3} fill="#ffd23f" />Gizli Yıldızlar {s.stars.length}/36</b>
        <p className="text-sm font-semibold">Her bölgede 3 tane var: biri büyük yapının tepesinde, biri köşede, biri sağdaki parkurda.</p>
        <div className="my-1.5 grid grid-cols-6 gap-1 sm:grid-cols-12">
          {ZONES.map((z) => <span key={z.id} title={z.name} className="rounded-lg border-2 border-ink bg-white text-center text-sm font-bold">{z.id + 1}: {readKey(s, 'star' + z.id)}/3</span>)}
        </div>
        {gift ? <div className="flex items-center gap-2"><div className="flex-1"><Bar f={s.stars.length / gift.need} color="#ffd23f" text={`${gift.need} yıldız: ${gift.text}`} /></div><Btn disabled={!starReady(s)} onClick={claimStars}>Al</Btn></div> : <b>Bütün yıldız ödüllerini aldın!</b>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {ACHIEVEMENTS.map((a) => {
          const i = s.ach[a.id] ?? 0
          const full = i >= a.steps.length
          const need = a.steps[Math.min(i, a.steps.length - 1)]
          const have = Math.min(need, readKey(s, a.key))
          return (
            <div key={a.id} className={`${card} flex items-center gap-2`}>
              <div className="min-w-0 flex-1">
                <b className="block leading-tight">{a.name} <span className="text-[#f0a800]">{'★'.repeat(i)}</span><span className="text-[#cbbfd2]">{'★'.repeat(a.steps.length - i)}</span></b>
                <span className="text-sm font-semibold">{fmt(need)} {a.text}</span>
                {!full && <Bar f={have / need} text={`${fmt(have)}/${fmt(need)}`} />}
              </div>
              {full ? <Check size={28} strokeWidth={5} className="text-[#2fb457]" /> : <Btn disabled={!achReady(s, a.id)} onClick={() => claimAch(a.id)}><GemIcon size={18} />{fmt(a.gems[i])}</Btn>}
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

const SLOTS: [LookSlot, string][] = [['outfit', 'Kıyafet'], ['hat', 'Şapka'], ['back', 'Sırt']]
export function LookPanel() {
  const s = useGame()
  const [slot, setSlot] = useState<LookSlot>('outfit')
  const url = useLookThumb(s.look)
  const dots = (list: string[], cur: string, k: 'skin' | 'hair', name: string) => (
    <div className="flex flex-wrap items-center gap-1.5"><b className="w-12">{name}</b>{list.map((c) => (
      <button key={c} aria-label={`${name} ${c}`} aria-pressed={cur === c} onClick={() => { sfx.click(); useGame.setState({ look: { ...s.look, [k]: c } }) }} style={{ background: c }} className={`h-8 w-8 rounded-full border-4 active:scale-90 ${cur === c ? 'border-[#2fb457]' : 'border-ink'}`} />
    ))}</div>
  )
  return (
    <Panel title="Görünüş" icon={icon(Shirt)} color="#4fc3ff" wide>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="shrink-0 text-center">
          <div className="mx-auto grid h-52 w-44 place-items-center rounded-2xl border-4 border-ink bg-[radial-gradient(circle_at_50%_35%,#ffffff,#a8e4ff)]">{url && <img src={url} alt="Karakterin" className="h-48" />}</div>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          {dots(SKINS, s.look.skin, 'skin', 'Ten')}
          {dots(HAIRS, s.look.hair, 'hair', 'Saç')}
          <div className="grid grid-cols-3 gap-1.5">{SLOTS.map(([k, n]) => <button key={k} aria-pressed={slot === k} onClick={() => { sfx.click(); setSlot(k) }} className={`rounded-xl border-4 border-ink py-0.5 font-extrabold active:scale-95 ${slot === k ? 'bg-ink text-white' : 'bg-white'}`}>{n}</button>)}</div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
            {LOOKS.filter((i) => i.slot === slot).map((i) => {
              const k = lookKey(i)
              const own = hasLook(s, k)
              const on = s.look[slot] === i.id
              const o = i.slot === 'outfit' ? OUTFITS[i.id as keyof typeof OUTFITS] : null
              return (
                <button key={k} onClick={() => wearLook(k)} aria-pressed={on} className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl border-4 p-1 active:scale-95 ${on ? 'border-[#2fb457] bg-[#dcffe3]' : own ? 'border-ink bg-white' : 'border-ink bg-[#e6dfe8]'}`}>
                  {o && <span className="h-4 w-full rounded-full border-2 border-ink" style={{ background: `linear-gradient(90deg, ${o.top} 40%, ${o.pants} 40% 80%, ${o.shoe} 80%)` }} />}
                  <b className="leading-tight">{i.name}</b>
                  <span className="flex items-center gap-1 text-sm font-bold">{on ? 'Giyili' : own ? 'Giy' : i.gems ? <><GemIcon size={16} />{i.gems}</> : i.stars ? `${i.stars} yıldız` : i.how}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </Panel>
  )
}

export function RebirthPanel() {
  const s = useGame()
  const [ask, setAsk] = useState(false)
  const need = rebirthNeed(s)
  const n = s.rebirth
  return (
    <Panel title="Yeniden Doğuş" icon={icon(RefreshCw)} color="#b45cff">
      <p className="text-center text-2xl font-extrabold">Seviye {n}/{REBIRTH_MAX}</p>
      <div className="my-2 grid grid-cols-2 gap-2 text-center font-bold">
        <div className={card}><b className="block text-[#2f9a4e]">Kalıcı kazanırsın</b>+%{REBIRTH.coin * 100} coin<br />+%{REBIRTH.damage * 100} hasar<br />+%{Math.round(REBIRTH.luck * 100)} şans{n < REBIRTH.slots && <><br />+1 pet slotu</>}{n === 0 && <><br />Kraliyet kıyafeti</>}{n === 2 && <><br />Ejder Kanadı</>}</div>
        <div className={card}><b className="block text-[#c5203f]">Sıfırlanır</b>Coinlerin<br />Bankadaki coin<br />Açtığın bölgeler</div>
      </div>
      <p className="mb-2 text-center font-bold">Petlerin, gemlerin, yükseltmelerin ve koleksiyonun sende kalır.</p>
      {REBIRTH_PETS[n + 1] && <div className={`${card} mb-2 flex items-center justify-center gap-3`}><PetImg id={REBIRTH_PETS[n + 1]} className="h-20 w-20" /><b>Hediye: {PET_BY_ID[REBIRTH_PETS[n + 1]].name}</b></div>}
      {ask ? <div className="grid grid-cols-2 gap-2"><Btn color="#8f86a8" className="py-2" onClick={() => setAsk(false)}>Vazgeç</Btn><Btn color="#b45cff" className="py-2" onClick={rebirth}>Evet, yeniden doğ</Btn></div>
        : <Btn color="#b45cff" className="w-full py-2 text-xl" disabled={!!need} onClick={() => setAsk(true)}>{need ?? `Yeniden doğ (${fmt(rebirthCost(n))} Gece Coin)`}</Btn>}
    </Panel>
  )
}

export function TowerPanel() {
  const s = useGame()
  const f = towerStart(s.tower)
  const can = teamPower(s) / 0.55 * FLOOR_SECS * 0.85 > floorHp(f)
  return (
    <Panel title="Sonsuz Kule" icon={icon(TowerControl)} color="#6a4fd1">
      <div className="space-y-2 text-center font-bold">
        <p className="text-lg">Her katta bir sandık var. {FLOOR_SECS} saniyede kır, üst kata çık!</p>
        <p className="text-3xl font-extrabold">En iyi kat: {s.tower}</p>
        <p className={card}>Başlangıç: {f}. kat, can {fmt(floorHp(f))}<br />Takım gücün: {fmt(teamPower(s))}</p>
        <p className="text-sm">Yeni kat ödülü: {rewardText(s, floorReward(s.tower + 1))}. Her 5 katta 1 bilet, 25. katta Robot Zırhı, 30. katta Koca Kule Muhafızı.</p>
        {!can && <p className="text-[#c5203f]">Takımın bu kat için biraz zayıf olabilir.</p>}
        <Btn color="#5fd068" className="w-full py-2 text-xl" onClick={enterTower}>Kuleye gir</Btn>
      </div>
    </Panel>
  )
}
export function RacePanel() {
  const s = useGame()
  const w = s.world
  const open = raceOpen(w, s.maxZone)
  return (
    <Panel title="Hoverboard Yarışı" icon={icon(Flag)} color="#2f8fe0">
      <div className="space-y-2 font-bold">
        <p className="text-center text-lg">Sarı halkaların hepsinden geç. Pist {WORLDS[w].name} dünyasının bütün bölgelerini dolaşır.</p>
        <div className="grid grid-cols-3 gap-2 text-center">{([3, 2, 1] as const).map((m) => <div key={m} className="rounded-2xl border-4 border-ink p-1.5" style={{ background: MEDAL_C[m] }}><b className="block">{MEDAL[m]}</b>{m > 1 ? `${medalTime(w, m as 2 | 3).toFixed(1)} sn` : 'Bitir'}</div>)}</div>
        <div className={card}>{WORLDS.map((o) => <div key={o.id} className="flex justify-between"><span>{o.name}</span><span>{s.races[o.id] ? `${s.races[o.id].toFixed(1)} sn, ${MEDAL[raceMedal(o.id, s.races[o.id])]}` : '-'}</span></div>)}</div>
        <Btn color="#5fd068" className="w-full py-2 text-xl" disabled={!open} onClick={startRace}>{open ? 'Yarışa başla' : `Önce ${ZONES[WORLDS[w].zones.at(-1)!].name} bölgesini aç`}</Btn>
      </div>
    </Panel>
  )
}

/** Yeni oyunda ilk pet seçimi */
export function StarterPick() {
  const help = useUI((s) => s.help)
  const need = useGame((s) => !s.pets.length && !s.vault.length && !s.index.length)
  const [sel, setSel] = useState(STARTERS[0])
  if (help || !need) return null
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/45 p-3">
      <div role="dialog" aria-label="İlk petini seç" className="anim-pop stitch stitch-dark scroll max-h-full w-full max-w-xl rounded-[30px] border-4 border-ink bg-cream p-5 text-center shadow-[0_8px_0_#3b2a4a]">
        <div className="relative z-10">
          <h2 className="mb-3 text-3xl font-extrabold">İlk petini seç!</h2>
          <div className="mb-4 grid grid-cols-3 gap-2 sm:gap-3">
            {STARTERS.map((id) => (
              <button key={id} aria-pressed={sel === id} onClick={() => { sfx.click(); setSel(id) }} style={rarityBg(id)} className={`overflow-hidden rounded-2xl border-4 transition-transform active:scale-95 ${sel === id ? 'scale-105 border-[#2fb457] ring-4 ring-[#5fe07a]' : 'border-ink'}`}>
                <PetImg id={id} className="mx-auto h-24 w-24 sm:h-32 sm:w-32" />
                <span className="block bg-ink/85 text-lg font-extrabold text-white">{PET_BY_ID[id].name}</span>
              </button>
            ))}
          </div>
          <Btn className="px-10 py-2 text-2xl" onClick={() => { pickStarter(sel); toast(`${PET_BY_ID[sel].name} artık senin dostun!`, 'good') }}>{PET_BY_ID[sel].name} ile başla</Btn>
        </div>
      </div>
    </div>
  )
}
