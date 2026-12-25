import * as THREE from 'three'
import { rng } from '../game/layout'
import type { FaceKind } from '../data/types'

const INK = '#3b2a4a'
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
const cache = new Map<string, THREE.CanvasTexture>()
export function memoTex(key: string, make: () => THREE.CanvasTexture) {
  let t = cache.get(key)
  if (!t) cache.set(key, (t = make()))
  return t
}

/** Keçe dokusu: hafif lifli gri-beyaz */
export const feltTex = () =>
  memoTex('felt', () =>
    canvasTex(128, 128, (c) => {
      const r = rng(3)
      c.fillStyle = '#f4f4f4'
      c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 1500; i++) {
        const v = 205 + r() * 50
        c.strokeStyle = `rgba(${v},${v},${v},.7)`
        c.lineWidth = 1
        c.beginPath()
        const x = r() * 128
        const y = r() * 128
        c.moveTo(x, y)
        c.lineTo(x + (r() - 0.5) * 9, y + (r() - 0.5) * 9)
        c.stroke()
      }
    }, true),
  )

/** Zemin: 4x4 dikişli kırkyama; her yama kendi desenini taşır */
export function quiltTex(pal: readonly string[], seed: number) {
  return memoTex('quilt' + pal.join() + seed, () =>
    canvasTex(1024, 1024, (c) => {
      const r = rng(seed + 5)
      const S = 256
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * S
          const y = j * S
          c.save()
          c.beginPath()
          c.rect(x, y, S, S)
          c.clip()
          c.fillStyle = pal[Math.floor(r() * 4)]
          c.fillRect(x, y, S, S)
          c.fillStyle = c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(40,20,60,.075)'
          const k = Math.floor(r() * 5)
          if (k === 0) {
            for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) {
              c.beginPath()
              c.arc(x + 22 + a * 43 + (b % 2) * 20, y + 22 + b * 43, 9, 0, 7)
              c.fill()
            }
          } else if (k === 1) {
            c.lineWidth = 15
            for (let a = -8; a < 9; a++) {
              c.beginPath()
              c.moveTo(x + a * 40, y)
              c.lineTo(x + a * 40 + S, y + S)
              c.stroke()
            }
          } else if (k === 2) {
            for (let a = 0; a < 4; a++) {
              c.fillRect(x + a * 64, y, 32, S)
              c.fillRect(x, y + a * 64, S, 32)
            }
          } else if (k === 3) {
            c.lineWidth = 7
            for (let a = 0; a < 7; a++) {
              c.beginPath()
              for (let b = 0; b <= 8; b++) c.lineTo(x + b * 32, y + a * 40 + (b % 2 ? 16 : 0))
              c.stroke()
            }
          }
          c.restore()
          // dikiş: yamanın iç kenarında kesikli iplik ve kabarık gölge
          c.strokeStyle = 'rgba(40,20,60,.16)'
          c.lineWidth = 6
          c.strokeRect(x, y, S, S)
          c.setLineDash([17, 12])
          c.lineCap = 'round'
          c.lineWidth = 5
          c.strokeStyle = 'rgba(255,255,255,.62)'
          c.strokeRect(x + 15, y + 15, S - 30, S - 30)
          c.setLineDash([])
        }
      const grain = c.getImageData(0, 0, 1024, 1024)
      for (let i = 0; i < grain.data.length; i += 4) {
        const n = (r() - 0.5) * 11
        grain.data[i] += n
        grain.data[i + 1] += n
        grain.data[i + 2] += n
      }
      c.putImageData(grain, 0, 0)
    }, true),
  )
}

export function signTex(title: string, sub: string, bg: string, fg = '#ffffff') {
  return memoTex(['sign', title, sub, bg, fg].join('|'), () =>
    canvasTex(1024, 320, (c) => {
      c.fillStyle = INK
      c.beginPath()
      c.roundRect(4, 4, 1016, 312, 60)
      c.fill()
      c.fillStyle = bg
      c.beginPath()
      c.roundRect(24, 24, 976, 272, 44)
      c.fill()
      c.setLineDash([26, 18])
      c.lineCap = 'round'
      c.lineWidth = 7
      c.strokeStyle = 'rgba(255,255,255,.75)'
      c.beginPath()
      c.roundRect(44, 44, 936, 232, 30)
      c.stroke()
      c.setLineDash([])
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.lineJoin = 'round'
      const t = (s: string, y: number, size: number, col: string) => {
        c.font = `800 ${size}px "Baloo 2", sans-serif`
        while (c.measureText(s).width > 880 && size > 20) c.font = `800 ${--size}px "Baloo 2", sans-serif`
        c.strokeStyle = INK
        c.lineWidth = size * 0.2
        c.strokeText(s, 512, y)
        c.fillStyle = col
        c.fillText(s, 512, y)
      }
      if (sub) {
        t(title, 122, 98, fg)
        t(sub, 220, 74, '#fff3a8')
      } else t(title, 170, 124, fg)
    }),
  )
}

