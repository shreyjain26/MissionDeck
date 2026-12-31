import { act, create } from '@react-three/test-renderer'
import type { Mesh } from 'three'
import { expect, test, vi } from 'vitest'
import NearStar from '../src/scene/NearStar'
import { useShipStore } from '../src/ship/shipStore'
import { KM_PER_PARSEC } from '../src/world/coords'
import * as starsModule from '../src/world/stars'

test('the nearest star becomes a ball, but only from close up', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const stars = {
    positions: new Float32Array([0, 50, 0, 0, 0, 0]), // one star, then the Sun
    radiiKm: new Float32Array([2e6, 695_700]),
    absoluteMagnitudes: new Float32Array(2),
    colors: new Float32Array(6),
  }
  const loaded = Promise.resolve(stars)
  vi.spyOn(starsModule, 'loadStars').mockReturnValue(loaded)

  useShipStore.setState({ positionKm: [0, 0, 0] })
  const renderer = await create(<NearStar />)
  await act(async () => void (await loaded))
  await renderer.advanceFrames(1, 0.016)
  const ball = renderer.scene.children[0].instance as Mesh
  expect(ball.visible).toBe(false)

  useShipStore.setState({ positionKm: [1e7, 50 * KM_PER_PARSEC, 0] })
  await renderer.advanceFrames(1, 0.016)
  expect(ball.visible).toBe(true)
  expect(ball.position.x).toBeCloseTo(-10_000)
  expect(ball.scale.x).toBeCloseTo(2_000)
})
