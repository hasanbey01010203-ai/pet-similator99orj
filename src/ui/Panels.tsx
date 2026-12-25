import { ArrowUpCircle, Award, Dices, Flag, Gift, RefreshCw, ScrollText, Shirt, TowerControl, BookOpen, Check, Crosshair, HelpCircle, Menu, Egg, Landmark, FlaskConical, Lock, Map as MapIcon, PawPrint, Search, Settings, ShieldCheck, Sparkles, Swords, Ticket, Trash2, Unlock } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { sfx } from '../audio/sfx'
import { BANK_MAX, BANK_OFFLINE, bankCost, bankRate, BOARDS, BOOSTS, fmt, vaultSize, fmtTime, INDEX_REWARDS, UPGRADES, upgradeCost, type BoostId } from '../data/meta'
import { bestNormalPower, PET_BY_ID, petPower, PETS } from '../data/pets'
import type { OwnedPet, Variant } from '../data/types'
import { SECRETS, WORLDS, zoneCost, ZONES } from '../data/worlds'
import { equipBest, redeem, resetGame, teleportPlaza, teleportZone, toggleFarm, toggleRide } from '../game/actions'
import { luckMult, interestCap, maxEquip, maxPets, nextInterest, teamPower, useGame, type Quality } from '../store/game'
import { openFromMenu, setPanel, toast, useUI, type PanelId } from '../store/ui'
import { AdminPanel } from './Admin'
import { AchPanel, GiftsPanel, LookPanel, NpcPanel, QuestsPanel, RacePanel, RebirthPanel, TowerPanel, WheelPanel } from './Fun'
import { Badges, Btn, CoinIcon, Cost, Panel, PetImg, petTitle, rarityBg, RarityTag } from './kit'

type Filter = 'all' | 'big' | 'golden' | 'rainbow' | 'shiny' | 'equipped'
const FILTERS: [Filter, string][] = [['all', 'Hepsi'], ['equipped', 'Takılı'], ['big', 'Koca+'], ['golden', 'Altın'], ['rainbow', 'Gökkuşağı'], ['shiny', 'Parıltılı']]