/** Düğme gözlü, işleme ağızlı yüzler */
export function faceTex(kind: FaceKind, ink: string, blush: string, noMouth: boolean) {
  return memoTex(['face', kind, ink, blush, noMouth].join(), () =>
    canvasTex(256, 256, (c) => {
      const L = 74
      const R = 182
      const Y = 118
      c.lineCap = c.lineJoin = 'round'
      const button = (x: number, y: number, r: number, col = '#2a1d38') => {
        c.fillStyle = 'rgba(0,0,0,.22)'
        c.beginPath()
        c.arc(x, y + 4, r + 2, 0, 7)
        c.fill()
        c.fillStyle = col
        c.beginPath()
        c.arc(x, y, r, 0, 7)
        c.fill()
        c.strokeStyle = 'rgba(255,255,255,.28)'
        c.lineWidth = 4
        c.beginPath()
        c.arc(x, y, r - 6, 0, 7)
        c.stroke()
        c.strokeStyle = 'rgba(255,255,255,.85)'
        c.lineWidth = 5
        const k = r * 0.24
        c.beginPath()
        c.moveTo(x - k, y - k)
        c.lineTo(x + k, y + k)
        c.moveTo(x + k, y - k)
        c.lineTo(x - k, y + k)
        c.stroke()
        c.fillStyle = '#fff'
        c.beginPath()
        c.arc(x - r * 0.42, y - r * 0.48, r * 0.24, 0, 7)
        c.fill()
      }
      c.fillStyle = blush
      c.globalAlpha = 0.6
      for (const x of [L - 26, R + 26]) {
        c.beginPath()
        c.ellipse(x, Y + 46, 20, 12, 0, 0, 7)
        c.fill()
      }
      c.globalAlpha = 1
      if (kind === 'mask') {
        c.fillStyle = '#2f3646'
        for (const x of [L, R]) {
          c.beginPath()
          c.ellipse(x, Y, 46, 38, x === L ? -0.3 : 0.3, 0, 7)
          c.fill()
        }
        button(L, Y, 26, '#f5f7ff')
        button(R, Y, 26, '#f5f7ff')
        c.fillStyle = '#1b1326'
        for (const x of [L, R]) {
          c.beginPath()
          c.arc(x, Y, 14, 0, 7)
          c.fill()
        }
      } else if (kind === 'sleepy') {
        c.strokeStyle = ink
        c.lineWidth = 11
        for (const x of [L, R]) {
          c.beginPath()
          c.arc(x, Y - 6, 25, 0.25, Math.PI - 0.25)
          c.stroke()
        }
      } else if (kind === 'cross') {
        c.strokeStyle = ink
        c.lineWidth = 13
        for (const x of [L, R]) {
          c.beginPath()
          c.moveTo(x - 20, Y - 20)
          c.lineTo(x + 20, Y + 20)
          c.moveTo(x + 20, Y - 20)
          c.lineTo(x - 20, Y + 20)
          c.stroke()
        }
      } else if (kind === 'cyclops') {
        c.fillStyle = '#fff'
        c.beginPath()
        c.arc(128, Y, 54, 0, 7)
        c.fill()
        button(128, Y, 38, ink)
      } else if (kind === 'owl') {
        for (const x of [L, R]) {
          c.fillStyle = blush
          c.beginPath()
          c.arc(x, Y, 48, 0, 7)
          c.fill()
          c.strokeStyle = 'rgba(255,255,255,.8)'
          c.setLineDash([10, 9])
          c.lineWidth = 5
          c.stroke()
          c.setLineDash([])
          button(x, Y, 28)
        }
      } else if (kind === 'glow' || kind === 'star') {
        for (const x of [L, R]) {
          c.fillStyle = kind === 'star' ? '#ffe14d' : blush
          c.shadowColor = c.fillStyle
          c.shadowBlur = 22
          c.beginPath()
          if (kind === 'star')
            for (let i = 0; i < 10; i++) {
              const a = (i / 10) * Math.PI * 2 - Math.PI / 2
              const q = i % 2 ? 15 : 34
              c.lineTo(x + Math.cos(a) * q, Y + Math.sin(a) * q)
            }
          else c.ellipse(x, Y, 24, 30, 0, 0, 7)
          c.closePath()
          c.fill()
          c.shadowBlur = 0
          if (kind === 'glow') {
            c.fillStyle = '#fff'
            c.beginPath()
            c.ellipse(x, Y - 6, 9, 13, 0, 0, 7)
            c.fill()
          }
        }
      } else {
        button(L, Y, 31)
        button(R, Y, 31)
        if (kind === 'fierce') {
          c.strokeStyle = ink
          c.lineWidth = 13
          c.beginPath()
          c.moveTo(L - 34, Y - 52)
          c.lineTo(L + 28, Y - 32)
          c.moveTo(R + 34, Y - 52)
          c.lineTo(R - 28, Y - 32)
          c.stroke()
        }
      }
      if (!noMouth) {
        c.strokeStyle = ink
        c.lineWidth = 8
        c.beginPath()
        c.arc(113, 164, 15, 0.1, Math.PI - 0.1)
        c.moveTo(158, 164 + 1)
        c.arc(143, 164, 15, 0.1, Math.PI - 0.1)
        c.stroke()
      }
    }),
  )
}

