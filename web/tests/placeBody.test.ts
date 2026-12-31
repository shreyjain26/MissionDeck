import type { RootState } from '@react-three/fiber'
import { Object3D, PerspectiveCamera } from 'three'
import { expect, test } from 'vitest'
import { placeBody } from '../src/scene/placeBody'
import { useShipStore } from '../src/ship/shipStore'

const view = {
  camera: new PerspectiveCamera(50),
  size: { width: 1280, height: 720, top: 0, left: 0 },
} as unknown as RootState

test('places a body relative to the ship and hides it when it is tiny', () => {
  const ball = new Object3D()
  useShipStore.setState({ positionKm: [1_000_000, 0, 0] })

  placeBody(ball, [1_010_000, 0, 0], 1_000, view)
  expect(ball.position.x).toBeCloseTo(10)
  expect(ball.visible).toBe(true)

  placeBody(ball, [1_000_000_000, 0, 0], 1_000, view)
  expect(ball.visible).toBe(false)
})
