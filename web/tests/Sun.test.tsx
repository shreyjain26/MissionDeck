import { create } from '@react-three/test-renderer'
import type { Mesh, PointLight, ShaderMaterial, SphereGeometry } from 'three'
import { expect, test, vi } from 'vitest'
import Sun from '../src/scene/Sun'
import { useShipStore } from '../src/ship/shipStore'

test('shines from where it is, even when it is too small to see', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  useShipStore.setState({ positionKm: [5e9, 0, 0] }) // far beyond Mars
  const renderer = await create(<Sun />)
  await renderer.advanceFrames(2, 0.5)
  const ball = renderer.scene.children[0].instance as Mesh<SphereGeometry, ShaderMaterial>
  const light = renderer.scene.children[1].instance as PointLight

  expect(ball.visible).toBe(false)
  expect(light.visible).toBe(true)
  expect(light.position.x).toBeCloseTo(-5e6)
  expect(ball.material.uniforms.uTime.value).toBeCloseTo(1) // the gas moves
})
