import { WORLDS, ZONES } from '../data/worlds'
import type { V3 } from '../three/geo'

/**
 * Her bölgenin tırmanılabilen simge yapısı. Aynı parça listesi hem modeli hem çarpışmayı üretir.
 * Kutu/silindir/konide p = taban ortası, top/halkada merkez. solid: içinden geçilmez, üstünde durulur.
 * plat: yalnızca üstüne inilebilen tek yönlü platform.
 */
export interface Part { s: 'box' | 'cyl' | 'cone' | 'ball' | 'ring'; p: V3; d: V3; c: string; r?: V3; solid?: boolean; plat?: boolean; glow?: boolean }
export interface Mover { x: number; z: number; hx: number; hz: number; y0: number; y1: number; period: number; kind: 'lift' | 'balloon'; c: string }
/** v: fırlatma hızı (yükseklik = v² / 80) */
export interface Pad { x: number; y: number; z: number; r: number; v: number; c: string; hidden?: boolean }
export interface Spin { p: V3; axis: 'x' | 'y' | 'z'; speed: number; parts: Part[]; bob?: number }
export interface Landmark { name: string; parts: Part[]; movers: Mover[]; pads: Pad[]; spins: Spin[]; star: V3; altar?: V3 }

type Opt = Partial<Pick<Part, 'r' | 'solid' | 'plat' | 'glow'>>
const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, o: Opt = {}): Part => ({ s: 'box', p: [x, y, z], d: [w, h, d], c, ...o })
const solid = (x: number, y: number, z: number, w: number, h: number, d: number, c: string): Part => box(x, y, z, w, h, d, c, { solid: true })
/** üstü y yüksekliğinde olan platform */
const plat = (x: number, y: number, z: number, w: number, d: number, c: string, h = 0.5): Part => box(x, y - h, z, w, h, d, c, { plat: true })
const cyl = (x: number, y: number, z: number, r: number, h: number, c: string, o: Opt = {}, r2 = r): Part => ({ s: 'cyl', p: [x, y, z], d: [r, h, r2], c, ...o })
const cone = (x: number, y: number, z: number, r: number, h: number, c: string, o: Opt = {}): Part => ({ s: 'cone', p: [x, y, z], d: [r, h, r], c, ...o })
const ball = (x: number, y: number, z: number, r: number, c: string, o: Opt & { sy?: number } = {}): Part => ({ s: 'ball', p: [x, y, z], d: [r, r * (o.sy ?? 1), r], c, ...o })
const ring = (x: number, y: number, z: number, r: number, t: number, c: string, o: Opt = {}): Part => ({ s: 'ring', p: [x, y, z], d: [r, t, r], c, ...o })
const pad = (x: number, y: number, z: number, r: number, v: number, c = '#ff5fa8', hidden = false): Pad => ({ x, y, z, r, v, c, hidden })
const range = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i))
const lm = (name: string, star: V3, parts: (Part | Part[])[], o: Partial<Landmark> = {}): Landmark => ({ name, star, parts: parts.flat(), movers: [], pads: [], spins: [], ...o })
/** Kenarları açık renk çizgili pencere sıraları */
const windows = (x: number, z: number, w: number, d: number, h: number, c: string) =>
  range(Math.floor((h - 1) / 2.2), (i) => box(x, 1.4 + i * 2.2, z, w + 0.1, 0.7, d + 0.1, c, { glow: true }))

