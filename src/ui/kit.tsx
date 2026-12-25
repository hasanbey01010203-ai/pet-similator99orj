import { ArrowLeft, X } from 'lucide-react'
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { sfx } from '../audio/sfx'
import { fmt } from '../data/meta'
import { PET_BY_ID, RARITIES, TIERS } from '../data/pets'
import type { OwnedPet, Variant } from '../data/types'
import { WORLDS } from '../data/worlds'
import { backPanel, setPanel, useUI } from '../store/ui'
import { usePetThumb } from '../three/thumbs'

export const isTouch = matchMedia('(pointer: coarse)').matches

export function Btn({ color = '#5fd068', className = '', children, onClick, ...p }: { color?: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      onClick={(e) => {
        sfx.click()
        onClick?.(e)
      }}
      style={{ background: p.disabled ? '#b9aebf' : color, ...p.style }}
      className={`stitch rounded-2xl border-4 border-ink px-3 py-1 text-white shadow-[0_4px_0_#3b2a4a] transition-transform hover:brightness-110 active:translate-y-[2px] active:scale-95 disabled:opacity-80 ${className}`}
    >
      <span className="outline-text outline-sm relative z-10 flex items-center justify-center gap-1.5 font-extrabold leading-tight">{children}</span>
    </button>
  )
}
/** Düğme biçimli coin */
export function CoinIcon({ world, size = 24 }: { world: number; size?: number }) {
  const w = WORLDS[world]
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="shrink-0">
      <circle cx="16" cy="16" r="13.5" fill={w.color} stroke="#3b2a4a" strokeWidth="3" />
      <circle cx="16" cy="16" r="9.5" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.8" />
      {[[12.6, 12.6], [19.4, 12.6], [12.6, 19.4], [19.4, 19.4]].map(([x, y]) => (
        <circle key={x + ',' + y} cx={x} cy={y} r="1.9" fill={w.color2} />
      ))}
    </svg>
  )
}
export function GemIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="shrink-0">
      <path d="M16 2.5 27 12 16 29.5 5 12Z" fill="#5fe3ff" stroke="#3b2a4a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M16 3.5 20.5 12 16 27 11.5 12Z" fill="#c9f7ff" />
    </svg>
  )
}
export const Cost = ({ world, n, gem }: { world?: number; n: number; gem?: boolean }) => (
  <span className="inline-flex items-center gap-1">
    {gem ? <GemIcon size={19} /> : <CoinIcon world={world ?? 0} size={19} />}
    {fmt(n)}
  </span>
)

export function Panel({ title, icon, color, children, wide }: { title: string; icon: ReactNode; color: string; children: ReactNode; wide?: boolean }) {
  const from = useUI((s) => s.from)
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/45 p-2 sm:p-6" onPointerDown={(e) => e.target === e.currentTarget && setPanel(null)}>
      <div role="dialog" aria-label={title} className={`anim-pop stitch stitch-dark flex max-h-full w-full flex-col rounded-[28px] border-4 border-ink bg-cream shadow-[0_8px_0_#3b2a4a] ${wide ? 'max-w-4xl' : 'max-w-xl'}`}>
        <div className="stitch relative z-10 -mx-1 -mt-1 flex items-center gap-2 rounded-[28px] border-4 border-ink px-4 py-1.5" style={{ background: color }}>
          {from && (
            <button aria-label="Menüye dön" onClick={() => { sfx.click(); backPanel() }} className="relative z-10 grid h-10 w-10 place-items-center rounded-xl border-4 border-ink bg-[#4fc3ff] text-white transition-transform hover:brightness-110 active:scale-90">
              <ArrowLeft size={22} strokeWidth={4} />
            </button>
          )}
          <span className="text-white drop-shadow-[0_2px_0_#3b2a4a]">{icon}</span>
          <h2 className="outline-text flex-1 text-2xl font-extrabold">{title}</h2>
          <button aria-label="Kapat" onClick={() => { sfx.click(); setPanel(null) }} className="relative z-10 grid h-10 w-10 place-items-center rounded-xl border-4 border-ink bg-[#ff5f6d] text-white transition-transform hover:brightness-110 active:scale-90">
            <X size={22} strokeWidth={4} />
          </button>
        </div>
        <div className="scroll relative z-10 min-h-0 flex-1 p-4">{children}</div>
      </div>
    </div>
  )
}

export function PetImg({ id, v = 'normal', hidden, className = '' }: { id: string; v?: Variant; hidden?: boolean; className?: string }) {
  const url = usePetThumb(id, v)
  return url ? (
    <img src={url} alt={hidden ? 'Keşfedilmedi' : PET_BY_ID[id].name} draggable={false} className={className} style={hidden ? { filter: 'brightness(0)', opacity: 0.55 } : undefined} />
  ) : (
    <span className={`block animate-pulse rounded-full bg-ink/10 ${className}`} />
  )
}
export const rarityBg = (id: string): CSSProperties => {
  const r = PET_BY_ID[id].rarity
  if (r === 'secret') return { background: 'radial-gradient(circle at 50% 35%, #1f4a36, #0c1512)' }
  if (r === 'exclusive') return { background: 'linear-gradient(150deg,#ff9dde,#b8a0ff 45%,#8fe8ff 75%,#fff0a0)' }
  const c = RARITIES[r].color
  return { background: `radial-gradient(circle at 50% 30%, #ffffff, ${c}99 95%)` }
}
export function Badges({ p }: { p: Pick<OwnedPet, 'd' | 'v' | 's'> }) {
  const t = PET_BY_ID[p.d].tier
  const cls = 'rounded-md border-2 border-ink px-1 text-[10px] font-extrabold leading-[14px]'
  return (
    <span className="pointer-events-none absolute left-1 top-1 z-10 flex flex-col items-start gap-0.5">
      {t !== 'normal' && <span className={`${cls} text-white`} style={{ background: t === 'koca' ? '#ff7a3d' : t === 'dev' ? '#1fa8d8' : '#8b3fe0' }}>{TIERS[t].label}</span>}
      {p.v === 'golden' && <span className={`${cls} bg-[#ffd23f]`}>ALTIN</span>}
      {p.v === 'rainbow' && <span className={`${cls} rainbow-bg text-ink`}>GÖKKUŞAĞI</span>}
      {p.s && <span className={`${cls} bg-white`}>PARILTILI</span>}
    </span>
  )
}
export const petTitle = (p: Pick<OwnedPet, 'd' | 'v' | 's' | 'n'>) =>
  p.n ||
  [p.s && 'Parıltılı', p.v === 'golden' && 'Altın', p.v === 'rainbow' && 'Gökkuşağı', PET_BY_ID[p.d].name].filter(Boolean).join(' ')
export const RarityTag = ({ id }: { id: string }) => {
  const r = PET_BY_ID[id].rarity
  return (
    <span className={`rounded-md border-2 border-ink px-1.5 text-xs font-extrabold ${r === 'exclusive' ? 'rainbow-bg' : ''}`} style={r === 'exclusive' ? undefined : r === 'secret' ? { background: '#0c1512', color: '#39ff88' } : { background: RARITIES[r].color, color: '#fff' }}>
      {RARITIES[r].label}
    </span>
  )
}
