import { create } from '@react-three/test-renderer'
import { BrightnessContrast, EffectComposer } from '@react-three/postprocessing'
import { Children, type ReactElement } from 'react'
import type { Object3D } from 'three'
import { expect, test, vi } from 'vitest'
import { QUALITY, useDisplayStore } from '../src/scene/displayStore'
import Layers from '../src/scene/Layers'
import { useShipStore } from '../src/ship/shipStore'
import { KM_PER_PARSEC } from '../src/world/coords'

// The real one needs a graphics card. `pnpm shot:compare` checks the actual picture.
vi.mock('@react-three/postprocessing', () => ({
  EffectComposer: vi.fn(() => null),
  Bloom: () => null,
  BrightnessContrast: () => null,
}))

test('keeps the stars in their own scene, moving the opposite way to the ship', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  useShipStore.setState({ positionKm: [3 * KM_PER_PARSEC, 0, 0] })
  const renderer = await create(
    <Layers stars={<object3D name="star" />}>
      <object3D name="planet" />
    </Layers>,
  )
  await renderer.advanceFrames(1, 0.016)

  const starScene = vi.mocked(EffectComposer).mock.lastCall![0].scene!
  const star = starScene.getObjectByName('star') as Object3D
  expect(star.parent!.position.x).toBeCloseTo(-3)
  expect(starScene.getObjectByName('planet')).toBeUndefined()
  expect(renderer.scene.children[0].instance.name).toBe('planet')
})

test('without the glow, another step still comes after the solar system', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  useDisplayStore.setState({ quality: QUALITY.length - 1 })
  await create(<Layers stars={null}>{null}</Layers>)

  const steps = Children.toArray(vi.mocked(EffectComposer).mock.lastCall![0].children)
  expect((steps.at(-1) as ReactElement).type).toBe(BrightnessContrast)
})
