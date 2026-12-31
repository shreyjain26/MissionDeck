import { create } from '@react-three/test-renderer'
import type { Mesh, ShaderMaterial, SphereGeometry } from 'three'
import { expect, test, vi } from 'vitest'
import Halo from '../src/scene/Halo'

async function render(reducedMotion: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  const renderer = await create(<Halo kind="mars" radius={2} bodyKm={[0, 500, 0]} />)
  await renderer.advanceFrames(2, 0.5)
  return renderer.scene.children[0].instance as Mesh<SphereGeometry, ShaderMaterial>
}

test('surrounds the body, inside the safety radius, and knows where the Sun is', async () => {
  const { geometry, material } = await render(false)
  expect(geometry.parameters.radius).toBeGreaterThan(2)
  expect(geometry.parameters.radius).toBeLessThan(2 * 1.15)
  expect(material.uniforms.uToSun.value.y).toBe(-1)
})

test('can be lit by another star, in another colour', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const renderer = await create(
    <Halo kind="air" radius={2} bodyKm={[0, 500, 0]} lightKm={[0, 900, 0]} color="#ff0000" />,
  )
  const { uniforms } = (renderer.scene.children[0].instance as Mesh<SphereGeometry, ShaderMaterial>).material
  expect(uniforms.uToSun.value.y).toBe(1)
  expect(uniforms.uColor.value.getHexString()).toBe('ff0000')
})

test('moves, unless the visitor wants less motion', async () => {
  expect((await render(false)).material.uniforms.uTime.value).toBeCloseTo(1)
  expect((await render(true)).material.uniforms.uTime.value).toBe(0)
})
