export interface Theme {
  top: string
  bottom: string
  sun: string
  sunI: number
  hemi: string
  hemiI: number
  /** kırkyama zemin renkleri */
  ground: [string, string, string, string]
  edge: string
  sea: string
  stars?: boolean
}
export type DecorKind =
  | 'cottonTree' | 'tuft' | 'flower' | 'palm' | 'parasol' | 'shell' | 'beadCluster' | 'cart' | 'woolHill'
  | 'knitPine' | 'icicle' | 'pompomTree' | 'pincushion' | 'spoolColumn' | 'thimble' | 'laceArch' | 'stuffing'
  | 'kite' | 'zipTower' | 'hologram' | 'pin' | 'capsule' | 'bobbin' | 'yarnRock' | 'crystalStar' | 'scissorArch' | 'lantern'
export type Place = 'edge' | 'in' | 'out'
export interface Zone {
  id: number
  world: number
  name: string
  theme: Theme
  decor: [DecorKind, number, Place, number, number][]
}
export interface World {
  id: number
  name: string
  currency: string
  color: string
  color2: string
  zones: number[]
}

export const WORLDS: World[] = [
  { id: 0, name: 'Kırkyama Vadisi', currency: 'Coin', color: '#ffc533', color2: '#e08a00', zones: [0, 1, 2, 3] },
  { id: 1, name: 'Kadife Düşler', currency: 'Kadife Coin', color: '#ff7fc4', color2: '#c63f93', zones: [4, 5, 6] },
  { id: 2, name: 'Neon Fermuar', currency: 'Neon Coin', color: '#3df5e0', color2: '#0fa39c', zones: [7, 8, 9] },
  { id: 3, name: 'Gece Kadifesi', currency: 'Gece Coin', color: '#b79bff', color2: '#6a43e0', zones: [10, 11] },
]

