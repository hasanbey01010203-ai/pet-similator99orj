import type { DollLook } from './looks'
import type { BoostId } from './meta'

/** coins: bölgenin yumurta fiyatının katı */
export interface Reward { coins?: number; gems?: number; ticket?: number; potion?: BoostId; pet?: string; look?: string }
/** yön okunun götürdüğü yer */
export type GoalKind = 'break' | 'egg' | 'upgrade' | 'npc' | 'gate' | 'boss' | 'star' | 'wheel' | 'golden' | 'race' | 'tower' | 'bank' | 'rebirth' | 'none'
/**
 * key: `stats` sayacı ya da türetilmiş değer (bkz. `readKey`).
 * abs: sayaç baştan beri sayılır; yoksa görev alındıktan sonrası sayılır.
 */
export interface Quest { id: string; text: string; key: string; need: number; reward: Reward; abs?: boolean }
export interface Step extends Quest { zone: number; goal: GoalKind }

const S = (zone: number, id: string, text: string, key: string, need: number, goal: GoalKind, reward: Reward, abs = false): Step => ({ zone, id, text, key, need, goal, reward, abs })
const BOSS = ['Çayır Sandığı', 'Kıyı Sandığı', 'Maden Sandığı', 'Dev Buz Sandığı', 'Koru Sandığı', 'Harabe Sandığı', 'Bulut Sandığı', 'Şehir Sandığı', 'Lab Sandığı', 'Çekirdek Sandığı', 'Uçurum Sandığı', 'Ulu Kozmik Sandık']
const boss = (z: number) => S(z, 'boss' + z, `${BOSS[z]}'nı kır`.replace("Sandık'nı", "Sandık'ı"), 'boss' + z, 1, 'boss', { coins: 5, gems: 20 + z * 10 })
const gate = (z: number, text: string) => S(z - 1, 'kapi' + z, text, 'zone', z, 'gate', { gems: 50 + z * 20, ticket: 1 }, true)

/** Ana görev zinciri: her zaman tek bir sıradaki hedef vardır, ödülü kendiliğinden gelir */
export const MAIN: Step[] = [
  S(0, 'ilk', '3 nesne kır', 'broken', 3, 'break', { coins: 1 }),
  S(0, 'yumurta', 'Meydanda bir yumurta aç', 'eggs', 1, 'egg', { gems: 30 }),
  S(0, 'takim', 'Takımını 3 pete çıkar', 'team', 3, 'egg', { coins: 3 }, true),
  S(0, 'guc', 'Bir yükseltme al', 'upgrades', 1, 'upgrade', { gems: 40 }),
  S(0, 'nene', 'Terzi Nene ile konuş', 'talk0', 1, 'npc', { coins: 3 }, true),
  gate(1, "Keten Kıyısı'nı aç"),
  S(1, 'cark', "Şans Çarkı'nı çevir", 'spins', 1, 'wheel', { gems: 40 }),
  S(1, 'yildiz', 'Bir Gizli Yıldız bul', 'stars', 1, 'star', { gems: 50 }, true),
  boss(1),
  gate(2, "Boncuk Ocağı'nı aç"),
  S(2, 'altin', 'Altın pet yap', 'fuse', 1, 'golden', { gems: 80 }),
  boss(2),
  gate(3, "Yün Zirveler'i aç"),
  S(3, 'yaris', 'Hoverboard yarışını bitir', 'races', 1, 'race', { ticket: 2 }),
  S(3, 'kule', "Sonsuz Kule'de 3. kata çık", 'tower', 3, 'tower', { gems: 100 }, true),
  boss(3),
  gate(4, 'Kadife Düşler dünyasına geç'),
  S(4, 'banka', 'Bankaya para yatır', 'bankin', 1, 'bank', { gems: 80 }),
  boss(4),
  gate(5, "Dantel Harabeleri'ni aç"),
  S(5, 'cosku', "Coşku'yu 2 kez patlat", 'rage', 2, 'break', { potion: 'damage' }),
  boss(5),
  gate(6, "Tül Bulutları'nı aç"),
  S(6, 'gokkusagi', 'Gökkuşağı pet yap', 'rainbow', 1, 'golden', { gems: 200 }),
  boss(6),
  gate(7, 'Neon Fermuar dünyasına geç'),
  S(7, 'oda', 'Bir gizli oda bul', 'secrets', 1, 'none', { potion: 'luck' }, true),
  boss(7),
  gate(8, "İğne Laboratuvarı'nı aç"),
  S(8, 'kule2', "Sonsuz Kule'de 20. kata çık", 'tower', 20, 'tower', { gems: 300 }, true),
  boss(8),
  gate(9, "Bobin Çekirdeği'ni aç"),
  S(9, 'yildiz2', '12 Gizli Yıldız bul', 'stars', 12, 'star', { gems: 300 }, true),
  boss(9),
  gate(10, 'Gece Kadifesi dünyasına geç'),
  S(10, 'index', "Index'te 35 pet topla", 'index', 35, 'egg', { ticket: 3 }, true),
  boss(10),
  gate(11, "Ulu Terzi Tapınağı'nı aç"),
  boss(11),
  S(11, 'dogus', 'Yeniden doğ', 'rebirth', 1, 'rebirth', { gems: 1000 }, true),
]