export const glowTex = () =>
  memoTex('glow', () =>
    canvasTex(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      g.addColorStop(0, 'rgba(255,255,255,1)')
      g.addColorStop(0.35, 'rgba(255,255,255,.45)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    }),
  )
export const raysTex = () =>
  memoTex('rays', () =>
    canvasTex(512, 512, (c) => {
      c.translate(256, 256)
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6)
        const g = c.createLinearGradient(0, 0, 0, -250)
        g.addColorStop(0, 'rgba(255,255,255,.9)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = g
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(-38, -250)
        c.lineTo(38, -250)
        c.fill()
      }
    }),
  )
export const swirlTex = () =>
  memoTex('swirl', () =>
    canvasTex(512, 512, (c) => {
      c.translate(256, 256)
      c.lineCap = 'round'
      for (let a = 0; a < 5; a++) {
        c.rotate((Math.PI * 2) / 5)
        for (let i = 0; i < 60; i++) {
          const t = i / 60
          c.fillStyle = `rgba(255,255,255,${0.75 * (1 - t)})`
          c.beginPath()
          c.arc(Math.cos(t * 3.6) * t * 240, Math.sin(t * 3.6) * t * 240, 24 - t * 16, 0, 7)
          c.fill()
        }
      }
    }),
  )
export const veilTex = () =>
  memoTex('veil', () =>
    canvasTex(256, 256, (c) => {
      c.fillStyle = 'rgba(255,255,255,.55)'
      c.fillRect(0, 0, 256, 256)
      c.fillStyle = 'rgba(255,255,255,.9)'
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        c.save()
        c.translate(32 + i * 64, 32 + j * 64)
        c.rotate(Math.PI / 4)
        c.fillRect(-13, -13, 26, 26)
        c.restore()
      }
    }, true),
  )
export const ribbonTex = () =>
  memoTex('ribbon', () =>
    canvasTex(512, 256, (c) => {
      const cols = ['#5fd0ff', '#ffffff', '#38a8f0', '#a8ecff', '#ff9dc9', '#7fdcff', '#ffffff', '#4fb4ff']
      cols.forEach((k, i) => {
        c.fillStyle = k
        c.fillRect(i * 64, 0, 64, 256)
        c.fillStyle = 'rgba(30,40,110,.18)'
        c.fillRect(i * 64 + 52, 0, 12, 256)
        c.strokeStyle = 'rgba(255,255,255,.8)'
        c.setLineDash([20, 12])
        c.lineWidth = 4
        c.beginPath()
        c.moveTo(i * 64 + 9, 0)
        c.lineTo(i * 64 + 9, 256)
        c.stroke()
      })
    }, true),
  )
