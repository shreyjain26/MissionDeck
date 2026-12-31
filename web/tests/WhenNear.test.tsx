import { act, create } from '@react-three/test-renderer'
import { expect, test } from 'vitest'
import WhenNear from '../src/scene/WhenNear'
import { useShipStore } from '../src/ship/shipStore'
import { getBody } from '../src/world/bodies'
import { getDestination } from '../src/world/destinations'

async function render(world: 'saturn' | 'moon') {
  const renderer = await create(
    <WhenNear world={getBody(world)}>
      <group />
    </WhenNear>,
  )
  const count = async () => {
    await act(async () => void (await renderer.advanceFrames(1, 0.016)))
    return renderer.scene.children.length
  }
  return count
}

test('waits until the ship sets off for the planet, then stays', async () => {
  const count = await render('saturn')
  expect(await count()).toBe(0)
  useShipStore.getState().flyTo(getDestination('saturn'))
  expect(await count()).toBe(1)
  useShipStore.getState().flyTo(getDestination('earth'))
  expect(await count()).toBe(1)
})

test('a trip to a landing site needs the Moon', async () => {
  useShipStore.setState({ positionKm: [0, 0, 1e9] }) // too far to see the Moon
  const count = await render('moon')
  expect(await count()).toBe(0)
  useShipStore.getState().flyTo(getDestination('apollo11'))
  expect(await count()).toBe(1)
})
