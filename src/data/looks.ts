/** Oyuncunun ve kasabalıların görünüşü */
export type HatId =
  | 'yok' | 'fiyonk' | 'kasket' | 'kedi' | 'bere' | 'korsan' | 'maden' | 'hasir' | 'cicek' | 'kulaklik' | 'boynuz' | 'kask' | 'silindir' | 'cadi' | 'tac'
export type BackId = 'yok' | 'canta' | 'kanat' | 'pelerin' | 'peri' | 'jet' | 'ejder'
export type HairStyle = 'kivircik' | 'duz' | 'topuz' | 'daginik' | 'kel'
export interface DollLook {
  skin: string
  hair: string
  style?: HairStyle
  outfit: OutfitId
  hat: HatId
  back: BackId
  beard?: boolean
  glasses?: boolean
}
export const OUTFITS = {
  klasik: { name: 'Klasik Tulum', top: '#ffd84f', pants: '#3f6fd6', shoe: '#ff5f6d' },
  orman: { name: 'Orman', top: '#8fdc5a', pants: '#7a5230', shoe: '#3f9a48' },
  deniz: { name: 'Denizci', top: '#ffffff', pants: '#22408f', shoe: '#ff5f6d' },
  seker: { name: 'Şekerleme', top: '#ff8fc7', pants: '#fff0f8', shoe: '#b45cff' },
  gece: { name: 'Gece Kuşu', top: '#3a2f5e', pants: '#171226', shoe: '#8d7bff' },
  lav: { name: 'Lav', top: '#ff4b2b', pants: '#3a1a1a', shoe: '#ffb52e' },
  neon: { name: 'Neon', top: '#1b2430', pants: '#0f1620', shoe: '#36ffe0' },
  robot: { name: 'Robot Zırhı', top: '#c9d4e4', pants: '#7b8aa3', shoe: '#ff8a2f' },
  altin: { name: 'Altın Sırma', top: '#ffce3a', pants: '#fff6da', shoe: '#e09a00' },
  kral: { name: 'Kraliyet', top: '#7a2fd1', pants: '#4a1a8a', shoe: '#ffd23f' },
} as const
export type OutfitId = keyof typeof OUTFITS

export type LookSlot = 'outfit' | 'hat' | 'back'
export interface LookItem {
  slot: LookSlot
  id: string
  name: string
  /** gem fiyatı; 0 ise baştan açık */
  gems?: number
  /** satın alınmıyorsa nasıl kazanılacağı */
  how?: string
  stars?: number
}
const O = (id: OutfitId, x: Partial<LookItem>): LookItem => ({ slot: 'outfit', id, name: OUTFITS[id].name, ...x })
export const LOOKS: LookItem[] = [
  O('klasik', { gems: 0 }), O('orman', { gems: 0 }), O('deniz', { gems: 150 }), O('seker', { gems: 300 }), O('gece', { gems: 300 }),
  O('lav', { gems: 600 }), O('neon', { gems: 1000 }), O('robot', { how: 'Kule 25. kat' }), O('altin', { stars: 24 }), O('kral', { how: 'Yeniden doğ' }),
  { slot: 'hat', id: 'yok', name: 'Şapkasız', gems: 0 },
  { slot: 'hat', id: 'fiyonk', name: 'Fiyonk', gems: 0 },
  { slot: 'hat', id: 'kasket', name: 'Kasket', gems: 100 },
  { slot: 'hat', id: 'kedi', name: 'Kedi Kulağı', gems: 250 },
  { slot: 'hat', id: 'korsan', name: 'Korsan', how: 'Kaptan Poyraz' },
  { slot: 'hat', id: 'maden', name: 'Baret', how: 'Madenci Taşkın' },
  { slot: 'hat', id: 'bere', name: 'Bere', how: 'Pufi' },
  { slot: 'hat', id: 'hasir', name: 'Hasır Şapka', how: 'Arkeolog Defne' },
  { slot: 'hat', id: 'cicek', name: 'Çiçek Tacı', how: 'Çoban Lodos' },
  { slot: 'hat', id: 'kulaklik', name: 'Kulaklık', how: 'DJ Zıpzıp' },
  { slot: 'hat', id: 'silindir', name: 'Silindir Şapka', gems: 600 },
  { slot: 'hat', id: 'cadi', name: 'Cadı Şapkası', gems: 900 },
  { slot: 'hat', id: 'boynuz', name: 'Boynuz', how: 'Mühendis Volta' },
  { slot: 'hat', id: 'kask', name: 'Uzay Kaskı', how: 'Astronot Alya' },
  { slot: 'hat', id: 'tac', name: 'Taç', how: 'Bilge Makara' },
  { slot: 'back', id: 'yok', name: 'Boş', gems: 0 },
  { slot: 'back', id: 'canta', name: 'Sırt Çantası', gems: 150 },
  { slot: 'back', id: 'pelerin', name: 'Pelerin', gems: 800 },
  { slot: 'back', id: 'kanat', name: 'Melek Kanadı', stars: 12 },
  { slot: 'back', id: 'peri', name: 'Peri Kanadı', how: 'Orman Perisi Mira' },
  { slot: 'back', id: 'jet', name: 'Jet Çantası', how: 'Profesör Pırtık' },
  { slot: 'back', id: 'ejder', name: 'Ejder Kanadı', how: '3 kez yeniden doğ' },
]
export const lookKey = (i: Pick<LookItem, 'slot' | 'id'>) => i.slot + ':' + i.id
export const LOOK_BY_KEY: Record<string, LookItem> = Object.fromEntries(LOOKS.map((i) => [lookKey(i), i]))
export const SKINS = ['#ffd9b3', '#ffe8d1', '#e8b48a', '#c68a5c', '#8d5a3b', '#9be08a', '#b9a0ff', '#8fd6ff']
export const HAIRS = ['#e8622c', '#2b2030', '#6b3f22', '#ffcf4a', '#f2f2f5', '#ff6fae', '#4fb4ff', '#5fd068']
export const DEFAULT_LOOK: DollLook = { skin: SKINS[0], hair: HAIRS[0], outfit: 'klasik', hat: 'fiyonk', back: 'yok' }
