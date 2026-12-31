import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three'
import { pointer } from '../ship/input'
import { pick } from '../ship/pick'
import { useShipStore } from '../ship/shipStore'
import { getDestination } from '../world/destinations'
import { loadStarNames, loadedStars } from '../world/stars'
import { starDestination } from '../world/targets'

const CLICK_PX = 5 // moving less than this between press and release is a click
const SCROLL = 0.0015 // per pixel scrolled
const PINCH = 0.008 // per pixel the fingers move apart

/** Flies to whatever is at this spot of the screen. */
async function flyToSpot(x: number, y: number, canvas: HTMLElement, camera: PerspectiveCamera) {
  const box = canvas.getBoundingClientRect()
  const across = ((x - box.left) / box.width) * 2 - 1
  const up = 1 - ((y - box.top) / box.height) * 2
  const direction = new Vector3(across, up, 0.5).unproject(camera).normalize()
  const radiansPerPixel = MathUtils.degToRad(camera.fov) / box.height

  const { positionKm, flyTo } = useShipStore.getState()
  const stars = loadedStars()
  const found = pick(direction, positionKm, stars, radiansPerPixel)
  if (!found) return
  if ('body' in found) {
    flyTo(getDestination(found.body))
    return
  }
  const names = await loadStarNames().catch(() => new Map<number, string>()) // fly there anyway
  const name = names.get(found.star) ?? 'an unnamed star'
  flyTo(starDestination(stars!, found.star, name, positionKm))
}

// Drag to look around, or to circle the body the ship is orbiting. Scroll or pinch to move
// forwards and backwards. Click a planet or a star to fly there.
export default function PointerControls() {
  const getThree = useThree((state) => state.get)

  useEffect(() => {
    const camera = getThree().camera as PerspectiveCamera
    const canvas = getThree().gl.domElement
    const fingers = new Map<number, { x: number; y: number }>()
    let moved = 0
    let pinched = false

    const gap = () => {
      const [a, b] = [...fingers.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
      // Take the keyboard back from a menu, so W, A, S and D fly again.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      canvas.setPointerCapture(event.pointerId)
      if (fingers.size === 0) {
        moved = 0
        pinched = false
      }
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (fingers.size === 2) pinched = true
    }
    const move = (event: PointerEvent) => {
      const finger = fingers.get(event.pointerId)
      if (!finger) return
      const x = event.clientX - finger.x
      const y = event.clientY - finger.y
      const gapBefore = fingers.size === 2 ? gap() : 0
      finger.x = event.clientX
      finger.y = event.clientY

      if (fingers.size === 2) {
        pointer.zoom += (gap() - gapBefore) * PINCH
      } else if (fingers.size === 1) {
        moved += Math.hypot(x, y)
        pointer.dragX += x
        pointer.dragY += y
      }
    }
    const up = (event: PointerEvent) => {
      if (!fingers.delete(event.pointerId)) return
      if (moved < CLICK_PX && !pinched && event.type === 'pointerup') {
        void flyToSpot(event.clientX, event.clientY, canvas, camera)
      }
    }
    const scroll = (event: WheelEvent) => {
      event.preventDefault()
      pointer.zoom -= event.deltaY * SCROLL
    }

    canvas.style.touchAction = 'none' // on phones, dragging must not scroll the page
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('wheel', scroll, { passive: false })
    return () => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('wheel', scroll)
    }
  }, [getThree])

  return null
}
