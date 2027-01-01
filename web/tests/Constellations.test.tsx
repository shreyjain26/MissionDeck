import { useThree } from '@react-three/fiber'
import { act, create } from '@react-three/test-renderer'
import { type Points, type ShaderMaterial, Texture } from 'three'
import { expect, test, vi } from 'vitest'
import Constellations from '../src/scene/Constellations'
import * as starsModule from '../src/world/stars'
import { fakeStars } from './fakeStars'

// The real one draws on a canvas, which the test browser can't do.
vi.mock('../src/scene/labelTexture', () => ({
  LABEL_HEIGHT_PX: 24,
  labelTexture: () => ({ texture: new Texture(), widthPx: 50 }),
}))

test('the rings know how sharp the screen is, so they look equally big on every screen', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const stars = Array.from({ length: 10_000 }, (_, i) => [i % 7, i % 11, 10, 1, 7e5])
  const loaded = Promise.resolve(fakeStars(...stars))
  vi.spyOn(starsModule, 'loadStars').mockReturnValue(loaded)
  let sharpen: (ratio: number) => void
  const Screen = () => {
    sharpen = useThree((state) => state.gl.setPixelRatio.bind(state.gl))
    return null
  }
  const renderer = await create(
    <>
      <Constellations />
      <Screen />
    </>,
  )
  await act(async () => void (await loaded))
  sharpen!(2)
  await renderer.advanceFrames(1, 0.016)

  const rings = renderer.scene.children.find(({ instance }) => instance.type === 'Points')!
  const material = (rings.instance as unknown as Points).material as ShaderMaterial
  expect(material.uniforms.uPixelRatio.value).toBe(2)
})
