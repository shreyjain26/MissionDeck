import { act, create } from '@react-three/test-renderer'
import type { Points, ShaderMaterial } from 'three'
import { expect, test, vi } from 'vitest'
import Stars from '../src/scene/Stars'
import * as starsModule from '../src/world/stars'

async function renderStars(reducedMotion: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  const loaded = Promise.resolve(
    starsModule.parseStars(new Float32Array([0, 0, 10, 1, 0.5, 7e5]).buffer),
  )
  vi.spyOn(starsModule, 'loadStars').mockReturnValue(loaded)
  const renderer = await create(<Stars />)
  await act(async () => void (await loaded))
  await renderer.advanceFrames(1, 0.016)
  return renderer.scene.children[0].instance as Points
}

test('draws every star, and the Sun, as one object', async () => {
  const points = await renderStars(false)
  expect(points.geometry.getAttribute('position').count).toBe(2)
})

test('stars twinkle, unless the visitor asked for less motion', async () => {
  const twinkle = (points: Points) => (points.material as ShaderMaterial).uniforms.uTwinkle.value
  expect(twinkle(await renderStars(false))).toBeGreaterThan(0)
  expect(twinkle(await renderStars(true))).toBe(0)
})
