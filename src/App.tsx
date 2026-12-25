import { useEffect } from 'react'
import { initAudio } from './audio/sfx'
import { equipBest, enterWorld, interact, runBank, stopAuto, toggleBoard, toggleFarm, toggleFly, toggleRide } from './game/actions'
import { syncPets } from './game/combat'
import { zoneSpawn } from './game/layout'
import { rt } from './game/runtime'
import { freezeSave, useGame } from './store/game'
import { leaveTower, popRage } from './game/events'
import { everySecond } from './game/progress'
import { endRace } from './game/race'
import { backPanel, setPanel, useUI } from './store/ui'
import { Scene } from './three/Scene'
import { StarterPick } from './ui/Fun'
import { Help, Hud, OtherTab } from './ui/Hud'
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
        const ui = useUI.getState()
        stopAuto()
        if (ui.hatch) rt.skip = true
        else if (ui.panel) backPanel()
        else if (rt.race) endRace('Yarıştan çıktın')
        else if (rt.tower) leaveTower()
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
      if (e.repeat) return
      const ui = useUI.getState()
      if (ui.hatch) {
        if (e.code === 'KeyE' || e.code === 'Space') rt.skip = true
        return
      }
      if (e.code === 'KeyM') return setPanel(ui.panel ? null : 'menu')
      if (ui.panel) return
      if (e.code === 'KeyG') popRage()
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
    everySecond()
    // en son açılan sekme oyunu devralır; öncekiler son kaydını yazıp durur
    const tabs = 'BroadcastChannel' in window ? new BroadcastChannel('yumakya') : null
    if (tabs) {
      tabs.onmessage = () => {
        freezeSave()
        useUI.setState({ otherTab: true })
      }
      tabs.postMessage('acildi')
    }
    const t = setInterval(() => {
      useGame.getState().tickBoosts(1)
      everySecond()
      runBank()
    }, 1000)
    return () => {
      off()
      clearInterval(t)
      tabs?.close()
    }
  }, [])
  return (
    <main className="fixed inset-0 overflow-hidden">
      <Scene />
      <Hud />
      <Panels />
      <StarterPick />
      <Help />
      <OtherTab />
    </main>
  )
}
