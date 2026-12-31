import { isTyping } from '../ship/input'
import { useShipStore } from '../ship/shipStore'

const SAVED_AS = 'cabin-lights'

function savedChoice(): boolean {
  try {
    return localStorage.getItem(SAVED_AS) === 'on'
  } catch {
    return false // some browsers block storage
  }
}

function save(lights: boolean): void {
  try {
    localStorage.setItem(SAVED_AS, lights ? 'on' : 'off')
  } catch {
    // The lights still work; they are just not remembered.
  }
}

/** Canopy.module.css lights the lamps, and index.css warms the colours of the panels. */
function applyTheme(lights: boolean): void {
  document.documentElement.dataset.theme = lights ? 'light' : 'dark'
}

/**
 * Restores the lights from the last visit, and keeps the page's theme the same as the ship's
 * lights from then on. The L key switches them. Returns a function that stops all of this.
 */
export function startCabinLights(): () => void {
  useShipStore.setState({ cabinLights: savedChoice() })
  applyTheme(useShipStore.getState().cabinLights)

  const stopFollowing = useShipStore.subscribe(({ cabinLights }, before) => {
    if (cabinLights === before.cabinLights) return
    applyTheme(cabinLights)
    save(cabinLights)
  })
  const onKey = (event: KeyboardEvent) => {
    if (event.code !== 'KeyL' || event.repeat || isTyping(event.target)) return
    if (event.metaKey || event.ctrlKey || event.altKey) return
    useShipStore.getState().toggleCabinLights()
  }
  window.addEventListener('keydown', onKey)
  return () => {
    stopFollowing()
    window.removeEventListener('keydown', onKey)
  }
}