export interface Npc { name: string; hello: string; mid: string; bye: string; look: DollLook; size?: number; quests: Quest[] }
const g = (z: number, n: number) => Math.round((n * (1 + z * 0.5)) / 10) * 10
const Q = (id: string, text: string, key: string, need: number, reward: Reward, abs = false): Quest => ({ id, text, key, need, reward, abs })
/** Her bölgede bir kasabalı; üç görevi sırayla verir */
export const NPCS: Npc[] = [
  {
    name: 'Terzi Nene', hello: 'Hoş geldin yavrum! Vadinin düğmeleri her yere saçıldı. Toplamama yardım eder misin?', mid: 'Elin çabukmuş maşallah.', bye: 'Bu yumurcak da seninle gelsin, iyi bak ona!',
    look: { skin: '#ffe0c4', hair: '#f2f2f5', style: 'topuz', outfit: 'seker', hat: 'yok', back: 'yok', glasses: true },
    quests: [Q('n0a', '15 Coin Yığını kır', 'k_pile', 15, { gems: g(0, 50) }), Q('n0b', '10 yumurta aç', 'eggs', 10, { gems: g(0, 60), potion: 'luck' }), Q('n0c', "Çayır Sandığı'nı kır", 'boss0', 1, { pet: 'starter2' })],
  },
  {
    name: 'Kaptan Poyraz', hello: 'Ahoy! Gemim kuma oturdu. Direğin tepesinden manzaraya baktın mı hiç?', mid: 'Senden iyi tayfa olur!', bye: 'Bu şapka sana benden yakıştı.',
    look: { skin: '#e8b48a', hair: '#2b2030', outfit: 'deniz', hat: 'korsan', back: 'yok', beard: true },
    quests: [Q('n1a', '12 Dikiş Kutusu kır', 'k_crate', 12, { gems: g(1, 60) }), Q('n1b', "Kıyı'da 2 Gizli Yıldız bul", 'star1', 2, { ticket: 2 }, true), Q('n1c', '2 sürpriz etkinliği tamamla', 'events', 2, { look: 'hat:korsan', gems: g(1, 60) })],
  },
  {
    name: 'Madenci Taşkın', hello: 'Asansörle yukarı çıktın mı? Ocağın en güzel manzarası orada.', mid: 'Kazmaya devam!', bye: 'Baretini tak, kafan sağlam kalsın.',
    look: { skin: '#c68a5c', hair: '#6b3f22', outfit: 'orman', hat: 'maden', back: 'canta', beard: true },
    quests: [Q('n2a', '10 Gem Yığını kır', 'k_gems', 10, { gems: g(2, 70) }), Q('n2b', '2 Altın pet yap', 'fuse', 2, { potion: 'coin', ticket: 1 }), Q('n2c', "Maden Sandığı'nı 3 kez kır", 'boss2', 3, { look: 'hat:maden', gems: g(2, 70) })],
  },
  {
    name: 'Pufi', hello: 'Brrr! Zirveye tırmanan ilk kişi sen ol, tepede bir sürpriz var.', mid: 'Sen de kar gibi hızlısın.', bye: 'Bu bereyi kendim ördüm!', size: 1.35,
    look: { skin: '#dff1ff', hair: '#ffffff', style: 'daginik', outfit: 'deniz', hat: 'bere', back: 'yok', beard: true },
    quests: [Q('n3a', '10 Teneke Kasa kır', 'k_safe', 10, { gems: g(3, 70) }), Q('n3b', "Zirveler'deki 3 Gizli Yıldızı bul", 'star3', 3, { ticket: 2 }, true), Q('n3c', '2 yarış bitir', 'races', 2, { look: 'hat:bere', gems: g(3, 70) })],
  },
  {
    name: 'Orman Perisi Mira', hello: 'Mantarların üstüne zıpla, seni ağaç eve kadar fırlatırlar!', mid: 'Hihi, ne güzel zıplıyorsun.', bye: 'Artık senin de kanatların var.',
    look: { skin: '#ffe8d1', hair: '#ff6fae', style: 'duz', outfit: 'orman', hat: 'cicek', back: 'peri' },
    quests: [Q('n4a', '30 yumurta aç', 'eggs', 30, { gems: g(4, 70) }), Q('n4b', 'Trambolinde 20 kez zıpla', 'bounce', 20, { potion: 'luck' }), Q('n4c', "Koru Sandığı'nı 3 kez kır", 'boss4', 3, { look: 'back:peri', gems: g(4, 70) })],
  },
  {
    name: 'Arkeolog Defne', hello: 'Bu piramidin tepesinde bin yıllık bir yıldız parlıyor. Merdivenlerden çık!', mid: 'Harika bir buluş!', bye: 'Güneşte başın yanmasın.',
    look: { skin: '#e8b48a', hair: '#6b3f22', style: 'duz', outfit: 'orman', hat: 'hasir', back: 'canta', glasses: true },
    quests: [Q('n5a', '8 Mini Sandık kır', 'k_mini', 8, { gems: g(5, 80) }), Q('n5b', "Harabeler'deki 3 Gizli Yıldızı bul", 'star5', 3, { ticket: 3 }, true), Q('n5c', "Index'te 25 pet topla", 'index', 25, { look: 'hat:hasir', gems: g(5, 80) }, true)],
  },
  {
    name: 'Çoban Lodos', hello: 'Balon az sonra kalkıyor, sepete atla! Bulutların üstünden her şey minicik.', mid: 'Kuzularım seni sevdi.', bye: 'Bu taç bulut çiçeklerinden.',
    look: { skin: '#ffd9b3', hair: '#ffcf4a', outfit: 'seker', hat: 'bere', back: 'yok', beard: true },
    quests: [Q('n6a', '10 balon patlat', 'balloons', 10, { gems: g(6, 80) }), Q('n6b', "Coşku'yu 5 kez patlat", 'rage', 5, { potion: 'damage', ticket: 1 }), Q('n6c', "Bulut Sandığı'nı 3 kez kır", 'boss6', 3, { look: 'hat:cicek', gems: g(6, 80) })],
  },
  {
    name: 'DJ Zıpzıp', hello: 'Şehir hiç uyumaz! Asansörle çatıya çık, çatıdan çatıya zıpla!', mid: 'Ritmi yakaladın!', bye: 'Al bu kulaklığı, sesi sonuna kadar aç.',
    look: { skin: '#b9a0ff', hair: '#4fb4ff', style: 'daginik', outfit: 'neon', hat: 'kulaklik', back: 'yok', glasses: true },
    quests: [Q('n7a', 'Nesnelere 80 kez tıkla', 'clicks', 80, { gems: g(7, 80) }), Q('n7b', '3 yarış bitir', 'races', 3, { ticket: 3 }), Q('n7c', "Şehir Sandığı'nı 4 kez kır", 'boss7', 4, { look: 'hat:kulaklik', gems: g(7, 80) })],
  },
  {
    name: 'Profesör Pırtık', hello: 'Dokunma! Tamam, dokunabilirsin. Bobinden kıvılcım çıkarsa bana haber ver.', mid: 'İlginç, çok ilginç!', bye: 'Jet çantası bitti! Uçmuyor ama çok havalı.',
    look: { skin: '#ffe8d1', hair: '#f2f2f5', style: 'daginik', outfit: 'robot', hat: 'yok', back: 'jet', glasses: true },
    quests: [Q('n8a', '8 pet birleştir', 'fuse', 8, { gems: g(8, 80) }), Q('n8b', '3 iksir iç', 'potions', 3, { potion: 'coin', ticket: 2 }), Q('n8c', "Sonsuz Kule'de 22. kata çık", 'tower', 22, { look: 'back:jet', gems: g(8, 80) }, true)],
  },
  {
    name: 'Mühendis Volta', hello: 'Çekirdek tam güçte! Pilonların tepesine çıkmak ister misin?', mid: 'Verim yüzde yüz on!', bye: 'Boynuzlar takıldı, güç yükleniyor.',
    look: { skin: '#c9d4e4', hair: '#3b4256', style: 'kel', outfit: 'robot', hat: 'boynuz', back: 'jet' },
    quests: [Q('n9a', '30 Teneke Kasa kır', 'k_safe', 30, { gems: g(9, 80) }), Q('n9b', '3 Coin Hırsızı yakala', 'thief', 3, { ticket: 4 }), Q('n9c', "Çekirdek Sandığı'nı 4 kez kır", 'boss9', 4, { look: 'hat:boynuz', gems: g(9, 80) })],
  },
  {
    name: 'Astronot Alya', hello: 'Dünya buradan bir düğme kadar görünüyor. Uçan kayalara tırmanabilir misin?', mid: 'Yörüngedesin!', bye: 'Kaskını tak, yıldızlara gidiyoruz.',
    look: { skin: '#c68a5c', hair: '#2b2030', style: 'duz', outfit: 'robot', hat: 'kask', back: 'jet' },
    quests: [Q('n10a', '80 yumurta aç', 'eggs', 80, { gems: g(10, 80) }), Q('n10b', "Uçurum'daki 3 Gizli Yıldızı bul", 'star10', 3, { ticket: 4 }, true), Q('n10c', "Uçurum Sandığı'nı 4 kez kır", 'boss10', 4, { look: 'hat:kask', gems: g(10, 80) })],
  },
  {
    name: 'Bilge Makara', hello: 'Her ipliğin bir sonu, her sonun yeni bir ilmeği vardır.', mid: 'İlmek ilmek ilerliyorsun.', bye: 'Bu taç artık senin. Dünya seninle yeniden dokunacak.',
    look: { skin: '#9be08a', hair: '#f2f2f5', style: 'duz', outfit: 'kral', hat: 'tac', back: 'pelerin', beard: true },
    quests: [Q('n11a', "Ulu Kozmik Sandık'ı 3 kez kır", 'boss11', 3, { gems: g(11, 100) }), Q('n11b', '24 Gizli Yıldız bul', 'stars', 24, { potion: 'luck', ticket: 5 }, true), Q('n11c', "Sonsuz Kule'de 45. kata çık", 'tower', 45, { look: 'hat:tac', gems: g(11, 150) }, true)],
  },
]

