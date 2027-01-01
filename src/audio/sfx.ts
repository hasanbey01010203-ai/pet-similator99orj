import { useGame } from '../store/game'

/** Tüm sesler Web Audio ile üretilir; hiçbir dosya yüklenmez. */
let ctx: AudioContext | null = null
let master: GainNode
let musicBus: GainNode
let noiseBuf: AudioBuffer
export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume()
    return
  }
  try {
    ctx = new AudioContext()
  } catch {
    return
  }
  const comp = ctx.createDynamicsCompressor()
  comp.connect(ctx.destination)
  master = ctx.createGain()
  master.gain.value = 0.5
  master.connect(comp)
  musicBus = ctx.createGain()
  musicBus.gain.value = 0.13
  musicBus.connect(comp)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  setInterval(musicTick, 120)
}
const on = () => ctx !== null && useGame.getState().settings.sfx

function tone(f: number, t: number, dur: number, vol: number, type: OscillatorType = 'sine', f2 = f, bus: GainNode = master) {
  const c = ctx!
  const o = c.createOscillator()
  const g = c.createGain()
  const s = c.currentTime + t
  o.type = type
  o.frequency.setValueAtTime(f, s)
  if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), s + dur)
  g.gain.setValueAtTime(0.0001, s)
  g.gain.exponentialRampToValueAtTime(vol, s + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, s + dur)
  o.connect(g).connect(bus)
  o.start(s)
  o.stop(s + dur + 0.02)
}
function noise(t: number, dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = 'bandpass', freq2 = freq) {
  const c = ctx!
  const n = c.createBufferSource()
  const f = c.createBiquadFilter()
  const g = c.createGain()
  const s = c.currentTime + t
  n.buffer = noiseBuf
  n.loop = true
  f.type = type
  f.Q.value = q
  f.frequency.setValueAtTime(freq, s)
  f.frequency.exponentialRampToValueAtTime(freq2, s + dur)
  g.gain.setValueAtTime(vol, s)
  g.gain.exponentialRampToValueAtTime(0.0001, s + dur)
  n.connect(f).connect(g).connect(master)
  n.start(s, Math.random() * 0.5)
  n.stop(s + dur + 0.02)
}
const last: Record<string, number> = {}
function gate(k: string, ms: number) {
  const n = performance.now()
  if (n - (last[k] ?? 0) < ms) return false
  last[k] = n
  return true
}

let combo = 0
let comboT = 0
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16]
const semi = (base: number, n: number) => base * Math.pow(2, n / 12)