function PetsPanel() {
  const s = useGame()
  const [q, setQ] = useState('')
  const [f, setF] = useState<Filter>('all')
  const [sel, setSel] = useState<string | null>(null)
  const [del, setDel] = useState<Set<string> | null>(null)
  const [limit, setLimit] = useState(120)
  const riding = useUI((u) => u.riding)
  const best = bestNormalPower(s.pets)
  const eq = useMemo(() => new Set(s.equipped), [s.equipped])
  const list = useMemo(() => {
    const t = q.trim().toLocaleLowerCase('tr')
    return s.pets
      .filter((p) => (!t || petTitle(p).toLocaleLowerCase('tr').includes(t)) &&
        (f === 'all' || (f === 'equipped' && eq.has(p.u)) || (f === 'big' && PET_BY_ID[p.d].tier !== 'normal') || p.v === f || (f === 'shiny' && p.s)))
      .map((p) => ({ p, w: petPower(p, best) }))
      .sort((a, b) => Number(eq.has(b.p.u)) - Number(eq.has(a.p.u)) || b.w - a.w)
  }, [s.pets, q, f, eq, best])
  const cur = s.pets.find((p) => p.u === sel)
  const click = (p: OwnedPet) => {
    sfx.click()
    if (!del) return setSel(p.u === sel ? null : p.u)
    if (p.l) return toast('Kilitli pet silinemez', 'bad')
    const n = new Set(del)
    if (!n.delete(p.u)) n.add(p.u)
    setDel(n)
  }
  return (
    <Panel title="Petlerim" icon={<PawPrint size={28} strokeWidth={3} />} color="#ff8f70" wide>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Btn color="#5fd068" onClick={equipBest}>En İyileri Tak</Btn>
        <Btn color="#ffb52e" onClick={() => s.unequipAll()}>Hepsini Çıkar</Btn>
        <Btn color={del ? '#b9aebf' : '#ff5f6d'} onClick={() => { setDel(del ? null : new Set()); setSel(null) }}><Trash2 size={17} />{del ? 'Vazgeç' : 'Çoklu Sil'}</Btn>
        {del && del.size > 0 && (
          <Btn color="#e2243c" onClick={() => { s.deletePets([...del]); toast(`${del.size} pet silindi`); setDel(new Set()) }}>{del.size} peti sil</Btn>
        )}
        <span className="ml-auto text-sm font-bold">Takılı {s.equipped.length}/{maxEquip(s)} · Depo {s.pets.length}/{maxPets(s)}</span>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <label className="flex min-w-40 flex-1 items-center gap-1 rounded-xl border-4 border-ink bg-white px-2">
          <Search size={18} strokeWidth={3} />
          <input id="pet-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pet ara" className="w-full bg-transparent py-1 font-bold outline-none" />
        </label>
        {FILTERS.map(([id, name]) => (
          <button key={id} onClick={() => { sfx.click(); setF(id) }} className={`rounded-xl border-[3px] border-ink px-2 py-0.5 text-sm font-bold transition-transform active:scale-95 ${f === id ? 'bg-ink text-white' : 'bg-white'}`}>{name}</button>
        ))}
      </div>
      {del && (
        <div className="mb-3 flex flex-wrap gap-2 text-sm font-bold">
          Hızlı seç:
          {(['basic', 'rare', 'epic'] as const).map((r) => (
            <button key={r} className="rounded-lg border-2 border-ink bg-white px-2 active:scale-95" onClick={() => setDel(new Set(s.pets.filter((p) => !p.l && !eq.has(p.u) && !p.s && p.v === 'normal' && PET_BY_ID[p.d].rarity === r).map((p) => p.u).concat([...del])))}>
              Tüm {({ basic: 'Sıradan', rare: 'Nadir', epic: 'Epik' })[r]}
            </button>
          ))}
        </div>
      )}
      {cur && !del && (
        <div className="anim-pop sticky top-0 z-20 mb-3 flex flex-wrap items-center gap-3 rounded-2xl border-4 border-ink bg-sand p-2 shadow-[0_4px_0_#3b2a4a]">
          <span className="rounded-xl border-[3px] border-ink" style={rarityBg(cur.d)}><PetImg id={cur.d} v={cur.v} className="h-16 w-16" /></span>
          <div className="min-w-36 flex-1">
            <input id="pet-name" key={cur.u} aria-label="Pete ad ver" maxLength={18} defaultValue={cur.n ?? ''} placeholder={petTitle({ ...cur, n: '' })} onBlur={(e) => { const n = e.target.value.trim(); if (n !== (cur.n ?? '')) useGame.setState((g) => ({ pets: g.pets.map((p) => (p.u === cur.u ? { ...p, n: n || undefined } : p)) })) }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="w-full rounded-lg border-2 border-transparent bg-transparent text-lg font-extrabold leading-tight outline-none placeholder:text-ink focus:border-ink focus:bg-white" />
            <div className="flex items-center gap-2 text-sm font-bold"><RarityTag id={cur.d} /><Swords size={15} />{fmt(petPower(cur, best))}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn color={eq.has(cur.u) ? '#ffb52e' : '#5fd068'} onClick={() => !s.toggleEquip(cur.u) && (toast('Tüm slotlar dolu', 'bad'), sfx.error())}>{eq.has(cur.u) ? 'Çıkar' : 'Tak'}</Btn>
            {PET_BY_ID[cur.d].tier === 'dev' && <Btn color="#1fa8d8" onClick={() => toggleRide(cur.u)}>{riding === cur.u ? 'İn' : 'Bin'}</Btn>}
            <Btn color="#a78bff" onClick={() => s.toggleLock(cur.u)}>{cur.l ? <Unlock size={17} /> : <Lock size={17} />}{cur.l ? 'Aç' : 'Kilitle'}</Btn>
            <Btn color="#ff5f6d" disabled={cur.l} onClick={() => { s.deletePets([cur.u]); setSel(null) }} aria-label="Peti sil"><Trash2 size={17} /></Btn>
          </div>
        </div>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
        {list.slice(0, limit).map(({ p, w }) => (
          <button key={p.u} onClick={() => click(p)} title={petTitle(p)} style={rarityBg(p.d)}
            className={`relative flex flex-col items-center rounded-2xl border-4 pt-1 transition-transform hover:-translate-y-0.5 active:scale-95 ${del?.has(p.u) ? 'border-[#e2243c] brightness-75' : sel === p.u ? 'border-white ring-4 ring-ink' : eq.has(p.u) ? 'border-[#2fb457]' : 'border-ink'}`}>
            <Badges p={p} />
            {eq.has(p.u) && <span className="absolute right-1 top-1 z-10 rounded-full border-2 border-ink bg-[#5fe07a] p-0.5"><Check size={12} strokeWidth={5} /></span>}
            {p.l && <Lock size={15} strokeWidth={3} className="absolute bottom-7 right-1.5 text-ink" />}
            <PetImg id={p.d} v={p.v} className="h-[72px] w-[72px]" />
            <span className="w-full rounded-b-xl bg-ink/85 text-center text-sm font-extrabold text-white">{fmt(w)}</span>
          </button>
        ))}
      </div>
      {list.length > limit && <div className="mt-3 text-center"><Btn color="#4fc3ff" onClick={() => setLimit(limit + 120)}>Daha fazla göster</Btn></div>}
      {list.length === 0 && <p className="py-8 text-center font-bold">Bu aramaya uyan pet yok.</p>}
    </Panel>
  )
}

function TeleportPanel() {
  const maxZone = useGame((s) => s.maxZone)
  const secrets = useGame((s) => s.secrets)
  const hints = useUI((s) => s.hints) || secrets.length === 4
  const here = useUI((s) => s.zone)
  return (
    <Panel title="Işınlan" icon={<MapIcon size={28} strokeWidth={3} />} color="#4fc3ff">
      <div className="space-y-3">
        <Btn color="#ff7a59" className="w-full py-2 text-xl" onClick={teleportPlaza}><Egg size={24} strokeWidth={3} />Yumurta Meydanı</Btn>
        {WORLDS.map((w) => (
          <section key={w.id} className="rounded-2xl border-4 border-ink p-2" style={{ background: w.color + '55' }}>
            <h3 className="mb-1.5 flex items-center gap-2 text-lg font-extrabold"><CoinIcon world={w.id} />{w.name}</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {w.zones.map((z) => {
                const open = z <= maxZone
                const t = ZONES[z].theme
                return (
                  <button key={z} disabled={!open} onClick={() => teleportZone(z)} style={open ? { background: `linear-gradient(160deg, ${t.top}, ${t.ground[1]})` } : { background: '#a99fb0' }}
                    className="stitch flex items-center gap-2 rounded-xl border-4 border-ink px-3 py-2 text-left transition-transform enabled:hover:brightness-110 enabled:active:scale-95">
                    <span className="outline-text outline-sm flex-1 text-base font-extrabold">{z + 1}. {ZONES[z].name}</span>
                    {!open && <span className="flex items-center gap-1 rounded-lg bg-ink px-1.5 text-xs font-bold text-white"><Lock size={12} />{fmt(zoneCost(z))}</span>}
                    {open && z === here && <span className="rounded-lg bg-ink px-1.5 text-xs font-bold text-white">Buradasın</span>}
                  </button>
                )
              })}
            </div>
          </section>
        ))}
        <section className="rounded-2xl border-4 border-ink bg-[#e6d6ff] p-3">
          <h3 className="text-lg font-extrabold">Gizli odalar {secrets.length}/4</h3>
          {SECRETS.map((s) => (
            <p key={s.id} className="mt-1 text-sm font-semibold">
              <b>{secrets.includes(s.id) || hints ? s.name : '???'}:</b> {hints || secrets.includes(s.id) ? s.hint : `${WORLDS[s.world].name} dünyasında saklı.`}
            </p>
          ))}
        </section>
      </div>
    </Panel>
  )
}

function UpgradesPanel() {
  const s = useGame()
  return (
    <Panel title="Yükseltmeler" icon={<ArrowUpCircle size={28} strokeWidth={3} />} color="#5fd068">
      <div className="space-y-2">
        {UPGRADES.map((u) => {
          const l = s.upgrades[u.id]
          const cost = upgradeCost(u, l)
          const full = l >= u.max
          return (
            <div key={u.id} className="flex items-center gap-3 rounded-2xl border-4 border-ink bg-white p-2">
              <span className="h-12 w-3 shrink-0 rounded-full border-2 border-ink" style={{ background: u.color }} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2"><b className="text-lg leading-tight">{u.name}</b><span className="text-sm font-semibold">{u.desc}</span></div>
                <div className="mt-1 h-4 overflow-hidden rounded-full border-[3px] border-ink bg-sand"><div className="h-full transition-[width]" style={{ width: `${(l / u.max) * 100}%`, background: u.color }} /></div>
                <span className="text-xs font-bold">Seviye {l}/{u.max}</span>
              </div>
              <Btn color="#5fd068" disabled={full || s.gems < cost} className="min-w-24" onClick={() => s.buyUpgrade(u.id) ? sfx.buy() : sfx.error()}>{full ? 'TAM' : <Cost gem n={cost} />}</Btn>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-sm font-semibold">Takım gücün {fmt(teamPower(s))}, toplam yumurta şansın {luckMult(s).toLocaleString('tr', { maximumFractionDigits: 2 })}x.</p>
    </Panel>
  )
}

function IndexPanel() {
  const index = useGame((s) => s.index)
  const have = useMemo(() => new Set(index), [index])
  return (
    <Panel title={`Index ${index.length}/${PETS.length}`} icon={<BookOpen size={28} strokeWidth={3} />} color="#b45cff" wide>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-6">
        {INDEX_REWARDS.map((r) => {
          const ok = index.length >= r.need
          return (
            <div key={r.need} className={`rounded-xl border-4 border-ink p-1.5 text-center ${ok ? 'bg-[#a8f0b4]' : 'bg-white'}`}>
              <div className="text-sm font-extrabold leading-tight">{r.text}</div>
              <div className="text-xs font-bold">{ok ? 'Kazanıldı' : `${index.length}/${r.need} pet`}</div>
            </div>
          )
        })}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
        {PETS.map((p) => {
          const ok = have.has(p.id)
          return (
            <div key={p.id} style={ok ? rarityBg(p.id) : { background: '#d8cbd9' }} className="relative flex flex-col items-center overflow-hidden rounded-2xl border-4 border-ink pt-1">
              {ok && <Badges p={{ d: p.id, v: 'normal', s: false }} />}
              <PetImg id={p.id} hidden={!ok} className="h-[70px] w-[70px]" />
              <span className="grid min-h-9 w-full place-items-center bg-ink/85 px-0.5 text-center text-xs font-bold leading-tight text-white">{ok ? p.name : '???'}</span>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function BoostsPanel() {
  const s = useGame()
  return (
    <Panel title="İksirler" icon={<FlaskConical size={28} strokeWidth={3} />} color="#ff7fc4">
      <div className="space-y-2">
        {(Object.keys(BOOSTS) as BoostId[]).map((id) => {
          const b = BOOSTS[id]
          return (
            <div key={id} className="flex flex-wrap items-center gap-3 rounded-2xl border-4 border-ink bg-white p-2">
              <span className="grid h-14 w-14 place-items-center rounded-2xl border-4 border-ink" style={{ background: b.color }}><FlaskConical size={30} strokeWidth={3} color="#fff" /></span>
              <div className="min-w-36 flex-1">
                <b className="text-lg leading-tight">{b.name}</b>
                <div className="text-sm font-semibold">{b.desc}, {b.secs / 60} dakika. Elinde {s.potions[id]} tane var.</div>
                {s.boosts[id] > 0 && <div className="text-sm font-extrabold text-[#1f8a43]">Aktif: {fmtTime(s.boosts[id])}</div>}
              </div>
              <Btn color="#4fc3ff" disabled={s.gems < b.cost} onClick={() => s.buyPotion(id) ? sfx.buy() : sfx.error()}><Cost gem n={b.cost} /></Btn>
              <Btn color="#5fd068" disabled={s.potions[id] < 1} onClick={() => s.drinkPotion(id) ? sfx.unlock() : sfx.error()}>İç</Btn>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-sm font-semibold">Mini sandıklar ve boss sandıkları da iksir düşürebilir.</p>
    </Panel>
  )
}

function CodesPanel() {
  const [v, setV] = useState('')
  const [res, setRes] = useState<{ n: number; ok: boolean; text: string; pet?: string; admin?: boolean } | null>(null)
  const used = useGame((s) => s.codes)
  const hints = useUI((s) => s.hints)
  const go = () => {
    const r = redeem(v)
    if (!r.ok) sfx.error()
    else setV('')
    setRes({ ...r, n: (res?.n ?? 0) + 1 })
  }
  return (
    <Panel title="Kodlar" icon={<Ticket size={28} strokeWidth={3} />} color="#ffb52e">
      <form onSubmit={(e) => { e.preventDefault(); go() }} className="flex flex-col items-center gap-3">
        <p className="text-center font-bold">Kodunu yaz, ödülünü kap. Her kod bir kez kullanılır.</p>
        <input id="code-input" value={v} onChange={(e) => { setV(e.target.value); if (res && !res.ok) setRes(null) }} maxLength={24} autoComplete="off" spellCheck={false} placeholder="Kodu buraya yaz"
          key={res && !res.ok ? 'e' + res.n : 'ok'} autoFocus
          className={`w-full rounded-2xl border-4 bg-white px-4 py-3 text-center text-2xl font-extrabold uppercase outline-none placeholder:normal-case placeholder:text-ink/40 ${res && !res.ok ? 'anim-shake border-[#e2243c]' : 'border-ink focus:border-[#4fc3ff]'}`} />
        <Btn type="submit" color="#5fd068" className="px-10 py-2 text-2xl">REDEEM</Btn>
        {res && (
          <div key={res.n} role="status" className={`anim-pop flex w-full items-center justify-center gap-3 rounded-2xl border-4 border-ink p-3 text-lg font-extrabold ${res.ok ? 'bg-[#a8f0b4]' : 'bg-[#ffb3b9]'}`}>
            {res.pet && <PetImg id={res.pet} className="h-20 w-20" />}
            <span>{res.ok && !res.admin ? `Kazandın: ${res.text}` : res.text}</span>
            {res.admin && <Btn type="button" color="#e2243c" onClick={() => setPanel('admin')}>Admin menüsü</Btn>}
          </div>
        )}
      </form>
      {hints && (
        <div className="mt-4 rounded-2xl border-4 border-ink bg-[#e6d6ff] p-3">
          <h3 className="text-lg font-extrabold">Gizli oda ipuçları</h3>
          {SECRETS.map((s) => <p key={s.id} className="mt-1 text-sm font-semibold"><b>{s.name}:</b> {s.hint}</p>)}
        </div>
      )}
      {used.length > 0 && <p className="mt-4 text-center text-sm font-semibold">Kullandıkların: {used.join(', ')}</p>}
    </Panel>
  )
}

function Toggle({ label, note, on, set }: { label: string; note?: string; on: boolean; set: () => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => { sfx.click(); set() }} className="flex w-full items-center gap-3 rounded-2xl border-4 border-ink bg-white px-3 py-1.5 text-left active:scale-[.98]">
      <span className="flex-1"><b className="block text-lg leading-tight">{label}</b>{note && <span className="text-sm font-semibold">{note}</span>}</span>
      <span className={`relative h-8 w-14 shrink-0 rounded-full border-4 border-ink transition-colors ${on ? 'bg-[#5fe07a]' : 'bg-[#c9bfd0]'}`}>
        <span className={`absolute top-0 h-6 w-6 rounded-full border-[3px] border-ink bg-white transition-[left] ${on ? 'left-6' : 'left-0'}`} />
      </span>
    </button>
  )
}
function SettingsPanel() {
  const { settings: s, setSetting: set } = useGame()
  const [ask, setAsk] = useState(false)
  return (
    <Panel title="Ayarlar" icon={<Settings size={28} strokeWidth={3} />} color="#8f86a8">
      <div className="space-y-2">
        <Toggle label="Ses efektleri" on={s.sfx} set={() => set('sfx', !s.sfx)} />
        <Toggle label="Müzik" on={s.music} set={() => set('music', !s.music)} />
        <Toggle label="Otomatik saldırı" note="Petler yakındaki nesnelere kendiliğinden saldırır" on={s.autoFarm} set={toggleFarm} />
        <Toggle label="En iyileri kendiliğinden tak" note="Yumurtadan daha güçlü pet çıkınca takım güncellenir" on={s.autoBest} set={() => set('autoBest', !s.autoBest)} />
        <Toggle label="Sıradan petleri otomatik sil" note="Yeni keşifler ve parıltılılar korunur" on={s.delBasic} set={() => set('delBasic', !s.delBasic)} />
        <Toggle label="Nadir petleri otomatik sil" on={s.delRare} set={() => set('delRare', !s.delRare)} />
        <div className="rounded-2xl border-4 border-ink bg-white p-3">
          <b className="text-lg">Hoverboard görünümü</b>
          <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {BOARDS.map((b) => (
              <button key={b.id} onClick={() => { sfx.click(); set('board', b.id) }} aria-pressed={s.board === b.id} className={`rounded-xl border-4 p-1.5 transition-transform active:scale-95 ${s.board === b.id ? 'border-[#2fb457] bg-[#dcffe3]' : 'border-ink bg-cream'}`}>
                <span className="mx-auto block h-6 w-full rounded-full border-[3px] border-ink" style={{ background: `linear-gradient(90deg, ${b.colors[0]} 25%, ${b.colors[1]} 25% 50%, ${b.colors[2]} 50% 60%, ${b.colors[1]} 60% 75%, ${b.colors[0]} 75%)` }} />
                <span className="text-sm font-bold">{b.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border-4 border-ink bg-white p-3">
          <b className="flex-1 text-lg">Grafik kalitesi</b>
          {([['low', 'Düşük'], ['medium', 'Orta'], ['high', 'Yüksek']] as [Quality, string][]).map(([k, n]) => (
            <button key={k} aria-pressed={s.quality === k} onClick={() => { sfx.click(); set('quality', k) }} className={`rounded-xl border-4 border-ink px-3 font-bold active:scale-95 ${s.quality === k ? 'bg-ink text-white' : 'bg-cream'}`}>{n}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border-4 border-[#e2243c] bg-[#ffe1e3] p-3">
          <span className="min-w-40 flex-1 font-bold">{ask ? 'Bütün petlerin ve paran silinecek. Emin misin?' : 'Kaydı sıfırla ve baştan başla'}</span>
          {ask && <Btn color="#8f86a8" onClick={() => setAsk(false)}>Vazgeç</Btn>}
          <Btn color="#e2243c" onClick={() => (ask ? resetGame() : setAsk(true))}>{ask ? 'Evet, sıfırla' : 'Sıfırla'}</Btn>
        </div>
      </div>
    </Panel>
  )
}

function MachinePanel({ kind }: { kind: 'golden' | 'rainbow' }) {
  const pets = useGame((s) => s.pets)
  const fuse = useGame((s) => s.fuse)
  const [made, setMade] = useState<OwnedPet | null>(null)
  const from: Variant = kind === 'golden' ? 'normal' : 'golden'
  const groups = useMemo(() => {
    const m = new Map<string, { d: string; s: boolean; n: number }>()
    for (const p of pets) {
      if (p.v !== from || p.l) continue
      const k = p.d + p.s
      const g = m.get(k) ?? { d: p.d, s: p.s, n: 0 }
      g.n++
      m.set(k, g)
    }
    return [...m.values()].sort((a, b) => Number(b.n >= 5) - Number(a.n >= 5) || PET_BY_ID[b.d].power - PET_BY_ID[a.d].power)
  }, [pets, from])
  const ready = groups.filter((g) => g.n >= 5)
  const run = (g: { d: string; s: boolean }) => {
    const r = fuse(g.d, from, g.s)
    if (r) {
      setMade(r)
      sfx.unlock()
    } else sfx.error()
  }
  const name = kind === 'golden' ? 'Altın' : 'Gökkuşağı'
  return (
    <Panel title={kind === 'golden' ? 'Altın Makine' : 'Gökkuşağı Makinesi'} icon={<Sparkles size={28} strokeWidth={3} />} color={kind === 'golden' ? '#ffb300' : '#e05fc0'}>
      <p className="mb-3 text-center font-bold">5 aynı {kind === 'golden' ? 'Normal' : 'Altın'} peti dikip 1 {name} pet yap ({kind === 'golden' ? '3x' : '7x'} hasar). Kilitli petler kullanılmaz.</p>
      {made && (
        <div key={made.u} className="anim-pop mb-3 flex items-center justify-center gap-3 rounded-2xl border-4 border-ink bg-[#a8f0b4] p-2 text-lg font-extrabold">
          <PetImg id={made.d} v={made.v} className="h-20 w-20" />{petTitle(made)} hazır!
        </div>
      )}
      {ready.length > 0 && (
        <div className="mb-3 text-center">
          <Btn color="#5fd068" className="px-6 text-lg" onClick={() => ready.forEach((g) => { for (let i = 0; i < Math.floor(g.n / 5); i++) run(g) })}>Hepsini Birleştir</Btn>
        </div>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {groups.map((g) => (
          <div key={g.d + g.s} className={`flex items-center gap-2 rounded-2xl border-4 border-ink p-1.5 ${g.n >= 5 ? 'bg-white' : 'bg-white/50'}`}>
            <span className="rounded-xl border-[3px] border-ink" style={rarityBg(g.d)}><PetImg id={g.d} v={from} className="h-14 w-14" /></span>
            <div className="min-w-0 flex-1"><b className="block truncate leading-tight">{petTitle({ d: g.d, v: from, s: g.s })}</b><span className="text-sm font-bold">{g.n}/5</span></div>
            <Btn color="#5fd068" disabled={g.n < 5} onClick={() => run(g)}>Birleştir</Btn>
          </div>
        ))}
      </div>
      {groups.length === 0 && <p className="py-6 text-center font-bold">{kind === 'golden' ? 'Henüz normal petin yok.' : 'Henüz altın petin yok. Pamuk Çayırı\'ndaki Altın Makine\'de üretebilirsin.'}</p>}
    </Panel>
  )
}

const pct = (r: number) => '%' + (r * 100).toLocaleString('tr', { maximumFractionDigits: 2 })
function BankMoney() {
  const s = useGame()
  const [w, setW] = useState(s.world)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.min(60, 60 - (now - s.bank.at) / 1000))
  const move = (f: number, dir: 'in' | 'out') => {
    const n = s.bankMove(w, f, dir)
    if (n) {
      sfx.coin()
      toast(`${fmt(n)} ${WORLDS[w].currency} ${dir === 'in' ? 'yatırıldı' : 'çekildi'}`, 'good')
    } else sfx.error()
  }
  const lvl = s.bank.level
  const full = lvl >= BANK_MAX
  const row = (dir: 'in' | 'out', have: number) => (
    <div className="grid grid-cols-[4.5rem_1fr_1fr_1fr] items-center gap-2">
      <b className="text-lg">{dir === 'in' ? 'Yatır' : 'Çek'}</b>
      {([[0.25, '%25'], [0.5, '%50'], [1, 'Hepsi']] as const).map(([f, n]) => (
        <Btn key={n} color={dir === 'in' ? '#5fd068' : '#ffb52e'} disabled={Math.floor(have * f) < 1} className="py-1.5 text-lg" onClick={() => move(f, dir)}>{n}</Btn>
      ))}
    </div>
  )
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {WORLDS.filter((o) => o.zones[0] <= s.maxZone).map((o) => (
          <button key={o.id} aria-pressed={w === o.id} onClick={() => { sfx.click(); setW(o.id) }} className={`flex items-center gap-1.5 rounded-xl border-4 border-ink px-2 py-0.5 font-bold active:scale-95 ${w === o.id ? 'bg-ink text-white' : 'bg-white'}`}><CoinIcon world={o.id} />{o.currency}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border-4 border-ink bg-white p-3"><span className="font-bold">Cüzdanın</span><div className="flex items-center gap-2 text-3xl font-extrabold tabular-nums"><CoinIcon world={w} size={30} />{fmt(s.coins[w])}</div></div>
        <div className="rounded-2xl border-4 border-ink bg-[#c9f5d8] p-3"><span className="font-bold">Bankada</span><div className="flex items-center gap-2 text-3xl font-extrabold tabular-nums"><CoinIcon world={w} size={30} />{fmt(s.bank.coins[w])}</div></div>
      </div>
      {row('in', s.coins[w])}
      {row('out', s.bank.coins[w])}
      <div className="rounded-2xl border-4 border-ink bg-white p-3">
        <div className="flex justify-between font-bold"><span>Sonraki faiz: +{fmt(nextInterest(s, w))}</span><span className="tabular-nums">{Math.ceil(left)} sn</span></div>
        <div className="mt-1 h-5 overflow-hidden rounded-full border-[3px] border-ink bg-sand"><div className="h-full bg-[#2fae6e]" style={{ width: `${(1 - left / 60) * 100}%` }} /></div>
        <p className="mt-1.5 text-sm font-semibold">Dakikada {pct(bankRate(lvl))} faiz, en fazla {fmt(interestCap(s, w))} {WORLDS[w].currency}. Oyun kapalıyken {BANK_OFFLINE / 60} saate kadar işler.</p>
      </div>
      <div className="flex items-center gap-3 rounded-2xl border-4 border-ink bg-[#e6d6ff] p-3">
        <div className="flex-1"><b className="text-lg leading-tight">Banka seviyesi {lvl}/{BANK_MAX}</b>
          <div className="text-sm font-semibold">{full ? 'En yüksek seviye' : `Sonraki: ${pct(bankRate(lvl + 1))} faiz, ${vaultSize(lvl + 1)} pet yeri`}</div></div>
        <Btn color="#4fc3ff" disabled={full || s.gems < bankCost(lvl)} className="min-w-24 py-1.5" onClick={() => (s.bankUpgrade() ? sfx.buy() : sfx.error())}>{full ? 'TAM' : <Cost gem n={bankCost(lvl)} />}</Btn>
      </div>
    </div>
  )
}
function BankVault() {
  const s = useGame()
  const best = bestNormalPower(s.pets)
  const eq = new Set(s.equipped)
  const cap = vaultSize(s.bank.level)
  const sort = (a: OwnedPet[]) => [...a].sort((x, y) => petPower(y, best) - petPower(x, best))
  const put = (us: string[]) => {
    const n = s.vaultIn(us)
    if (n < us.length) toast('Kasa dolu! Banka seviyesini yükselt.', 'bad')
    if (n) sfx.pop()
    else sfx.error()
  }
  const take = (us: string[]) => {
    const n = s.vaultOut(us)
    if (n < us.length) toast('Çantan dolu', 'bad')
    if (n) sfx.pop()
    else sfx.error()
  }
  const grid = (list: OwnedPet[], fn: (u: string) => void, act: string) => (
    <div className="scroll grid max-h-[38vh] grid-cols-[repeat(auto-fill,minmax(80px,1fr))] content-start gap-1.5 p-1">
      {sort(list).slice(0, 200).map((p) => (
        <button key={p.u} title={`${petTitle(p)}: ${act}`} onClick={() => fn(p.u)} style={rarityBg(p.d)} className={`relative flex flex-col items-center rounded-2xl border-4 pt-1 transition-transform hover:-translate-y-0.5 active:scale-95 ${eq.has(p.u) ? 'border-[#2fb457]' : 'border-ink'}`}>
          <Badges p={p} />
          <PetImg id={p.d} v={p.v} className="h-14 w-14" />
          <span className="w-full rounded-b-xl bg-ink/85 text-center text-xs font-extrabold text-white">{fmt(petPower(p, best))}</span>
        </button>
      ))}
    </div>
  )
  const idle = s.pets.filter((p) => !eq.has(p.u))
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <section className="rounded-2xl border-4 border-ink bg-white p-2">
        <div className="mb-1.5 flex items-center justify-between gap-2"><b className="text-lg leading-tight">Çantan {s.pets.length}/{maxPets(s)}</b><Btn color="#5fd068" disabled={!idle.length} onClick={() => put(sort(idle).map((p) => p.u))}>Boştakileri yatır</Btn></div>
        {grid(s.pets, (u) => put([u]), 'kasaya koy')}
      </section>
      <section className="rounded-2xl border-4 border-ink bg-[#c9f5d8] p-2">
        <div className="mb-1.5 flex items-center justify-between gap-2"><b className="text-lg leading-tight">Kasa {s.vault.length}/{cap}</b><Btn color="#ffb52e" disabled={!s.vault.length} onClick={() => take(sort(s.vault).map((p) => p.u))}>Hepsini çek</Btn></div>
        {s.vault.length ? grid(s.vault, (u) => take([u]), 'geri al') : <p className="py-6 text-center font-bold">Kasa boş. Çantandaki bir pete dokununca buraya taşınır.</p>}
      </section>
      <p className="text-sm font-semibold md:col-span-2">Kasadaki petler çantada yer kaplamaz ve silinmez, ama savaşmaz.</p>
    </div>
  )
}
function BankPanel() {
  const [tab, setTab] = useState<'money' | 'vault'>('money')
  return (
    <Panel title="Banka" icon={<Landmark size={28} strokeWidth={3} />} color="#2fae6e" wide={tab === 'vault'}>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {([['money', 'Para ve faiz'], ['vault', 'Pet kasası']] as const).map(([k, n]) => (
          <button key={k} aria-pressed={tab === k} onClick={() => { sfx.click(); setTab(k) }} className={`rounded-xl border-4 border-ink py-1 text-lg font-extrabold active:scale-95 ${tab === k ? 'bg-ink text-white' : 'bg-white'}`}>{n}</button>
        ))}
      </div>
      {tab === 'money' ? <BankMoney /> : <BankVault />}
    </Panel>
  )
}

type MenuItem = [name: string, note: string, color: string, icon: ReactNode, fn: () => void, on?: boolean, badge?: number]
function MenuPanel() {
  const farm = useGame((s) => s.settings.autoFarm)
  const admin = useGame((s) => s.admin.on)
  const canRide = useGame((s) => s.pets.some((p) => PET_BY_ID[p.d].tier === 'dev'))
  const b = useUI((s) => s.badges)
  const go = (p: PanelId) => () => { sfx.click(); openFromMenu(p) }
  const then = (fn: () => void) => () => { setPanel(null); fn() }
  const items: MenuItem[] = [
    ...(admin ? [['ADMIN', 'Her şey', '#e2243c', <ShieldCheck key="i" />, go('admin')] as MenuItem] : []),
    ['Yumurtalar', 'Meydana git', '#ff7a59', <Egg key="i" />, teleportPlaza],
    ['Görevler', 'Ödül kazan', '#ff8f1c', <ScrollText key="i" />, go('quests'), undefined, b.quests],
    ['Hediyeler', 'Her gün', '#ff5fa8', <Gift key="i" />, go('gifts'), undefined, b.gifts],
    ['Şans Çarkı', 'Çevir', '#ff4fa8', <Dices key="i" />, go('wheel'), undefined, b.wheel],
    ['Petler', 'Takımın', '#ff8f70', <PawPrint key="i" />, go('pets')],
    ['Işınlan', 'Bölgeler', '#4fc3ff', <MapIcon key="i" />, go('teleport')],
    ['Banka', 'Faiz ve kasa', '#2fae6e', <Landmark key="i" />, go('bank')],
    ['Yükselt', 'Güçlen', '#5fd068', <ArrowUpCircle key="i" />, go('upgrades')],
    ['İksirler', 'Boost', '#ff7fc4', <FlaskConical key="i" />, go('boosts')],
    ['Index', 'Koleksiyon', '#b45cff', <BookOpen key="i" />, go('index')],
    ['Başarılar', 'Yıldızlar', '#f0a800', <Award key="i" />, go('ach'), undefined, b.ach],
    ['Kule', 'Kat kat', '#6a4fd1', <TowerControl key="i" />, go('tower')],
    ['Yarış', 'Madalya', '#2f8fe0', <Flag key="i" />, go('race')],
    ['Altın Yap', '5 pet → 1', '#e0a100', <Sparkles key="i" />, go('golden')],
    ['Gökkuşağı', '5 altın → 1', '#e05fc0', <Sparkles key="i" />, go('rainbow')],
    ['Görünüş', 'Kıyafet', '#4fc3ff', <Shirt key="i" />, go('look')],
    ['Yeniden Doğ', 'Güçlen', '#b45cff', <RefreshCw key="i" />, go('rebirth'), undefined, b.rebirth],
    ['Kodlar', 'Ödül al', '#ffb52e', <Ticket key="i" />, go('codes')],
    ['En İyiler', 'En güçlüleri tak', '#f0a800', <Sparkles key="i" />, then(equipBest)],
    ['Oto Saldırı', farm ? 'Açık' : 'Kapalı', farm ? '#3fc562' : '#a59bb3', <Crosshair key="i" />, toggleFarm, farm],
    ...(canRide ? [["Dev'e Bin", 'Dev petine bin', '#9a45e6', <PawPrint key="i" />, then(() => toggleRide())] as MenuItem] : []),
    ['Ayarlar', 'Ses, grafik', '#8f86a8', <Settings key="i" />, go('settings')],
    ['Yardım', 'Tuşlar', '#6fa8c9', <HelpCircle key="i" />, then(() => useUI.setState({ help: true }))],
  ]
  return (
    <Panel title="Menü" icon={<Menu size={28} strokeWidth={4} />} color="#ff7a59" wide>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-2.5 md:grid-cols-6">
        {items.map(([name, note, color, icon, fn, on, badge]) => (
          <button key={name} aria-pressed={on} onClick={fn} style={{ background: color }}
            className="stitch flex min-h-24 flex-col items-center justify-center gap-0.5 rounded-2xl border-4 border-ink p-1 text-white shadow-[0_4px_0_#3b2a4a] transition-transform hover:brightness-110 active:scale-95 [&>svg]:h-9 [&>svg]:w-9 [&>svg]:stroke-[3]">
            {!!badge && <span className="absolute -right-1.5 -top-1.5 z-10 grid h-7 min-w-7 place-items-center rounded-full border-[3px] border-ink bg-[#ff3f5f] px-1 text-sm font-extrabold">{badge}</span>}
            {icon}
            <span className="outline-text outline-sm text-base font-extrabold leading-tight">{name}</span>
            <span className="rounded-md bg-ink/60 px-1.5 text-xs font-bold leading-tight">{note}</span>
          </button>
        ))}
      </div>
    </Panel>
  )
}

export function Panels() {
  const p = useUI((s) => s.panel)
  switch (p) {
    case 'pets': return <PetsPanel />
    case 'teleport': return <TeleportPanel />
    case 'upgrades': return <UpgradesPanel />
    case 'index': return <IndexPanel />
    case 'boosts': return <BoostsPanel />
    case 'codes': return <CodesPanel />
    case 'settings': return <SettingsPanel />
    case 'bank': return <BankPanel />
    case 'menu': return <MenuPanel />
    case 'admin': return <AdminPanel />
    case 'quests': return <QuestsPanel />
    case 'gifts': return <GiftsPanel />
    case 'wheel': return <WheelPanel />
    case 'ach': return <AchPanel />
    case 'look': return <LookPanel />
    case 'rebirth': return <RebirthPanel />
    case 'tower': return <TowerPanel />
    case 'race': return <RacePanel />
    case 'npc': return <NpcPanel />
    case 'golden':
    case 'rainbow': return <MachinePanel key={p} kind={p} />
    default: return null
  }
}
