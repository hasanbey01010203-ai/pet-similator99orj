import type { Look, OwnedPet, PetDef, Rarity, Tier, Variant } from './types'

/** Bölge başına güç tabanı: her bölge bir öncekinin 5 katı */
export const zoneScale = (z: number) => Math.pow(5, z)
const IDX_MULT = [1, 1.7, 3.2, 8]
const SECRET_MULT = [6, 14, 40]

type Row = [id: string, name: string, rarity: Rarity, look: Look]

/** 12 bölge yumurtasının her birinde 4 özgün pet */
const ZONE_ROWS: Row[][] = [
  [
    ['tekir', 'Tekir', 'basic', { c: '#f2a65a', b: '#fff0d6', a: '#c96f2b', ear: 'cat', tail: 'thin', pat: 'stripes' }],
    ['karabas', 'Karabaş', 'basic', { c: '#d9b48a', b: '#fff4e0', a: '#3f3236', ear: 'floppy', tail: 'puff', x: ['snout'] }],
    ['ponpon', 'Ponpon', 'rare', { c: '#ffd1e0', b: '#ffffff', a: '#ff8fb3', ear: 'bunny', tail: 'puff' }],
    ['ugurcuk', 'Uğurcuk', 'epic', { c: '#ff5252', b: '#3a2a3f', a: '#2b2030', wing: 'bug', horn: 'antenna', pat: 'spots' }],
  ],
  [
    ['yengecik', 'Yengecik', 'basic', { c: '#ff7f5c', b: '#ffd9b8', a: '#d9482b', horn: 'antenna', x: ['claws'] }],
    ['marti', 'Simitçi Martı', 'rare', { c: '#ffffff', b: '#e6eef5', a: '#8fa6b8', wing: 'feather', x: ['beak'] }],
    ['fok', 'Köpük Fok', 'epic', { c: '#8fc6e8', b: '#e9f8ff', a: '#4d8db8', tail: 'fish', x: ['snout'], face: 'sleepy' }],
    ['aksolot', 'Mercan Aksolot', 'legendary', { c: '#ffb3c7', b: '#ffe6ee', a: '#ff4f7e', tail: 'fish', x: ['gills'] }],
  ],
  [
    ['kostebek', 'Kazmacı Köstebek', 'basic', { c: '#6f5a6e', b: '#c9a9a6', a: '#ffb0a8', x: ['snout', 'claws'], face: 'sleepy' }],
    ['yarasa', 'Fısıltı Yarasa', 'rare', { c: '#7a5fb0', b: '#d3c0f0', a: '#4a3478', ear: 'cat', wing: 'bat' }],
    ['salyangoz', 'Boncuk Salyangoz', 'epic', { c: '#c8e6a0', b: '#f3ffd9', a: '#ff9dd6', horn: 'antenna', x: ['shell'] }],
    ['kirpi', 'Kuvars Kirpi', 'legendary', { c: '#8a6fd1', b: '#f0dcff', a: '#66f0ff', ear: 'round', horn: 'crystal', glow: true }],
  ],
  [
    ['penguen', 'Atkılı Penguen', 'rare', { c: '#3a4668', b: '#ffffff', a: '#ff6b5e', x: ['beak', 'scarf'] }],
    ['koc', 'Yünlü Koç', 'epic', { c: '#fff7ea', b: '#d8bda0', a: '#a87c57', horn: 'ram', x: ['wool'] }],
    ['leopar', 'Kar Leoparı Lapa', 'legendary', { c: '#e6ecf5', b: '#ffffff', a: '#5b6b8a', ear: 'round', tail: 'bushy', pat: 'spots', face: 'fierce' }],
    ['geyik', 'Ayaz Geyiği', 'mythical', { c: '#9adcf5', b: '#f4fdff', a: '#4fb7e8', ear: 'leaf', horn: 'antler', tail: 'puff', glow: true, pat: 'stars' }],
  ],
  [
    ['mantarcik', 'Mantarcık', 'basic', { c: '#ffe9cf', b: '#fff8ec', a: '#ff5f8f', x: ['mushroom'] }],
    ['sincap', 'Sincap Fındık', 'rare', { c: '#c9743f', b: '#ffe3c2', a: '#8a4520', ear: 'tuft', tail: 'bushy' }],
    ['guve', 'Peri Güvesi', 'epic', { c: '#e3c7ff', b: '#fff3ff', a: '#ff8ae2', wing: 'moth', horn: 'antenna', x: ['wool'] }],
    ['tilki', 'Alaca Tilki', 'legendary', { c: '#ff7a3d', b: '#fff3e6', a: '#8e3fd1', ear: 'cat', tail: 'bushy', pat: 'patch' }],
  ],
  [
    ['kaplumbaga', 'Kaplumbağa Dede', 'rare', { c: '#a8c686', b: '#eff7d2', a: '#8a6a45', x: ['turtle'], face: 'sleepy' }],
    ['baykus', 'Taş Baykuş', 'epic', { c: '#a79e94', b: '#e9e0d2', a: '#6d635a', ear: 'tuft', wing: 'feather', x: ['beak'], face: 'owl' }],
    ['sfenks', 'Dantel Sfenksi', 'legendary', { c: '#f0cf86', b: '#fff6da', a: '#3f7fc4', ear: 'cat', wing: 'feather', tail: 'thin', x: ['mane'] }],
    ['anka', 'Zümrüdüanka', 'mythical', { c: '#1fb58f', b: '#ffe27a', a: '#ff7a2f', wing: 'feather', tail: 'flame', horn: 'spikes', x: ['beak'], glow: true }],
  ],
  [
    ['kuzu', 'Bulut Kuzusu', 'rare', { c: '#ffffff', b: '#ffe4ec', a: '#a9d8ff', ear: 'floppy', x: ['wool'] }],
    ['denizanasi', 'Tül Denizanası', 'epic', { c: '#b9d8ff', b: '#f0f6ff', a: '#ff9de6', x: ['tentacles', 'mushroom'], glow: true }],
    ['tulpar', 'Tulpar', 'legendary', { c: '#f7f2ff', b: '#ffffff', a: '#7fa8ff', ear: 'leaf', wing: 'feather', tail: 'bushy', x: ['mane', 'snout'] }],
    ['ayejder', 'Ay Işığı Ejderi', 'mythical', { c: '#c4c9ff', b: '#fffbe0', a: '#7c6bf0', horn: 'nubs', wing: 'bat', tail: 'lizard', glow: true, pat: 'stars' }],
  ],
  [
    ['rakun', 'Tamirci Rakun', 'rare', { c: '#8a94a6', b: '#dde4ee', a: '#2f3646', ear: 'round', tail: 'bushy', face: 'mask', x: ['gear'] }],
    ['fare', 'Kablo Faresi', 'epic', { c: '#5b6fd6', b: '#cfd8ff', a: '#3dfcff', ear: 'round', tail: 'thin', glow: true }],
    ['neonkurt', 'Neon Kurt', 'legendary', { c: '#2c2f52', b: '#565c96', a: '#36ffe0', ear: 'cat', tail: 'bushy', x: ['snout'], glow: true, face: 'glow' }],
    ['timsah', 'Fermuar Timsah', 'mythical', { c: '#2fae66', b: '#c8f7a8', a: '#ffd23f', horn: 'spikes', tail: 'lizard', x: ['snout', 'zipper'], face: 'fierce' }],
  ],
  [
    ['balcik', 'Damla Balçık', 'rare', { c: '#6ef08a', b: '#c9ffd2', a: '#1fc25a', horn: 'antenna', face: 'happy', glow: true }],
    ['kertenkele', 'Lazer Kertenkele', 'epic', { c: '#ff4f9a', b: '#ffd0e6', a: '#48f5ff', horn: 'spikes', tail: 'lizard', glow: true }],
    ['orumcek', 'Nakkaş Örümcek', 'legendary', { c: '#5a3f8f', b: '#c5a8ff', a: '#ffcf3f', x: ['legs', 'needle'], pat: 'patch', face: 'owl' }],
    ['robopanda', 'Robo Panda', 'mythical', { c: '#f2f5fa', b: '#c7d0de', a: '#23283a', ear: 'round', x: ['visor', 'gear'], glow: true }],
  ],
  [
    ['ahtapot', 'Manyetik Ahtapot', 'epic', { c: '#e0475f', b: '#ffc4cc', a: '#4d6bff', x: ['tentacles'], pat: 'spots' }],
    ['goril', 'Karbon Goril', 'legendary', { c: '#33363f', b: '#7b8190', a: '#ff8a2f', ear: 'round', x: ['claws', 'snout'], face: 'fierce', glow: true }],
    ['plazma', 'Plazma Ejder', 'mythical', { c: '#5a1fc9', b: '#ff8bf5', a: '#ff3df0', horn: 'ram', wing: 'bat', tail: 'flame', glow: true, face: 'glow' }],
    ['paradoks', 'Paradoks', 'secret', { c: '#15151f', b: '#2c2c40', a: '#39ff88', horn: 'crystal', x: ['saturn'], face: 'cyclops', glow: true }],
  ],
  [
    ['bocek', 'Göktaşı Böceği', 'epic', { c: '#7c6a80', b: '#c9b3c4', a: '#ff7b3d', horn: 'uni', wing: 'bug', pat: 'spots', glow: true }],
    ['hamster', 'Astro Hamster', 'legendary', { c: '#ffc98a', b: '#fff6e8', a: '#8fe3ff', ear: 'round', tail: 'puff', x: ['visor', 'scarf'] }],
    ['balina', 'Nebula Balinası', 'mythical', { c: '#3d46b8', b: '#bcd0ff', a: '#ff7be0', tail: 'fish', x: ['fin'], pat: 'stars', glow: true, long: true }],
    ['kuyruklu', 'Kuyruklu Yıldız Tilkisi', 'secret', { c: '#171a35', b: '#9be8ff', a: '#53f2ff', ear: 'cat', tail: 'flame', pat: 'stars', glow: true, face: 'glow' }],
  ],
  [
    ['mantis', 'Makas Mantisi', 'legendary', { c: '#8fdc5a', b: '#e6ffc9', a: '#cfd8e6', horn: 'antenna', wing: 'bug', x: ['scissors'], face: 'fierce' }],
    ['karayel', 'Gece Atı Karayel', 'mythical', { c: '#23203d', b: '#4b4580', a: '#8d7bff', ear: 'leaf', horn: 'uni', wing: 'feather', tail: 'flame', x: ['mane', 'snout'], glow: true }],
    ['sahmeran', 'Şahmeran', 'mythical', { c: '#1fa38c', b: '#ffe08a', a: '#ff4d7a', x: ['crown'], tail: 'lizard', pat: 'patch', long: true, horn: 'nubs' }],
    ['dokuyan', 'Evren Dokuyan', 'secret', { c: '#100c24', b: '#41307f', a: '#7dff6b', x: ['legs', 'halo', 'needle'], pat: 'stars', face: 'glow', glow: true }],
  ],
]