export const LANDMARKS: Landmark[] = [
  lm('Yel Değirmeni', [-4, 15.6, -3], [
    solid(-4, 0, -3, 6, 14, 6, '#fff6e2'), box(-4, 3, -3, 6.2, 1, 6.2, '#ff8f70'), box(-4, 10.4, -3, 6.2, 1, 6.2, '#ff8f70'),
    plat(-4, 14, -3, 8, 8, '#e2543f', 0.9), range(4, (i) => box(-4 + (i % 2 ? 3.4 : -3.4), 14, -3 + (i > 1 ? 3.4 : -3.4), 1.1, 1.2, 1.1, '#fff6e2')),
    plat(-4, 7, -3, 12, 12, '#b9743c'), range(4, (i) => box(-4 + (i % 2 ? 5.6 : -5.6), 0, -3 + (i > 1 ? 5.6 : -5.6), 0.6, 6.6, 0.6, '#8a5630')),
    range(5, (i) => solid(8 - 2.8 * i, 0, 3.8, 2.8, 1.4 * (i + 1), 2.8, i % 2 ? '#e8b93f' : '#f5cf5c')),
    box(-4, 0, 0.1, 2, 3.2, 0.3, '#8a5630'), box(-6, 7.6, 0.05, 1.2, 1.4, 0.2, '#8fe8ff', { glow: true }), box(-2, 7.6, 0.05, 1.2, 1.4, 0.2, '#8fe8ff', { glow: true }),
  ], {
    pads: [pad(-8.6, 7, -7.4, 1.3, 26)],
    spins: [{ p: [-4, 12.2, 0.9], axis: 'z', speed: 0.8, parts: [cyl(0, 0, 0, 0.6, 0.5, '#8a5630', { r: [Math.PI / 2, 0, 0] }), ...range(4, (i): Part => ({ s: 'box', p: [Math.sin((i * Math.PI) / 2) * 0.4, Math.cos((i * Math.PI) / 2) * 0.4, 0], d: [1.5, 4.2, 0.2], c: i % 2 ? '#ffffff' : '#ffd84f', r: [0, 0, (-i * Math.PI) / 2] }))] }],
  }),
  lm('Karaya Oturmuş Gemi', [0, 15.6, 1], [
    solid(0, 0, 0, 9, 3, 20, '#a9673a'), box(0, 1, 0, 9.3, 0.6, 20.3, '#ffe0a3'), box(0, 0, 11, 5, 3.8, 3, '#a9673a'), box(0, 0, 13, 2, 4.6, 2, '#8a5230'),
    range(2, (i) => box(i ? 4.3 : -4.3, 3, -1, 0.5, 0.9, 13, '#ffe0a3')), solid(6.2, 0, 7.5, 3, 1.5, 3, '#c98a4e'),
    solid(0, 3, -7, 7, 3, 5, '#ff6f61'), box(0, 5.6, -7, 7.6, 0.5, 5.6, '#ffffff'), solid(2.4, 3, -3.4, 2.2, 1.5, 2.2, '#c98a4e'),
    cyl(0, 3, 1, 0.4, 14, '#7a4a28'), plat(0, 14, 1, 4.4, 4.4, '#c98a4e'), box(0, 6.5, 1.5, 8.4, 6, 0.25, '#ffffff'), box(0, 8.8, 1.7, 8.4, 1.4, 0.1, '#ff6f61'),
    box(0.9, 16, 1, 1.8, 1, 0.12, '#3b2a4a'), range(3, (i) => cyl(4.6, 1.8, 4 - i * 3.4, 0.45, 0.2, '#8fe8ff', { r: [0, 0, Math.PI / 2] })),
  ], { pads: [pad(0, 6.1, -7, 1.4, 29.5, '#4fd0ff')] }),
  lm('Kristal Ocağı', [1, 13.5, -4], [
    solid(-3, 0, -9, 16, 3, 7, '#5b5478'), solid(-5, 3, -9.5, 11, 3, 5.5, '#6d6590'), solid(-7, 6, -10, 6, 3, 4, '#7f77a6'), solid(-9.4, 0, -4, 3, 1.5, 3, '#8a5630'), solid(1.6, 3, -7.2, 2, 1.5, 2, '#8a5630'), solid(-2.6, 6, -8, 2, 1.5, 2, '#8a5630'),
    plat(1, 12, -4, 8.4, 8, '#b9743c'), range(4, (i) => box(1 + (i % 2 ? 3.7 : -3.7), 0, -4 + (i > 1 ? 3.5 : -3.5), 0.6, 11.6, 0.6, '#8a5630')),
    range(2, (i) => box(i ? 5.2 : 8.9, 0, -1, 0.3, 13.6, 0.3, '#c9d4ea')), box(7, 13.4, -1, 4.2, 0.5, 0.8, '#ffb52e'),
    range(7, (i) => cone([-9, -6.5, 3, -1, -4, -8.6, 4.4][i], [3, 9, 3, 3, 6, 9, 0][i], [-7.4, -9, -10.6, -11, -10.6, -11, -8][i], 0.8 + (i % 3) * 0.25, 2.2 + (i % 3) * 0.9, ['#66f0ff', '#ff8be8', '#b48bff'][i % 3], { glow: true, r: [0, 0, (i % 3) * 0.16 - 0.16] })),
    range(2, (i) => box(-6 + i * 1.6, 0.05, 4, 0.25, 0.18, 14, '#c9d4ea')), range(7, (i) => box(-5.2, 0, -2 + i * 2, 3, 0.1, 0.5, '#8a5630')), box(-5.2, 0.5, 6, 2.4, 1.4, 3, '#ff8a2f'), box(-5.2, 1.7, 6, 2, 0.5, 2.6, '#66f0ff', { glow: true }),
  ], { movers: [{ x: 7.05, z: -1, hx: 1.75, hz: 1.9, y0: 0.35, y1: 12, period: 11, kind: 'lift', c: '#ffb52e' }] }),
  lm('Buz Zirvesi', [-2, 13.6, -5], [
    solid(0, 0, -2, 20, 2.4, 20, '#a9cdf2'), solid(-1, 2.4, -3.4, 15.6, 2.4, 15, '#bcdcfa'), solid(-1.6, 4.8, -4.2, 11.6, 2.4, 11, '#cfe6fd'), solid(-2, 7.2, -4.8, 8, 2.4, 7.6, '#e0f0ff'), solid(-2, 9.6, -5, 4.6, 2.4, 4.6, '#ffffff'),
    range(4, (i) => box([0, -1, -1.6, -2][i], [2.2, 4.6, 7, 9.4][i], [-2, -3.4, -4.2, -4.8][i], [20.3, 15.9, 11.9, 8.3][i], 0.24, [20.3, 15.3, 11.3, 7.9][i], '#ffffff')),
    solid(4, 0, 9.4, 4, 1.2, 2.8, '#ffffff'), cyl(-3.8, 12, -6.6, 0.1, 3, '#7a4a28'), box(-3, 14, -6.6, 1.6, 0.9, 0.1, '#ff5f6d'),
    range(5, (i) => cone([8, -8.6, 6.4, -9, 8.4][i], 2.4, [5.6, 5.4, -10, -9, -3][i], 1.2, 3.2, '#4f9f8c')), range(3, (i) => cone([5.8, -7.2, 3.6][i], 4.8, [-1, -9, -10][i], 0.4, 1.8, '#8fe8ff', { glow: true })),
  ]),
  lm('Mantar Ağaç Ev', [-5, 14.5, -2.4], [
    range(3, (i) => cyl([7.5, 0.5, 6.5][i], 0, [6, 3, -8][i], 0.9, [1.6, 6.2, 3.6][i], '#fff0e0', {}, 1.2)), range(3, (i) => ball([7.5, 0.5, 6.5][i], [1.5, 6.2, 3.7][i], [6, 3, -8][i], [2.8, 2.8, 2][i], ['#ff5f8a', '#b45cff', '#ff9f1c'][i], { sy: 0.28 })),
    range(9, (i) => ball([7.5, 0.5, 6.5][i % 3] + Math.cos(i * 2) * 1.5, [2.05, 6.75, 4.1][i % 3], [6, 3, -8][i % 3] + Math.sin(i * 2) * 1.5, 0.34, '#ffffff')),
    solid(-5, 0, -5, 3.4, 12.6, 3.4, '#8a5a3c'), plat(-5, 13, -5, 11, 11, '#c98a5a', 0.6), range(4, (i) => box(-5 + (i % 2 ? 4 : -4), 10.4, -5 + (i > 1 ? 4 : -4), 0.6, 2.4, 0.6, '#8a5a3c')),
    solid(-6, 13, -7, 5, 3.4, 4.6, '#ffe2f2'), cone(-6, 16.4, -7, 4.4, 3, '#ff5f8a'), box(-6, 13, -4.6, 1.3, 2.2, 0.2, '#8a5a3c'), box(-3.44, 14.2, -7, 0.1, 1, 1, '#ffe14d', { glow: true }),
    range(6, (i) => ball([-10, -9.4, 0, -0.6, -10.6, -2][i], [14.6, 17, 14, 16.6, 12, 18.6][i], [-9, -10.4, -10, -9.4, -2, -10.6][i], [2, 1.8, 2, 1.7, 1.6, 2][i], i % 2 ? '#ff9ad0' : '#e07ae8')),
  ], { pads: [pad(7.5, 2.3, 6, 2.7, 28, '#ff5f8a', true), pad(0.5, 7, 3, 2.7, 31, '#b45cff', true)] }),
  lm('Basamaklı Piramit', [0, 14.5, -2], [
    range(5, (i) => solid(0, i * 2.6, -2, 20 - i * 3.9, 2.6, 20 - i * 3.9, ['#d9ae72', '#e2bb82', '#ebc892', '#f2d4a2', '#fae1b4'][i])),
    range(5, (i) => box(0, i * 2.6 + 2.25, -2, 20.3 - i * 3.9, 0.36, 20.3 - i * 3.9, '#b9743c')),
    range(20, (i) => solid(0, 0, (11.6 - 0.56 * i + 0.2) / 2, 4, 0.65 * (i + 1), 11.6 - 0.56 * i - 0.2, i % 2 ? '#fff0cf' : '#f5dfb5')),
    range(2, (i) => box(i ? 2.8 : -2.8, 0, 10.4, 1.4, 3, 1.4, '#b9743c')), range(2, (i) => ball(i ? 2.8 : -2.8, 3.8, 10.4, 0.8, '#ffb23f', { glow: true })),
    range(4, (i) => box(i % 2 ? 1.6 : -1.6, 13, i > 1 ? -0.4 : -3.6, 0.5, 2.4, 0.5, '#b9743c')), box(0, 15.4, -2, 4.6, 0.5, 4.6, '#ff8f4a'),
  ]),
  lm('Sıcak Hava Balonu', [-5, 16.6, -3], [
    plat(-4.2, 15, -2.4, 12, 11.6, '#ffffff', 0.4), range(9, (i) => ball(-4.2 + Math.cos(i * 0.7) * 5.4, 14, -2.4 + Math.sin(i * 0.7) * 5, 2.1, i % 2 ? '#ffffff' : '#ffe6f2', { sy: 0.62 })), ball(-4.2, 13.6, -2.4, 5.4, '#ffffff', { sy: 0.36 }),
    range(2, (i) => box(-9 + i * 1, 15, -6.4, 0.3, 3, 0.3, '#ffd35c')), ...[ring(-6.6, 17.4, -7, 2.6, 0.34, '#ff9dde', { glow: true }), ring(-6.6, 17.4, -7, 2.2, 0.3, '#ffe14d', { glow: true }), ring(-6.6, 17.4, -7, 1.8, 0.3, '#7df9ff', { glow: true })],
    solid(4.2, 0, 7.4, 2.4, 0.6, 2.4, '#c98a4e'), range(3, (i) => box(1.4 + i * 0.1, 0, 5.4 - i * 5, 0.5, 1.4, 0.5, '#c98a4e')),
  ], { movers: [{ x: 4.05, z: 3, hx: 1.8, hz: 1.8, y0: 0.35, y1: 15, period: 13, kind: 'balloon', c: '#ff7ac0' }] }),
  lm('Neon Çatılar', [6.4, 16.4, 1], [
    solid(-5, 0, -7, 8, 10, 8, '#23264a'), windows(-5, -7, 8, 8, 10, '#36ffe0'), solid(6.4, 0, -8, 6, 12.4, 6, '#2c2350'), windows(6.4, -8, 6, 6, 12.4, '#ff5fd2'), solid(6.4, 0, 1, 6, 14.8, 6, '#1d2a4d'), windows(6.4, 1, 6, 6, 14.8, '#ffe14d'),
    range(3, (i) => box([-5, 6.4, 6.4][i], [10, 12.4, 14.8][i] - 0.5, [-7, -8, 1][i], [8.4, 6.4, 6.4][i], 0.5, [8.4, 6.4, 6.4][i], '#5ff5ff', { glow: true })),
    solid(-5, 0, 3.4, 5, 6, 4, '#2c2350'), box(-5, 6, 5, 7, 4, 0.4, '#0f1026'), box(-5, 6.4, 5.24, 6.4, 3.2, 0.05, '#ff3df0', { glow: true }), box(-5, 7.6, 5.3, 4.6, 0.7, 0.05, '#ffffff', { glow: true }), cyl(-7, 10, -9, 0.15, 5, '#c9d4ea'), ball(-7, 15.2, -9, 0.4, '#ff3f5f', { glow: true }),
  ], { movers: [{ x: 1.2, z: -7, hx: 2.05, hz: 1.9, y0: 0.35, y1: 10, period: 10, kind: 'lift', c: '#36ffe0' }] }),
  lm('Tesla Bobini', [1.4, 12.6, -3], [
    range(4, (i) => cyl([6.5, 8.4, 4.6, -2.4][i], 0, [5.4, -0.8, -8.2, -10.8][i], 1.9, 2.3 * (i + 1), '#8fb8c4', { solid: true })), range(4, (i) => cyl([6.5, 8.4, 4.6, -2.4][i], 2.3 * (i + 1) - 0.7, [5.4, -0.8, -8.2, -10.8][i], 1.95, 0.45, ['#48f5ff', '#ff4f9a', '#a8ff5f', '#ffe14d'][i], { glow: true })),
    cyl(-2, 0, -3, 2.6, 1.5, '#325560'), cyl(-2, 1.5, -3, 1.1, 15, '#c9d4e4'), range(11, (i) => ring(-2, 2.4 + i * 1.25, -3, 1.45, 0.26, i % 2 ? '#ff8a4a' : '#ffb060', { r: [Math.PI / 2, 0, 0] })),
    plat(-2, 11, -3, 9.6, 9.6, '#4a7b89'), range(4, (i) => box(-2 + (i % 2 ? 4.4 : -4.4), 0, -3 + (i > 1 ? 4.4 : -4.4), 0.5, 10.6, 0.5, '#325560')),
    ring(-2, 17, -3, 2.2, 0.8, '#dfe9ee', { r: [Math.PI / 2, 0, 0] }), ball(-2, 18.4, -3, 1, '#48f5ff', { glow: true }),
  ], { spins: [{ p: [-2, 17, -3], axis: 'y', speed: 2.6, parts: range(5, (i): Part => ({ s: 'cone', p: [Math.cos(i * 1.257) * 3, (i % 2) * 0.8 - 0.4, Math.sin(i * 1.257) * 3], d: [0.16, 2.6, 0.16], c: '#c9fbff', r: [0, -i * 1.257, -1.4], glow: true })) }] }),
  lm('Enerji Çekirdeği', [-3.7, 15.9, 3.4], [
    range(6, (i) => solid(Math.cos((i - 1) * -1.047) * 7.4, 0, -3 + Math.sin((i - 1) * -1.047) * 7.4, 3.4, 2.4 * (i + 1), 3.4, i % 2 ? '#4b2f63' : '#5b3a78')),
    range(6, (i) => box(Math.cos((i - 1) * -1.047) * 7.4, 2.4 * (i + 1) - 0.4, -3 + Math.sin((i - 1) * -1.047) * 7.4, 3.6, 0.25, 3.6, i % 2 ? '#ff3df0' : '#7df9ff', { glow: true })),
    cyl(0, 0, -3, 3.4, 1.2, '#341d45', {}, 4), cyl(0, 1.2, -3, 0.7, 3.4, '#ffb52e', { glow: true }), ball(0, 9, -3, 3.4, '#ff6fe8', { glow: true }), ball(0, 9.4, -3, 2.9, '#ffd0fa', { glow: true }),
  ], { spins: [{ p: [0, 9, -3], axis: 'y', speed: 0.9, parts: [ring(0, 0, 0, 4.4, 0.22, '#7df9ff', { r: [1.1, 0, 0], glow: true })] }, { p: [0, 9, -3], axis: 'x', speed: 0.7, parts: [ring(0, 0, 0, 4.9, 0.18, '#ffe14d', { r: [0, 0.6, 0], glow: true })] }] }),
  lm('Uçan Kayalar ve Roket', [-5, 15.6, -6], [
    ...range(3, (i) => [plat([7.4, 8, 6][i], [2, 4.3, 6.6][i], [7, 0.6, -6][i], 4.4, 4.4, '#7a74c8', 0.7), cone([7.4, 8, 6][i], [-0.4, 1.5, 3.2][i], [7, 0.6, -6][i], 1.9, 2.7, '#55509c', { r: [Math.PI, 0, 0] })]),
    plat(-5, 14, -6, 8.4, 8.4, '#7a74c8', 0.9), cone(-5, 7.6, -6, 4, 5.6, '#55509c', { r: [Math.PI, 0, 0] }), range(5, (i) => cone([-8, -2, -8.2, -2.4, -5][i], 14, [-9, -9.2, -3.4, -3, -9.6][i], 0.5, 1.6, i % 2 ? '#ffe14d' : '#b48bff', { glow: true })),
    solid(-6, 0, 5, 3, 1, 3, '#3a3768'), cyl(-6, 1.6, 5, 1.5, 6, '#f2f4fb'), cone(-6, 7.6, 5, 1.55, 2.6, '#ff4b5f'), ring(-6, 5, 6.4, 0.6, 0.18, '#ffb52e'), ball(-6, 5, 6.3, 0.55, '#7df9ff', { glow: true }), range(3, (i) => box(-6 + Math.cos(i * 2.1) * 1.7, 1, 5 + Math.sin(i * 2.1) * 1.7, 1, 2.4, 1, '#ff4b5f')), cone(-6, 0.9, 5, 0.9, 1.2, '#ffb52e', { r: [Math.PI, 0, 0], glow: true }),
  ], { movers: [{ x: 1.35, z: -6, hx: 2, hz: 2, y0: 6.6, y1: 14, period: 10, kind: 'lift', c: '#ffd84f' }] }),
  lm('Ulu Tapınak', [0, 16.4, -6], [
    range(8, (i) => solid(0, 0.65 * i, -4.6, 20, 0.65, 14.4, i % 2 ? '#6b4589' : '#7a5199')), range(7, (i) => solid(0, 0, 2.6 + (7 - i) * 0.4, 8, 0.65 * (i + 1), (7 - i) * 0.8, i % 2 ? '#ffce8a' : '#ffe0b0')),
    range(8, (i) => cyl([-8, -3.6, 3.6, 8][i % 4], 5.2, i < 4 ? 1 : -10.4, 0.8, 7.8, '#fff0dc')), range(8, (i) => box([-8, -3.6, 3.6, 8][i % 4], 12.2, i < 4 ? 1 : -10.4, 2.2, 0.8, 2.2, '#ffb23f')),
    plat(0, 14, -4.7, 20, 14, '#8f5fb5', 1), box(0, 13.4, 2.4, 20.4, 0.5, 0.4, '#ffb23f'), range(2, (i) => box(i ? 9 : -9, 14, 1, 1.6, 2.6, 1.6, '#ffb23f')), box(0, 5.2, -8, 4, 1, 3, '#ffb23f'), box(0, 6.2, -8, 3, 0.3, 2.2, '#ff8be8', { glow: true }),
    range(2, (i) => ball(i ? 9 : -9, 17.4, 1, 0.9, '#ffe14d', { glow: true })),
  ], { pads: [pad(6.6, 5.2, -5, 1.4, 28.5, '#ffb23f')], altar: [0, 5.2, -8], spins: [{ p: [0, 10, -8], axis: 'y', speed: 1.2, bob: 0.4, parts: [ring(0, 0, 0, 1.5, 0.24, '#ff8be8', { glow: true }), ball(0, 0, 0, 0.7, '#fff0a0', { glow: true })] }] }),
]
export const LM_AT = (z: number): [number, number] => [-25, -WORLDS.find((w) => w.zones.includes(z))!.zones.indexOf(z) * 92 - 20]