export const sfx = {
  coin() {
    if (!on() || !gate('coin', 45)) return
    const n = performance.now()
    combo = n - comboT < 500 ? Math.min(combo + 1, PENTA.length - 1) : 0
    comboT = n
    const f = semi(880, PENTA[combo])
    tone(f, 0, 0.09, 0.12, 'triangle')
    tone(f * 1.5, 0.05, 0.16, 0.12, 'sine')
  },
  gem() {
    if (!on() || !gate('gem', 60)) return
    tone(1568, 0, 0.12, 0.1, 'sine')
    tone(2349, 0.06, 0.22, 0.1, 'sine')
  },
  hit() {
    if (!on() || !gate('hit', 55)) return
    tone(190 + Math.random() * 60, 0, 0.08, 0.14, 'triangle', 90)
    noise(0, 0.05, 0.08, 1800, 0.8)
  },
  pop(big = false) {
    if (!on() || !gate('pop', 40)) return
    tone(big ? 240 : 420, 0, big ? 0.35 : 0.14, big ? 0.4 : 0.25, 'sine', big ? 45 : 110)
    noise(0, big ? 0.4 : 0.16, big ? 0.35 : 0.2, 1400, 0.6, 'bandpass', 300)
  },
  click() {
    if (!on()) return
    tone(660, 0, 0.05, 0.1, 'triangle', 880)
  },
  jump() {
    if (!on()) return
    tone(300, 0, 0.16, 0.12, 'sine', 620)
  },
  board(up: boolean) {
    if (!on()) return
    tone(up ? 200 : 600, 0, 0.3, 0.14, 'sawtooth', up ? 800 : 160)
    noise(0, 0.3, 0.1, up ? 500 : 2500, 1.5, 'bandpass', up ? 3000 : 400)
  },
  error() {
    if (!on() || !gate('err', 150)) return
    tone(220, 0, 0.14, 0.14, 'square', 180)
    tone(165, 0.13, 0.2, 0.14, 'square', 130)
  },
  buy() {
    if (!on()) return
    ;[0, 4, 7, 12].forEach((n, i) => tone(semi(523, n), i * 0.06, 0.18, 0.13, 'triangle'))
  },
  warp() {
    if (!on()) return
    tone(180, 0, 0.6, 0.16, 'sine', 1400)
    noise(0, 0.6, 0.1, 400, 2, 'bandpass', 5000)
  },
  unlock() {
    if (!on()) return
    ;[0, 4, 7, 12, 16, 19].forEach((n, i) => tone(semi(392, n), i * 0.08, 0.35, 0.15, 'triangle'))
    noise(0.1, 0.9, 0.12, 700, 1, 'bandpass', 6000)
  },
  shake(i: number) {
    if (!on() || !gate('shake', 50)) return
    tone(240 + i * 40, 0, 0.06, 0.1, 'triangle', 200)
    noise(0, 0.05, 0.12, 2600, 2)
  },
  crack() {
    if (!on()) return
    for (let i = 0; i < 6; i++) noise(i * 0.022, 0.05, 0.3, 1500 + Math.random() * 3500, 3)
    tone(500, 0.06, 0.4, 0.2, 'sine', 1500)
  },
  reveal(rank: number) {
    if (!on()) return
    const ch = [0, 4, 7, 11, 14, 17]
    for (let i = 0; i <= Math.min(5, rank + 1); i++) tone(semi(523, ch[i]), 0.05 + i * 0.07, 0.5, 0.12, 'triangle')
  },
  win() {
    if (!on() || !gate('win', 200)) return
    ;[0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone(semi(587, n), i * 0.075, 0.28, 0.12, 'triangle'))
  },
  boing(k = 1) {
    if (!on()) return
    tone(160 * k, 0, 0.32, 0.22, 'sine', 620 * k)
    tone(320 * k, 0.03, 0.2, 0.07, 'triangle', 900 * k)
  },
  fanfare(level: number) {
    if (!on()) return
    const base = level === 3 ? 196 : level === 2 ? 233 : 262
    const seq: [number, number, number][] = [[0, 0, 0.18], [0, 0.18, 0.18], [0, 0.36, 0.18], [7, 0.54, 0.5], [5, 1.04, 0.18], [7, 1.22, 0.18], [12, 1.4, 1.5]]
    for (const [n, t, d] of seq)
      for (const h of [0, 4, 7, 12]) tone(semi(base, n + h), t, d + 0.15, 0.07, 'sawtooth')
    for (let i = 0; i < 16; i++) tone(semi(1046, PENTA[i % 8] + (i > 7 ? 12 : 0)), 1.5 + i * 0.07, 0.3, 0.06, 'sine')
    for (let i = 0; i <= level; i++) tone(90, 1.4 + i * 0.3, 1, 0.4, 'sine', 30)
    noise(1.4, 1.8, 0.2, 6000, 0.4, 'highpass')
  },
}

// ---- Müzik kutusu: her dünya için kendi gamında, anlık üretilen sakin ezgi
let step = 0
let note = 4
let nextAt = 0
const SCALES = [[0, 2, 4, 7, 9], [0, 2, 5, 7, 10], [0, 3, 5, 7, 10], [0, 2, 3, 7, 8]]
const ROOTS = [261.6, 293.7, 220, 196]
function musicTick() {
  const g = useGame.getState()
  if (!ctx || !g.settings.music || document.hidden) return
  if (ctx.currentTime < nextAt) return
  nextAt = ctx.currentTime + 0.27
  const sc = SCALES[g.world]
  const root = ROOTS[g.world]
  if (step % 16 === 0) for (const i of [0, 2, 3]) tone(semi(root / 2, sc[(i + (step / 16) * 3) % 5]), 0, 4, 0.22, 'sine', undefined, musicBus)
  if (step % 2 === 0 || Math.random() < 0.3) {
    note = Math.max(0, Math.min(14, note + Math.round((Math.random() - 0.5) * 5)))
    const f = semi(root * 2, sc[note % 5] + 12 * Math.floor(note / 5) - 12)
    if (Math.random() < 0.8) {
      tone(f, 0, 0.9, 0.35, 'sine', undefined, musicBus)
      tone(f * 3, 0, 0.25, 0.06, 'sine', undefined, musicBus)
    }
  }
  step = (step + 1) % 64
}
