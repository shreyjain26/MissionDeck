import { act, create } from '@react-three/test-renderer'
import type { Group } from 'three'
import { expect, test, vi } from 'vitest'
import WorldLabels from '../src/scene/WorldLabels'
import { BODIES } from '../src/world/bodies'
import { SYSTEMS } from '../src/world/systems'

// The real <Html> puts ordinary page elements over the 3D view, which this renderer can't.
vi.mock('@react-three/drei', () => ({ Html: () => null }))

test('has a label for every body, and none starts exactly where the camera is', async () => {
  const renderer = await create(<WorldLabels system={null} />)
  const places = () => renderer.scene.children.map((child) => child.instance as Group)
  expect(places()).toHaveLength(BODIES.length)
  // At 0, 0, 0 <Html> gets stuck in the corner of the screen for good.
  for (const place of places()) expect(place.position.length()).toBeGreaterThan(0)

  const trappist = SYSTEMS.find(({ id }) => id === 'trappist-1')!
  await act(async () => void (await renderer.update(<WorldLabels system={trappist} />)))
  expect(places()).toHaveLength(BODIES.length + 8)
})
