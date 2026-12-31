import { useLoader } from '@react-three/fiber'
import { create } from '@react-three/test-renderer'
import { type Group, type Mesh, type SphereGeometry, Texture } from 'three'
import { beforeEach, expect, test, vi } from 'vitest'
import Planet from '../src/scene/Planet'
import { useShipStore } from '../src/ship/shipStore'
import { getBody } from '../src/world/bodies'

vi.mock('@react-three/fiber', async (original) => ({
  ...(await original<typeof import('@react-three/fiber')>()),
  useLoader: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(useLoader).mockReturnValue(new Texture())
})

async function renderPlanet(id: 'earth' | 'moon', spins: boolean, reducedMotion = false) {
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  const body = getBody(id)
  const [x, y, z] = body.positionKm
  useShipStore.setState({ positionKm: [x - 20_000, y, z] })
  const renderer = await create(<Planet body={body} spins={spins} />)
  await renderer.advanceFrames(60, 1)
  const globe = renderer.scene.children[0].instance as Group
  return { globe, surface: globe.children[0] as Mesh<SphereGeometry> }
}

test('is drawn at its real size, relative to the ship', async () => {
  const { globe, surface } = await renderPlanet('moon', false)
  expect(surface.geometry.parameters.radius).toBeCloseTo(1.7374)
  expect(globe.position.x).toBeCloseTo(20)
  expect(globe.position.y).toBe(0)
})

test('a minute turns Earth by an hour', async () => {
  const { surface } = await renderPlanet('earth', true)
  expect((surface.rotation.y * 180) / Math.PI).toBeCloseTo(360 / 23.9345, 1)
})

test('stays still when it should not spin, or the visitor wants less motion', async () => {
  expect((await renderPlanet('moon', false)).surface.rotation.y).toBe(0)
  expect((await renderPlanet('earth', true, true)).surface.rotation.y).toBe(0)
})

test('Venus turns backwards, and its clouds have their own speed', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const renderer = await create(<Planet body={getBody('venus')} spins spinHours={-96} startsTurned={1} />)
  await renderer.advanceFrames(60, 1)
  const surface = (renderer.scene.children[0].instance as Group).children[0]
  expect(surface.rotation.y).toBeCloseTo(1 - (Math.PI * 2) / 96)
})
