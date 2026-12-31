import { useLoader } from '@react-three/fiber'
import { create } from '@react-three/test-renderer'
import { type Mesh, type RingGeometry, type ShaderMaterial, Texture, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import Rings from '../src/scene/Rings'
import { getBody } from '../src/world/bodies'

vi.mock('@react-three/fiber', async (original) => ({
  ...(await original<typeof import('@react-three/fiber')>()),
  useLoader: vi.fn(),
}))

test('lie flat around the equator, outside the planet, and know where the Sun is', async () => {
  vi.mocked(useLoader).mockReturnValue(new Texture())
  const saturn = getBody('saturn')
  const renderer = await create(<Rings body={saturn} innerKm={74_500} outerKm={140_220} />)
  const mesh = renderer.scene.children[0].instance as Mesh<RingGeometry, ShaderMaterial>
  expect(mesh.geometry.parameters.innerRadius * 1_000).toBeGreaterThan(saturn.radiusKm)
  const up = new Vector3(0, 0, 1).applyQuaternion(mesh.quaternion)
  expect(up.y).toBeCloseTo(1) // the planet's own north
  const [x, y, z] = saturn.positionKm
  expect(mesh.material.uniforms.uToSun.value.dot(new Vector3(x, y, z).normalize())).toBeCloseTo(-1)
})
