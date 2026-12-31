import { expect, test } from 'vitest'
import { useShipStore } from '../src/ship/shipStore'
import { VIEWS } from '../src/world/views'

const ship = () => useShipStore.getState()

test('starts at the first view and jumps to another', () => {
  expect(ship().positionKm).toEqual(VIEWS[0].positionKm)

  ship().jumpTo(VIEWS[1])
  expect(ship().positionKm).toEqual(VIEWS[1].positionKm)
  expect(ship().lookAtKm).toEqual(VIEWS[1].lookAtKm)
  expect(ship().targetRadiusKm).toBe(VIEWS[1].targetRadiusKm)
})

test('circling and going closer move the ship but keep the target', () => {
  const { positionKm, lookAtKm } = ship()
  ship().orbit(0.1, 0)
  const circled = ship().positionKm
  expect(circled).not.toEqual(positionKm)

  ship().changeAltitude(0.5)
  expect(ship().positionKm).not.toEqual(circled)
  expect(ship().lookAtKm).toEqual(lookAtKm)
})

test('there is no height to change when facing open sky', () => {
  ship().jumpTo(VIEWS.find((view) => view.targetRadiusKm === null)!)
  const before = ship().positionKm
  ship().changeAltitude(0.5)
  expect(ship().positionKm).toEqual(before)
})
