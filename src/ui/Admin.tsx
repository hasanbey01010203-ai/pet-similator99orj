import { Search, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { sfx } from '../audio/sfx'
import { BOOSTS, fmt, UPGRADES } from '../data/meta'
import { ONLY_BIG } from '../data/eggs'
import { PETS } from '../data/pets'
import type { Tier, Variant } from '../data/types'
import { WORLDS } from '../data/worlds'
import { closeAdmin, givePets, openAllZones, teleportZone, toggleFly } from '../game/actions'
import { useGame } from '../store/game'
import { toast, useUI } from '../store/ui'
import { ZONES } from '../data/worlds'
import { Badges, Btn, CoinIcon, GemIcon, isTouch, Panel, PetImg, petTitle, rarityBg } from './kit'

const Chips = <T extends string | number | boolean>({ label, list, value, set }: { label: string; list: readonly (readonly [T, string])[]; value: T; set: (v: T) => void }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    <b className="w-20 shrink-0 text-base">{label}</b>
    {list.map(([v, n]) => (
      <button key={String(v)} aria-pressed={value === v} onClick={() => { sfx.click(); set(v) }} className={`rounded-xl border-[3px] border-ink px-2.5 py-0.5 text-sm font-bold active:scale-95 ${value === v ? 'bg-ink text-white' : 'bg-white'}`}>{n}</button>
    ))}
  </div>
)

const TIER_LIST = [['all', 'Hepsi'], ['koca', 'Huge (Koca)'], ['dev', 'Dev'], ['ulu', 'Ulu'], ['normal', 'Normal']] as const
const VAR_LIST = [['normal', 'Normal'], ['golden', 'Altın'], ['rainbow', 'Gökkuşağı']] as const
function PetTab() {
  const [q, setQ] = useState('')
  const [tier, setTier] = useState<Tier | 'all'>('koca')
  const [v, setV] = useState<Variant>('normal')
  const [shiny, setShiny] = useState(false)
  const [n, setN] = useState(1)
  const list = useMemo(() => {
    const t = q.trim().toLocaleLowerCase('tr')
    return PETS.filter((p) => (tier === 'all' || p.tier === tier) && (!t || p.name.toLocaleLowerCase('tr').includes(t)))
  }, [q, tier])
  const give = (ids: string[]) => {
    const k = givePets(ids, v, shiny, n)
    if (!k) return
    sfx.buy()
    toast(ids.length > 1 ? `${k} pet eklendi` : `${k} ${petTitle({ d: ids[0], v, s: shiny })} eklendi`, 'good')
  }
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1 rounded-xl border-4 border-ink bg-white px-2">
        <Search size={18} strokeWidth={3} />
        <input id="admin-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pet ara" className="w-full bg-transparent py-1 font-bold outline-none" />
      </label>
      <Chips label="Boy" list={TIER_LIST} value={tier} set={setTier} />
      <Chips label="Tür" list={VAR_LIST} value={v} set={setV} />
      <Chips label="Parıltı" list={[[false, 'Yok'], [true, 'Parıltılı']] as const} value={shiny} set={setShiny} />
      <Chips label="Adet" list={[[1, '1'], [5, '5'], [25, '25']] as const} value={n} set={setN} />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2 pt-1">
        {list.map((p) => (
          <button key={p.id} title={p.name} onClick={() => give([p.id])} style={rarityBg(p.id)} className="relative flex flex-col items-center overflow-hidden rounded-2xl border-4 border-ink pt-1 transition-transform hover:-translate-y-0.5 active:scale-95">
            <Badges p={{ d: p.id, v, s: shiny }} />
            <PetImg id={p.id} v={v} className="h-[70px] w-[70px]" />
            <span className="grid min-h-9 w-full place-items-center bg-ink/85 px-0.5 text-center text-xs font-bold leading-tight text-white">{p.name}</span>
          </button>
        ))}
      </div>
      {list.length === 0 && <p className="py-6 text-center font-bold">Bu aramaya uyan pet yok.</p>}
      {list.length > 1 && <div className="text-center"><Btn color="#b45cff" className="px-6" onClick={() => give(list.map((p) => p.id))}>Listedekilerin hepsini al ({list.length})</Btn></div>}
    </div>
  )
}

const AMOUNTS = [[1e3, '1K'], [1e6, '1M'], [1e9, '1B'], [1e12, '1T'], [1e15, '1Qa']] as const
function MoneyTab() {
  const s = useGame()
  const [n, setN] = useState<number>(1e6)
  const give = (w: number | 'gem') => {
    if (w === 'gem') s.earn(0, 0, n)
    else s.earn(w, n, 0)
    sfx.coin()
  }
  const row = 'flex items-center gap-3 rounded-2xl border-4 border-ink bg-white px-3 py-2'
  return (
    <div className="space-y-2">
      <Chips label="Miktar" list={AMOUNTS} value={n} set={setN} />
      {WORLDS.map((w) => (
        <div key={w.id} className={row}>
          <CoinIcon world={w.id} size={34} />
          <div className="flex-1"><b className="text-lg leading-tight">{w.currency}</b><div className="text-sm font-bold tabular-nums">{fmt(s.coins[w.id])}</div></div>
          <Btn color="#5fd068" onClick={() => give(w.id)}>+{fmt(n)}</Btn>
        </div>
      ))}
      <div className={row}>
        <GemIcon size={34} />
        <div className="flex-1"><b className="text-lg leading-tight">Gem</b><div className="text-sm font-bold tabular-nums">{fmt(s.gems)}</div></div>
        <Btn color="#4fc3ff" onClick={() => give('gem')}>+{fmt(n)}</Btn>
      </div>
      <Btn color="#ff7fc4" className="w-full py-2" onClick={() => {
        useGame.setState({ potions: Object.fromEntries(Object.entries(s.potions).map(([k, x]) => [k, x + 10])) as typeof s.potions })
        sfx.buy()
        toast(`Her iksirden 10 tane eklendi (${Object.keys(BOOSTS).length} çeşit)`, 'good')
      }}>Her iksirden 10 tane al</Btn>
    </div>
  )
}

