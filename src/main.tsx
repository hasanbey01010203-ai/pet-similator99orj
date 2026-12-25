import '@fontsource/baloo-2/600.css'
import '@fontsource/baloo-2/700.css'
import '@fontsource/baloo-2/800.css'
import { createRoot } from 'react-dom/client'
import './index.css'

async function start() {
  // tabelalar tuvale çizildiği için yazı tipi önce hazır olmalı
  const fonts = Promise.all([document.fonts.load('800 40px "Baloo 2"', 'Aa'), document.fonts.load('800 40px "Baloo 2"', 'ğşİı')])
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).catch(() => undefined)
  const { default: App } = await import('./App')
  createRoot(document.getElementById('root')!).render(<App />)
  if (import.meta.env.DEV) {
    const [a, b, c, d, e, f, T] = await Promise.all([import('./game/runtime'), import('./store/game'), import('./store/ui'), import('./game/actions'), import('./game/systems'), import('./game/combat'), import('three')])
    Object.assign(window, { dbg: { rt: a.rt, game: b.useGame, ui: c.useUI, act: d, sys: e, combat: f, sim: (sec: number) => { const cam = new T.PerspectiveCamera(); for (let i = 0; i < sec * 60; i++) e.tick(cam, 1 / 60) } } })
  }
}
void start()
