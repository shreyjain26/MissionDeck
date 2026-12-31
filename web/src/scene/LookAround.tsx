import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three'
import { useShipStore } from '../ship/shipStore'
import { toSolarSystemLayer } from '../world/coords'

// Facing a body: drag to circle it, scroll to go closer or further.
// Facing open sky: drag to look around.
// The camera itself only ever turns; moving is the ship's job.
export default function LookAround() {
  const getThree = useThree((state) => state.get)
  const positionKm = useShipStore((state) => state.positionKm)
  const lookAtKm = useShipStore((state) => state.lookAtKm)

  // Face the target, after a jump and while circling it.
  useEffect(() => {
    const { camera } = getThree()
    camera.rotation.order = 'ZXY' // turn left/right around z, then tilt up/down
    camera.up.set(0, 0, 1) // in our data, z points to Earth's north
    camera.lookAt(toSolarSystemLayer(lookAtKm, positionKm, new Vector3()))
  }, [getThree, positionKm, lookAtKm])

  useEffect(() => {
    const camera = getThree().camera as PerspectiveCamera
    const canvas = getThree().gl.domElement

    const drag = (event: PointerEvent) => {
      if (event.buttons !== 1) return
      const radiansPerPixel = MathUtils.degToRad(camera.fov) / canvas.clientHeight
      const right = event.movementX * radiansPerPixel
      const down = event.movementY * radiansPerPixel
      const ship = useShipStore.getState()

      if (ship.targetRadiusKm !== null) {
        // Slower near the surface, so the ground stays under the pointer.
        const [x, y, z] = ship.positionKm
        const [cx, cy, cz] = ship.lookAtKm
        const heightInRadii = Math.hypot(x - cx, y - cy, z - cz) / ship.targetRadiusKm - 1
        const speed = Math.min(heightInRadii, 3)
        ship.orbit(-right * speed, down * speed)
        return
      }
      // The sky follows the pointer.
      camera.rotation.z += right
      camera.rotation.x = MathUtils.clamp(camera.rotation.x + down, 0, Math.PI)
    }
    const grab = (event: PointerEvent) => canvas.setPointerCapture(event.pointerId)
    const scroll = (event: WheelEvent) => {
      event.preventDefault()
      useShipStore.getState().changeAltitude(Math.exp(event.deltaY * 0.0015))
    }

    canvas.style.touchAction = 'none' // on phones, dragging must not scroll the page
    canvas.addEventListener('pointerdown', grab)
    canvas.addEventListener('pointermove', drag)
    canvas.addEventListener('wheel', scroll, { passive: false })
    return () => {
      canvas.removeEventListener('pointerdown', grab)
      canvas.removeEventListener('pointermove', drag)
      canvas.removeEventListener('wheel', scroll)
    }
  }, [getThree])

  return null
}