const ON = [[false, 'Kapalı'], [true, 'Açık']] as const
function PowerTab() {
  const s = useGame()
  const a = s.admin
  const flying = useUI((u) => u.fly)
  return (
    <div className="space-y-3 rounded-2xl border-4 border-ink bg-[#e6d6ff] p-3">
      <Chips label="Uçma" list={ON} value={flying} set={toggleFly} />
      <p className="text-sm font-semibold">{isTouch ? 'Sağdaki oklarla yüksel ve alçal.' : 'Uçarken Boşluk yükseltir, Shift alçaltır. Kısayol: V'}</p>
      <Chips label="Duvardan geç" list={ON} value={a.walls} set={(walls) => s.setAdmin({ walls })} />
      <Chips label="Hız" list={[[1, '1x'], [2, '2x'], [4, '4x'], [8, '8x']] as const} value={a.speed} set={(speed) => s.setAdmin({ speed })} />
      <Chips label="Hasar" list={[[1, '1x'], [10, '10x'], [1e3, '1.000x'], [1e6, '1Mx'], [1e12, 'Tek vuruş']] as const} value={a.damage} set={(damage) => s.setAdmin({ damage })} />
      <Chips label="Coin" list={[[1, '1x'], [10, '10x'], [100, '100x'], [1000, '1.000x']] as const} value={a.coin} set={(coin) => s.setAdmin({ coin })} />
      <Chips label="Şans" list={[[1, '1x'], [10, '10x'], [100, '100x'], [ONLY_BIG * 10, 'Hep Huge']] as const} value={a.luck} set={(luck) => s.setAdmin({ luck })} />
      <Chips label="Yumurta" list={[[false, 'Paralı'], [true, 'Bedava']] as const} value={a.free} set={(free) => s.setAdmin({ free })} />
      <Chips label="Pet slotu" list={[[false, 'Normal'], [true, '25 pet']] as const} value={a.slots} set={(slots) => { s.setAdmin({ slots }); if (!slots) useGame.getState().equipBest() }} />
    </div>
  )
}

function WorldTab() {
  const s = useGame()
  const maxed = UPGRADES.every((u) => s.upgrades[u.id] >= u.max)
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Btn color="#4fc3ff" className="py-2 text-lg" disabled={s.maxZone >= ZONES.length - 1} onClick={openAllZones}>Bütün bölgeleri aç</Btn>
        <Btn color="#5fd068" className="py-2 text-lg" disabled={maxed} onClick={() => {
          useGame.setState({ upgrades: { ...s.upgrades, ...Object.fromEntries(UPGRADES.map((u) => [u.id, u.max])) } })
          sfx.unlock()
          toast('Bütün yükseltmeler tamam', 'good')
        }}>Yükseltmeleri tamamla</Btn>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ZONES.map((z) => (
          <button key={z.id} onClick={() => { if (z.id > s.maxZone) useGame.setState({ maxZone: z.id }); teleportZone(z.id) }} style={{ background: `linear-gradient(160deg, ${z.theme.top}, ${z.theme.ground[1]})` }} className="rounded-xl border-4 border-ink px-2 py-1.5 text-left transition-transform hover:brightness-110 active:scale-95">
            <span className="outline-text outline-sm text-sm font-extrabold">{z.id + 1}. {z.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const TABS = [['pet', 'Petler'], ['money', 'Para'], ['power', 'Güç ve uçma'], ['world', 'Dünya']] as const
export function AdminPanel() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('pet')
  return (
    <Panel title="Admin" icon={<ShieldCheck size={28} strokeWidth={3} />} color="#e2243c" wide>
      <div className="mb-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {TABS.map(([k, n]) => (
          <button key={k} aria-pressed={tab === k} onClick={() => { sfx.click(); setTab(k) }} className={`rounded-xl border-4 border-ink py-1 text-base font-extrabold active:scale-95 ${tab === k ? 'bg-ink text-white' : 'bg-white'}`}>{n}</button>
        ))}
      </div>
      {tab === 'pet' ? <PetTab /> : tab === 'money' ? <MoneyTab /> : tab === 'power' ? <PowerTab /> : <WorldTab />}
      <div className="mt-4 text-center"><Btn color="#8f86a8" onClick={closeAdmin}>Admin modunu kapat</Btn></div>
    </Panel>
  )
}