/** Her gün üçü seçilir */
export const DAILY_POOL: Quest[] = [
  Q('d_kir', '120 nesne kır', 'broken', 120, { gems: 80 }),
  Q('d_yum', '15 yumurta aç', 'eggs', 15, { gems: 80 }),
  Q('d_boss', '3 Boss Sandığı kır', 'bosses', 3, { ticket: 2 }),
  Q('d_olay', '2 sürpriz etkinliği tamamla', 'events', 2, { potion: 'coin' }),
  Q('d_yaris', 'Bir yarış bitir', 'races', 1, { gems: 80 }),
  Q('d_cosku', "Coşku'yu 3 kez patlat", 'rage', 3, { potion: 'damage' }),
  Q('d_tik', 'Nesnelere 40 kez tıkla', 'clicks', 40, { gems: 80 }),
  Q('d_sev', 'Petlerini 5 kez sev', 'pats', 5, { gems: 60 }),
  Q('d_cark', "Şans Çarkı'nı çevir", 'spins', 1, { gems: 80 }),
  Q('d_kat', "Kule'de 3 kat geç", 'floors', 3, { ticket: 2 }),
]

export interface Achievement { id: string; name: string; text: string; key: string; steps: number[]; gems: number[] }
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'kir', name: 'Kırıcı', text: 'nesne kır', key: 'broken', steps: [50, 500, 5000, 25000], gems: [30, 100, 400, 1500] },
  { id: 'yum', name: 'Yumurtacı', text: 'yumurta aç', key: 'eggs', steps: [10, 100, 1000, 5000], gems: [30, 100, 400, 1500] },
  { id: 'kol', name: 'Koleksiyoncu', text: 'farklı pet bul', key: 'index', steps: [10, 25, 45, 65, 82], gems: [50, 150, 400, 1000, 3000] },
  { id: 'san', name: 'Sandık Avcısı', text: 'Boss Sandığı kır', key: 'bosses', steps: [1, 20, 100, 400], gems: [20, 120, 400, 1200] },
  { id: 'yil', name: 'Yıldız Toplayıcı', text: 'Gizli Yıldız bul', key: 'stars', steps: [3, 12, 24, 36], gems: [60, 200, 500, 1500] },
  { id: 'gez', name: 'Gezgin', text: 'bölge aç', key: 'zoneMax', steps: [3, 6, 9, 12], gems: [60, 150, 300, 600] },
  { id: 'kas', name: 'Kâşif', text: 'gizli oda bul', key: 'secrets', steps: [1, 2, 3, 4], gems: [100, 200, 300, 600] },
  { id: 'ter', name: 'Usta Terzi', text: 'pet birleştir', key: 'fuse', steps: [1, 10, 60], gems: [30, 150, 600] },
  { id: 'etk', name: 'Etkinlikçi', text: 'etkinlik tamamla', key: 'events', steps: [2, 15, 60], gems: [40, 200, 700] },
  { id: 'ded', name: 'Dedektif', text: 'Coin Hırsızı yakala', key: 'thief', steps: [1, 5, 20], gems: [40, 150, 500] },
  { id: 'sam', name: 'Şampiyon', text: 'pistte altın madalya al', key: 'golds', steps: [1, 2, 3, 4], gems: [100, 200, 300, 500] },
  { id: 'kul', name: 'Kule Muhafızı', text: 'kule katı geç', key: 'tower', steps: [5, 20, 40, 70], gems: [50, 200, 500, 1500] },
  { id: 'cos', name: 'Coşkulu', text: 'kez Coşku patlat', key: 'rage', steps: [3, 30, 120], gems: [30, 150, 500] },
  { id: 'hay', name: 'Hayvansever', text: 'kez pet sev', key: 'pats', steps: [1, 30, 150], gems: [20, 100, 300] },
  { id: 'dos', name: 'Sadık Dost', text: 'dakika oyna', key: 'minutes', steps: [15, 60, 240], gems: [50, 200, 800] },
  { id: 'ank', name: 'Anka', text: 'kez yeniden doğ', key: 'rebirth', steps: [1, 3, 5], gems: [500, 1000, 2000] },
]
export const STAR_REWARDS: { need: number; text: string; reward: Reward }[] = [
  { need: 6, text: '2 Bilet', reward: { ticket: 2 } },
  { need: 12, text: 'Melek Kanadı', reward: { look: 'back:kanat' } },
  { need: 18, text: '500 Gem', reward: { gems: 500 } },
  { need: 24, text: 'Altın Sırma', reward: { look: 'outfit:altin' } },
  { need: 36, text: 'Dev Yıldız Avcısı', reward: { pet: 'd_yildiz' } },
]