/** 4 gizli yumurtanın her birinde 3 özgün pet */
const SECRET_ROWS: Row[][] = [
  [
    ['dikiskedi', 'Gizli Dikiş Kedisi', 'legendary', { c: '#5e8f8a', b: '#f6e2b8', a: '#ff6f61', ear: 'cat', tail: 'thin', pat: 'patch', face: 'cross' }],
    ['hayalet', 'Hayalet Yorgan', 'mythical', { c: '#f4f2ff', b: '#d9d2ff', a: '#a08cff', x: ['tentacles'], face: 'cross', glow: true }],
    ['guvekral', 'Altın Güve Kral', 'secret', { c: '#221a10', b: '#ffcb45', a: '#ffd84f', wing: 'moth', horn: 'antenna', x: ['crown', 'wool'], glow: true }],
  ],
  [
    ['halokedi', 'Halo Kedi', 'legendary', { c: '#fffdf2', b: '#ffe9a8', a: '#ffd15c', ear: 'cat', tail: 'puff', wing: 'feather', x: ['halo'] }],
    ['tay', 'Şafak Tayı', 'mythical', { c: '#ffc2e2', b: '#fff2b0', a: '#6fc8ff', ear: 'leaf', horn: 'uni', tail: 'bushy', x: ['mane', 'snout'], pat: 'stars', glow: true }],
    ['aslan', 'Güneş Aslanı', 'secret', { c: '#ffb52e', b: '#fff1b8', a: '#ff5a1f', ear: 'round', tail: 'flame', x: ['mane', 'crown'], glow: true, face: 'glow' }],
  ],
  [
    ['tersdikis', 'Ters Dikiş', 'legendary', { c: '#b8ff5c', b: '#262b3d', a: '#ff3da5', ear: 'bunny', pat: 'patch', face: 'cross', x: ['zipper'] }],
    ['kurbaga', 'Kod Kurbağası', 'mythical', { c: '#19c37d', b: '#d5ffe8', a: '#0b3b2a', horn: 'nubs', x: ['visor'], glow: true }],
    ['hatabaykus', 'Parazit Baykuş', 'secret', { c: '#101820', b: '#1f3a35', a: '#39ff88', ear: 'tuft', wing: 'bat', x: ['beak'], face: 'owl', glow: true }],
  ],
  [
    ['karadelik', 'Kara Delik Kedisi', 'legendary', { c: '#1c1430', b: '#5a3fa0', a: '#ff9d3f', ear: 'cat', tail: 'thin', x: ['saturn'], glow: true, face: 'glow' }],
    ['supernova', 'Süpernova Kuşu', 'mythical', { c: '#ff5f3d', b: '#fff0a0', a: '#ffe14d', wing: 'feather', tail: 'flame', horn: 'spikes', x: ['beak', 'halo'], glow: true }],
    ['sonsuzluk', 'Sonsuzluk Yılanı', 'secret', { c: '#0d1b2e', b: '#58f0c8', a: '#39ff88', horn: 'crystal', tail: 'lizard', long: true, pat: 'stars', glow: true, face: 'fierce' }],
  ],
]
/** Oyunun başında seçilen üç pet; güçleri eşittir */
const STARTER_ROWS: Row[] = [
  ['minnos', 'Minnoş', 'rare', { c: '#fff1d6', b: '#ffffff', a: '#ff9f5a', ear: 'cat', tail: 'bushy', pat: 'patch', x: ['scarf'] }],
  ['pasa', 'Paşa', 'rare', { c: '#ffffff', b: '#f4ece2', a: '#5a4636', ear: 'floppy', tail: 'puff', pat: 'spots', x: ['snout'] }],
  ['cimcim', 'Cimcim', 'rare', { c: '#8fd6ff', b: '#ffffff', a: '#ff8fc7', ear: 'bunny', tail: 'puff', face: 'star' }],
]
export const STARTERS = STARTER_ROWS.map((r) => r[0])
export const STARTER_POWER = 16
/** Gizli yumurtaların güç/fiyat ölçeğini belirleyen bölge */
export const SECRET_ZONE = [1, 6, 7, 11]

