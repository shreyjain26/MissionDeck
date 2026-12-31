import { create } from '@react-three/test-renderer'
import { type Mesh, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import SodiumTail from '../src/scene/SodiumTail'
import { getBody } from '../src/world/bodies'
import { globeOrientation } from '../src/world/globe'

test('points away from the Sun', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const mercury = getBody('mercury')
  const renderer = await create(<SodiumTail body={mercury} />)
  const tail = renderer.scene.children[0].instance as Mesh
  // Turned back into the axes that the Sun's position uses:
  const middle = tail.position.clone().applyQuaternion(globeOrientation(mercury)).normalize()
  const awayFromSun = new Vector3(...mercury.positionKm).normalize() // the Sun is at 0, 0, 0
  expect(middle.dot(awayFromSun)).toBeCloseTo(1)
})