// ---- sağ taraftaki küçük parkur: çift bölgelerde zıplama minderi, tek bölgelerde sandık merdiveni
export const SIDE_X = 32.5
export const SIDE_PARTS: Part[][] = ZONES.map((z) => (z.id % 2 ? range(3, (i) => solid(0, 0, 5 - i * 5, 3.4, 2.3 * (i + 1), 3.4, ['#c98a4e', '#b9743c', '#a9673a'][i])).concat(range(3, (i) => box(0, 2.3 * (i + 1) - 0.4, 5 - i * 5, 3.6, 0.42, 3.6, z.theme.edge))) : []))
const HIDE: [number, number][] = [[-35, 41], [35, 42], [35, -14], [-35, 40], [35, 41], [-35, 12], [35, -26], [-35, 38], [35, 40], [-35, 10], [35, -20], [-35, 40]]
export interface Star { id: string; x: number; y: number; z: number }
export const STARS: Star[] = ZONES.flatMap((z) => {
  const [lx, lz] = LM_AT(z.id)
  const cz = lz + 20
  const s = LANDMARKS[z.id].star
  const [hx, hz] = HIDE[z.id]
  return [
    { id: z.id + '-0', x: lx + s[0], y: s[1], z: lz + s[2] },
    { id: z.id + '-1', x: hx, y: 1.3, z: cz + hz },
    { id: z.id + '-2', x: SIDE_X, y: z.id % 2 ? 8.4 : 9.4, z: cz + (z.id % 2 ? -5 : 5) },
  ]
})