const EXCL: [string, string, Tier, Look][] = [
  ['k_minder', 'Koca Minder Kedi', 'koca', { c: '#ff8fa8', b: '#fff0d6', a: '#7a4fd1', ear: 'cat', tail: 'bushy', pat: 'patch', x: ['scarf'] }],
  ['k_volkan', 'Koca Volkan Kaplumbağa', 'koca', { c: '#4a3b46', b: '#ffb35c', a: '#ff4b1f', x: ['turtle'], horn: 'spikes', tail: 'flame', glow: true, face: 'fierce' }],
  ['k_kugu', 'Koca Kuğu Perisi', 'koca', { c: '#ffffff', b: '#ffe0f2', a: '#ff9dc9', wing: 'feather', x: ['beak', 'crown'], tail: 'puff' }],
  ['k_fenerbalik', 'Koca Fener Balığı', 'koca', { c: '#27406e', b: '#7fb4e8', a: '#5cffd8', horn: 'antenna', tail: 'fish', x: ['fin'], glow: true, face: 'fierce' }],
  ['k_ayi', 'Koca Göktaşı Ayısı', 'koca', { c: '#5c4a7d', b: '#e6d4ff', a: '#ffb23f', ear: 'round', tail: 'puff', x: ['snout'], pat: 'stars', glow: true }],
  ['d_mamut', 'Dev Yün Mamut', 'dev', { c: '#b5703d', b: '#ffdfb8', a: '#fff7ea', ear: 'floppy', x: ['trunk', 'wool'], tail: 'thin' }],
  ['d_kilim', 'Dev Kilim Kaplanı', 'dev', { c: '#d63f4f', b: '#ffe7b0', a: '#1f4f8f', ear: 'round', tail: 'thin', pat: 'stripes', x: ['mane'], face: 'fierce' }],
  ['d_simurg', 'Dev Simurg', 'dev', { c: '#7a3fd1', b: '#ffd76b', a: '#3fd1c4', wing: 'feather', tail: 'flame', horn: 'spikes', x: ['beak', 'crown'], glow: true }],
  ['d_fermuar', 'Dev Fermuar Ejderi', 'dev', { c: '#20344f', b: '#b7c7dc', a: '#39ff88', wing: 'bat', horn: 'ram', tail: 'lizard', x: ['zipper'], glow: true, face: 'glow' }],
  ['d_geceayi', 'Dev Gökada Geyiği', 'dev', { c: '#2b2566', b: '#c9b8ff', a: '#ff8be8', ear: 'leaf', horn: 'antler', tail: 'puff', pat: 'stars', glow: true }],
  ['u_ejder', 'Ulu Gece Dokuması', 'ulu', { c: '#160f33', b: '#6f3fd9', a: '#48e8ff', wing: 'bat', horn: 'ram', tail: 'lizard', pat: 'stars', x: ['crown'], glow: true, face: 'glow' }],
  ['k_hediye', 'Koca Hediye Ayısı', 'koca', { c: '#ff6f8f', b: '#fff0d6', a: '#ffd23f', ear: 'round', tail: 'puff', x: ['snout', 'scarf'], pat: 'patch' }],
  ['k_kule', 'Koca Kule Muhafızı', 'koca', { c: '#4b5570', b: '#c9d4ea', a: '#ffb52e', ear: 'round', horn: 'nubs', x: ['claws', 'crown'], face: 'fierce', glow: true }],
  ['k_sampiyon', 'Koca Şampiyon Tavşan', 'koca', { c: '#ffffff', b: '#ffe14d', a: '#ff3f5f', ear: 'bunny', tail: 'puff', x: ['scarf', 'crown'], face: 'star' }],
  ['k_alev', 'Koca Alev Tilkisi', 'koca', { c: '#ff6a1f', b: '#fff0b8', a: '#ff2f2f', ear: 'cat', tail: 'flame', horn: 'spikes', glow: true, face: 'fierce' }],
  ['d_yildiz', 'Dev Yıldız Avcısı', 'dev', { c: '#1f3f8f', b: '#ffe88a', a: '#ffe14d', ear: 'cat', tail: 'bushy', pat: 'stars', x: ['halo'], glow: true, face: 'star' }],
  ['d_buz', 'Dev Buz Ejderi', 'dev', { c: '#7fd8ff', b: '#ffffff', a: '#3f8fff', wing: 'bat', horn: 'crystal', tail: 'lizard', glow: true, face: 'fierce' }],
  ['u_safak', 'Ulu Şafak Ankası', 'ulu', { c: '#ff8a3f', b: '#fff2b0', a: '#ff3f8f', wing: 'feather', horn: 'spikes', tail: 'flame', x: ['beak', 'halo', 'crown'], glow: true }],
  ['u_vasak', 'Ulu Samanyolu Vaşağı', 'ulu', { c: '#3a1d6e', b: '#ffd6f5', a: '#ffd84f', ear: 'tuft', tail: 'bushy', pat: 'stars', x: ['mane', 'halo'], glow: true, face: 'star' }],
]