export const ZONES: Zone[] = [
  {
    id: 0, world: 0, name: 'Pamuk Çayırı',
    theme: { top: '#4fb4ff', bottom: '#d9f4ff', sun: '#fff3d6', sunI: 2.6, hemi: '#cfeeff', hemiI: 1.3, ground: ['#7ed957', '#93e06a', '#6bcb4b', '#a7e87c'], edge: '#ff8f70', sea: '#6cc7f2' },
    decor: [['cottonTree', 26, 'edge', 0.9, 1.5], ['tuft', 90, 'in', 0.7, 1.3], ['flower', 60, 'in', 0.7, 1.3], ['stuffing', 14, 'out', 2, 5]],
  },
  {
    id: 1, world: 0, name: 'Keten Kıyısı',
    theme: { top: '#33b1ff', bottom: '#ffeccb', sun: '#ffedc0', sunI: 2.8, hemi: '#fff2d9', hemiI: 1.3, ground: ['#ffe0a3', '#ffd58a', '#ffebc2', '#f7cd85'], edge: '#38b6c9', sea: '#36b9e6' },
    decor: [['palm', 22, 'edge', 0.9, 1.4], ['parasol', 9, 'in', 0.9, 1.1], ['shell', 50, 'in', 0.6, 1.2], ['stuffing', 8, 'out', 2, 4]],
  },
  {
    id: 2, world: 0, name: 'Boncuk Ocağı',
    theme: { top: '#473a86', bottom: '#b48bd8', sun: '#ffe2ff', sunI: 2.0, hemi: '#c9b2ff', hemiI: 1.3, ground: ['#9a7fb8', '#8b70ab', '#a88dc6', '#7f659e'], edge: '#5b437a', sea: '#54398a' },
    decor: [['beadCluster', 46, 'edge', 0.8, 1.8], ['cart', 7, 'in', 0.9, 1.1], ['beadCluster', 16, 'in', 0.4, 0.7], ['lantern', 14, 'edge', 1, 1.2]],
  },
  {
    id: 3, world: 0, name: 'Yün Zirveler',
    theme: { top: '#5b9df0', bottom: '#eef7ff', sun: '#f2f8ff', sunI: 2.5, hemi: '#dcecff', hemiI: 1.4, ground: ['#dcebff', '#c3dcfa', '#eaf4ff', '#b3d2f5'], edge: '#7fb2e8', sea: '#9ed0f5' },
    decor: [['knitPine', 30, 'edge', 0.9, 1.7], ['icicle', 24, 'edge', 0.8, 1.6], ['woolHill', 16, 'out', 2, 4.5], ['tuft', 24, 'in', 0.5, 0.8]],
  },
  {
    id: 4, world: 1, name: 'Ponpon Korusu',
    theme: { top: '#8a4fd6', bottom: '#ffc6ea', sun: '#ffe6f6', sunI: 2.3, hemi: '#f2c9ff', hemiI: 1.4, ground: ['#c78be8', '#d79cf0', '#b878dc', '#e3b1f7'], edge: '#ff6fae', sea: '#a26be0' },
    decor: [['pompomTree', 30, 'edge', 0.9, 1.6], ['pincushion', 34, 'in', 0.6, 1.2], ['flower', 40, 'in', 0.7, 1.2], ['stuffing', 10, 'out', 2, 4]],
  },
  {
    id: 5, world: 1, name: 'Dantel Harabeleri',
    theme: { top: '#ff9d6b', bottom: '#fff0c9', sun: '#ffdca3', sunI: 2.7, hemi: '#ffe6c4', hemiI: 1.2, ground: ['#ecd2a5', '#e2c391', '#f5e0ba', '#d9b780'], edge: '#b98650', sea: '#e0a071' },
    decor: [['spoolColumn', 26, 'edge', 0.9, 1.6], ['thimble', 10, 'in', 0.8, 1.1], ['laceArch', 6, 'edge', 1, 1.2], ['tuft', 30, 'in', 0.5, 0.9]],
  },
  {
    id: 6, world: 1, name: 'Tül Bulutları',
    theme: { top: '#69b8ff', bottom: '#fff6fb', sun: '#fffbe8', sunI: 2.6, hemi: '#ffffff', hemiI: 1.5, ground: ['#c4e0ff', '#ffd0e8', '#dcd2ff', '#ffeebd'], edge: '#ffd35c', sea: '#cfe8ff' },
    decor: [['stuffing', 34, 'edge', 1, 2], ['kite', 14, 'edge', 1, 1.4], ['spoolColumn', 10, 'edge', 1.2, 1.6], ['stuffing', 22, 'out', 3, 6]],
  },
  {
    id: 7, world: 2, name: 'Fermuar Şehri',
    theme: { top: '#0d0b2b', bottom: '#4a2b86', sun: '#b7c6ff', sunI: 1.7, hemi: '#7f8cff', hemiI: 1.5, ground: ['#2d2f57', '#34376a', '#272a4d', '#3b3f78'], edge: '#1ce3d3', sea: '#141233', stars: true },
    decor: [['zipTower', 30, 'edge', 0.9, 1.7], ['hologram', 10, 'in', 0.9, 1.2], ['zipTower', 24, 'out', 2, 4], ['lantern', 10, 'edge', 1, 1.3]],
  },
  {
    id: 8, world: 2, name: 'İğne Laboratuvarı',
    theme: { top: '#07333f', bottom: '#2f9b9b', sun: '#d6fff6', sunI: 1.9, hemi: '#7ff0e4', hemiI: 1.4, ground: ['#39616e', '#416e7c', '#325560', '#4a7b89'], edge: '#ff4f9a', sea: '#0c3b44', stars: true },
    decor: [['pin', 34, 'edge', 0.9, 1.7], ['capsule', 16, 'edge', 1, 1.3], ['pin', 14, 'in', 0.4, 0.6], ['hologram', 6, 'in', 0.9, 1.1]],
  },
  {
    id: 9, world: 2, name: 'Bobin Çekirdeği',
    theme: { top: '#12021f', bottom: '#8c1f6d', sun: '#ffc4ec', sunI: 1.7, hemi: '#d472ff', hemiI: 1.4, ground: ['#3d2450', '#472b5e', '#341d45', '#52326c'], edge: '#ff3df0', sea: '#2a0a33', stars: true },
    decor: [['bobbin', 16, 'edge', 1, 1.5], ['capsule', 14, 'edge', 1, 1.4], ['beadCluster', 24, 'in', 0.4, 0.8], ['zipTower', 12, 'out', 2.5, 4]],
  },
  {
    id: 10, world: 3, name: 'Yıldız Tozu Uçurumu',
    theme: { top: '#05041a', bottom: '#2d2a7a', sun: '#d9d6ff', sunI: 1.9, hemi: '#8f8aff', hemiI: 1.5, ground: ['#35336f', '#3e3c80', '#2d2b60', '#484692'], edge: '#ffd84f', sea: '#0b0a2a', stars: true },
    decor: [['yarnRock', 20, 'edge', 0.9, 1.8], ['crystalStar', 34, 'in', 0.5, 1], ['yarnRock', 40, 'out', 1.5, 5], ['lantern', 10, 'edge', 1, 1.3]],
  },
  {
    id: 11, world: 3, name: 'Ulu Terzi Tapınağı',
    theme: { top: '#0b0212', bottom: '#5a1e8f', sun: '#ffe3c4', sunI: 2.0, hemi: '#c08bff', hemiI: 1.5, ground: ['#4a2a63', '#573373', '#3f2356', '#633c82'], edge: '#ffb23f', sea: '#1a0828', stars: true },
    decor: [['spoolColumn', 18, 'edge', 1.4, 2], ['scissorArch', 6, 'edge', 1, 1.3], ['crystalStar', 26, 'in', 0.5, 0.9], ['yarnRock', 26, 'out', 2, 5]],
  },
]

export const SECRETS = [
  { id: 's0', world: 0, name: 'Dikiş Arası', hint: 'Pamuk Çayırı\'nın sonunda, sağ duvardaki kurdele şelalesine doğru yürü. Kumaş her zaman göründüğü kadar sağlam değildir.' },
  { id: 's1', world: 1, name: 'Uçurtma Adası', hint: 'Tül Bulutları\'nda sol duvardaki boşluktan dışarı bak. Neredeyse görünmeyen bulutların üstünden zıpla.' },
  { id: 's2', world: 2, name: 'Ters Yüz Oda', hint: 'Fermuar Şehri\'nin sağ arka köşesindeki yeşil panelin üstünde 3 saniye kıpırdamadan dur.' },
  { id: 's3', world: 3, name: 'İğne Deliği Sunağı', hint: 'Ulu Terzi Tapınağı\'ndaki dev sandığın tam arkasında, dev iğnenin deliğinden geç.' },
]

/** Bölge açma ücreti; bir önceki bölgenin para birimiyle ödenir */
/** kapının ağırlığı: ilk kapılar çabuk, sonrakiler giderek uzun sürer */
const GATE = [0, 1.3, 7, 15, 26, 30, 42, 58, 60, 78, 95, 100]
export const zoneCost = (z: number) => (z === 0 ? 0 : Math.round(3000 * Math.pow(5, z - 1) * GATE[z]))
export const zoneCurrency = (z: number) => ZONES[Math.max(0, z - 1)].world
