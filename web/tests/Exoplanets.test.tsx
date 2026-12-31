import { act, create } from '@react-three/test-renderer'
import type { Group, Mesh, ShaderMaterial } from 'three'
import { expect, test, vi } from 'vitest'
import Exoplanets from '../src/scene/Exoplanets'
import { useStarSystem } from '../src/scene/useStarSystem'
import { useShipStore } from '../src/ship/shipStore'
import { getDestination } from '../src/world/destinations'

const Here = () => <Exoplanets system={useStarSystem()} />

test('the planets appear once the ship sets off for their star, lit from its side', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const renderer = await create(<Here />)
  await renderer.advanceFrames(1, 0.016)
  expect(renderer.scene.children).toHaveLength(0)

  const e = getDestination('trappist-1-e')
  useShipStore.getState().flyTo(e)
  await act(async () => void (await renderer.advanceFrames(1, 0.016)))
  expect(renderer.scene.children).toHaveLength(7)

  useShipStore.setState({ positionKm: [...e.arrivalKm], trip: null, mode: 'free' })
  await renderer.advanceFrames(1, 0.016)
  const globe = renderer.scene.children[3].instance as Group
  expect(globe.visible).toBe(true)
  expect(globe.position.length() * 1_000).toBeCloseTo(3.6 * e.radiusKm!, -1)
  // The ship arrives over the sunny side, so the star is on the ship's side of the planet.
  const { uToStar } = ((globe.children[0] as Mesh).material as ShaderMaterial).uniforms
  expect(uToStar.value.dot(globe.position)).toBeLessThan(0)
})
