import { useThree } from '@react-three/fiber'
import { create } from '@react-three/test-renderer'
import { type PerspectiveCamera, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import Flight from '../src/scene/Flight'
import { useShipStore } from '../src/ship/shipStore'
import { getDestination } from '../src/world/destinations'

async function flyToNeptune(reducedMotion: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  let camera!: PerspectiveCamera
  const Spy = () => {
    camera = useThree((state) => state.camera) as PerspectiveCamera
    return null
  }
  const renderer = await create(
    <>
      <Spy />
      <Flight />
    </>,
  )
  const start = camera.position.clone()
  useShipStore.getState().flyTo(getDestination('neptune'))
  let widest = 0
  for (let i = 0; i < 300; i++) {
    await renderer.advanceFrames(1, 0.05)
    widest = Math.max(widest, camera.fov)
  }
  return { camera, start, widest }
}

test('the camera turns with the ship but never moves, and the view widens in warp', async () => {
  const { camera, start, widest } = await flyToNeptune(false)
  expect(camera.position.equals(start)).toBe(true)
  // The view may lean during a trip, but it always points where the ship points.
  const { orientation, live } = useShipStore.getState()
  const shipFaces = new Vector3(0, 0, -1).applyQuaternion(orientation)
  expect(camera.getWorldDirection(new Vector3()).angleTo(shipFaces)).toBeCloseTo(0)
  expect(camera.quaternion.angleTo(orientation)).toBeCloseTo(Math.abs(live.roll))
  expect(widest).toBeGreaterThan(80)
})

test('the view does not widen or lean for visitors who want less motion', async () => {
  const { camera, widest } = await flyToNeptune(true)
  expect(widest).toBe(68)
  expect(camera.quaternion.angleTo(useShipStore.getState().orientation)).toBeCloseTo(0) // no lean
})
