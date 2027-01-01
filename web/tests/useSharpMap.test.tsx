import { act } from 'react'
import { create } from '@react-three/test-renderer'
import { Texture, TextureLoader } from 'three'
import { expect, test, vi } from 'vitest'
import { useSharpMap } from '../src/scene/useSharpMap'
import { useShipStore } from '../src/ship/shipStore'
import { getBody } from '../src/world/bodies'

const moon = getBody('moon')
const Probe = () => <object3D userData={{ map: useSharpMap(moon) }} />
const moveTo = (radii: number) => {
  const [x, y, z] = moon.positionKm
  useShipStore.setState({ positionKm: [x - radii * moon.radiusKm, y, z] })
}

test('asks for the 4K map once, and only when the ship is close', async () => {
  const sharp = new Texture<HTMLImageElement>()
  const load = vi.spyOn(TextureLoader.prototype, 'loadAsync').mockResolvedValue(sharp)
  moveTo(50)
  const renderer = await create(<Probe />)
  await renderer.advanceFrames(3, 0.016)
  expect(load).not.toHaveBeenCalled()

  moveTo(1.3)
  await renderer.advanceFrames(3, 0.016)
  expect(load).toHaveBeenCalledExactlyOnceWith('/data/textures/moon_4k.webp')
  await act(async () => {}) // let it arrive
  expect(renderer.scene.children[0].instance.userData.map).toBe(sharp)
})

test('keeps the small map when the large one does not arrive', async () => {
  vi.spyOn(TextureLoader.prototype, 'loadAsync').mockRejectedValue(new Error('offline'))
  moveTo(1.3)
  const renderer = await create(<Probe />)
  await renderer.advanceFrames(3, 0.016)
  await act(async () => {})
  expect(renderer.scene.children[0].instance.userData.map).toBeNull()
})

test('a phone never asks for the 4K map', async () => {
  const load = vi.spyOn(TextureLoader.prototype, 'loadAsync')
  vi.stubGlobal('innerWidth', 412)
  vi.resetModules() // the screen is measured once, when the file is loaded
  const { useSharpMap: useOnPhone } = await import('../src/scene/useSharpMap')
  const store = (await import('../src/ship/shipStore')).useShipStore
  const [x, y, z] = moon.positionKm
  store.setState({ positionKm: [x - 1.3 * moon.radiusKm, y, z] })
  const Phone = () => <object3D userData={{ map: useOnPhone(moon) }} />
  const renderer = await create(<Phone />)
  await renderer.advanceFrames(3, 0.016)
  expect(load).not.toHaveBeenCalled()
})
