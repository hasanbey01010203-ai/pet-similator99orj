import { useEffect } from 'react'
import { initAudio } from './audio/sfx'
import { equipBest, enterWorld, interact, runBank, stopAuto, toggleBoard, toggleFarm, toggleFly, toggleRide } from './game/actions'
import { syncPets } from './game/combat'
import { zoneSpawn } from './game/layout'
import { rt } from './game/runtime'
import { useGame } from './store/game'
import { setPanel, useUI } from './store/ui'
import { Scene } from './three/Scene'
import { Help, Hud } from './ui/Hud'
import { Panels } from './ui/Panels'
import { ZONES } from './data/worlds'

// ilk kare çizilmeden önce kayıtlı bölgeye yerleş
if (rt.world < 0) {
  const g = useGame.getState()
  const z = Math.min(g.lastZone, g.maxZone)
  syncPets()
  enterWorld(ZONES[z].world, zoneSpawn(z))
  useUI.setState({ zone: z, help: !g.seenHelp })
}

const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'])
function useKeys() {
  useEffect(() => {
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        stopAuto()
        setPanel(null)
        return
      }
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return
      if (MOVE.has(e.code)) {
        e.preventDefault()
        // boşluk, en son tıklanan düğmeyi yeniden tetiklemesin
        ;(document.activeElement as HTMLElement | null)?.blur?.()
      }
      initAudio()
      if (useUI.getState().help) return
      if (MOVE.has(e.code)) rt.keys.add(e.code)
      if (e.code === 'Space') rt.jump = true
      if (e.repeat || useUI.getState().panel) return
      if (e.code === 'KeyM') setPanel('menu')
      else if (e.code === 'KeyQ') toggleBoard()
      else if (e.code === 'KeyF') toggleFarm()
      else if (e.code === 'KeyB') equipBest()
      else if (e.code === 'KeyR') toggleRide()
      else if (e.code === 'KeyE') interact()
      else if (useGame.getState().admin.on) {
        if (e.code === 'KeyP') setPanel('admin')
        else if (e.code === 'KeyV') toggleFly()
      }
    }
    const up = (e: KeyboardEvent) => rt.keys.delete(e.code)
    const blur = () => rt.keys.clear()
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', blur)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', blur)
    }
  }, [])
}

export default function App() {
  useKeys()
  useEffect(() => {
    const off = useGame.subscribe((s, p) => {
      if (s.pets !== p.pets || s.equipped !== p.equipped) syncPets()
    })
    runBank()
    const t = setInterval(() => {
      useGame.getState().tickBoosts(1)
      runBank()
    }, 1000)
    return () => {
      off()
      clearInterval(t)
    }
  }, [])
  return (
    <main className="fixed inset-0 overflow-hidden">
      <Scene />
      <Hud />
      <Panels />
      <Help />
    </main>
  )
}