export const PETS: PetDef[] = [
  ...ZONE_ROWS.flatMap((rows, z) =>
    rows.map(([id, name, rarity, look], i): PetDef => ({ id, name, rarity, look, tier: 'normal', power: Math.round(5 * zoneScale(z) * IDX_MULT[i]) })),
  ),
  ...SECRET_ROWS.flatMap((rows, s) =>
    rows.map(([id, name, rarity, look], i): PetDef => ({ id, name, rarity, look, tier: 'normal', power: Math.round(5 * zoneScale(SECRET_ZONE[s]) * SECRET_MULT[i]) })),
  ),
  ...STARTER_ROWS.map(([id, name, rarity, look]): PetDef => ({ id, name, rarity, look, tier: 'normal', power: STARTER_POWER })),
  ...EXCL.map(([id, name, tier, look]): PetDef => ({ id, name, tier, look, rarity: 'exclusive', power: 5 })),
]
export const PET_BY_ID: Record<string, PetDef> = Object.fromEntries(PETS.map((p) => [p.id, p]))
export const zonePetIds = (z: number) => ZONE_ROWS[z].map((r) => r[0])
export const secretPetIds = (s: number) => SECRET_ROWS[s].map((r) => r[0])

export const TIERS: Record<Tier, { label: string; size: number; ratio: number }> = {
  normal: { label: '', size: 1, ratio: 1 },
  koca: { label: 'KOCA', size: 2.8, ratio: 1.5 },
  dev: { label: 'DEV', size: 5.5, ratio: 3 },
  ulu: { label: 'ULU', size: 10, ratio: 6 },
}
export const VARIANTS: Record<Variant, { label: string; mult: number }> = {
  normal: { label: '', mult: 1 },
  golden: { label: 'Altın', mult: 3 },
  rainbow: { label: 'Gökkuşağı', mult: 7 },
}
export const RARITIES: Record<Rarity, { label: string; color: string }> = {
  basic: { label: 'Sıradan', color: '#a3acb8' },
  rare: { label: 'Nadir', color: '#3b9dff' },
  epic: { label: 'Epik', color: '#b45cff' },
  legendary: { label: 'Efsanevi', color: '#ff9f1c' },
  mythical: { label: 'Mitolojik', color: '#ff4d4d' },
  secret: { label: 'Sır', color: '#39ff88' },
  exclusive: { label: 'Eşsiz', color: '#ff7be0' },
}
export const SHINY_CHANCE = 0.02

const variantMult = (p: OwnedPet) => VARIANTS[p.v].mult * (p.s ? 2 : 1)

let cacheKey: OwnedPet[] | null = null
let cacheVal = 5
/** Envanterdeki en güçlü normal boy petin gücü (varyantlar dahil) */
export function bestNormalPower(pets: OwnedPet[]): number {
  if (pets === cacheKey) return cacheVal
  let best = 5
  for (const p of pets) {
    const d = PET_BY_ID[p.d]
    if (d && d.tier === 'normal') best = Math.max(best, d.power * variantMult(p))
  }
  cacheKey = pets
  cacheVal = best
  return best
}
/** Koca/Dev/Ulu petler en iyi normal pete oranla ölçeklenir */
export function petPower(p: OwnedPet, best: number): number {
  const d = PET_BY_ID[p.d]
  if (!d) return 0
  return d.tier === 'normal' ? d.power * variantMult(p) : best * TIERS[d.tier].ratio * variantMult(p)
}
