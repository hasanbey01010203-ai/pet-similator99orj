export type Rarity = 'basic' | 'rare' | 'epic' | 'legendary' | 'mythical' | 'secret' | 'exclusive'
export type Tier = 'normal' | 'koca' | 'dev' | 'ulu'
export type Variant = 'normal' | 'golden' | 'rainbow'

export interface Look {
  /** gövde, göbek, vurgu renkleri */
  c: string
  b: string
  a: string
  ear?: 'cat' | 'floppy' | 'bunny' | 'round' | 'tuft' | 'leaf'
  tail?: 'thin' | 'puff' | 'bushy' | 'lizard' | 'fish' | 'flame'
  wing?: 'feather' | 'bat' | 'bug' | 'moth'
  horn?: 'uni' | 'ram' | 'antler' | 'spikes' | 'antenna' | 'crystal' | 'nubs'
  x?: Extra[]
  face?: FaceKind
  pat?: 'stripes' | 'spots' | 'patch' | 'stars'
  /** neon parlayan vurgular */
  glow?: boolean
  long?: boolean
}
export type Extra =
  | 'beak' | 'shell' | 'turtle' | 'gills' | 'claws' | 'scarf' | 'crown' | 'halo' | 'mushroom'
  | 'mane' | 'snout' | 'trunk' | 'fin' | 'tentacles' | 'visor' | 'legs' | 'zipper' | 'gear'
  | 'wool' | 'scissors' | 'saturn' | 'needle'
export type FaceKind = 'happy' | 'sleepy' | 'fierce' | 'star' | 'cyclops' | 'glow' | 'cross' | 'owl' | 'mask'

export interface PetDef {
  id: string
  name: string
  rarity: Rarity
  tier: Tier
  power: number
  look: Look
}
export interface OwnedPet {
  u: string
  d: string
  v: Variant
  s: boolean
  l: boolean
  /** oyuncunun verdiği ad */
  n?: string
}
