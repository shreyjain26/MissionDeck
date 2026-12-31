import { expect, test } from 'vitest'
import { useShipStore } from '../src/ship/shipStore'
import { manoeuvreTo } from '../src/ship/manoeuvres'
import { stepShip } from '../src/ship/stepShip'
import type { MutablePosition } from '../src/world/coords'
import { DESTINATIONS, getDestination } from '../src/world/destinations'
import { distanceBetween } from '../src/world/vec'

const ship = () => useShipStore.getState()
const mars = getDestination('mars')
const height = () => distanceBetween(ship().positionKm, mars.lookAtKm)
const run = (seconds: number) => {
  for (let time = 0; time < seconds; time += 1 / 60) {
    stepShip(1 / 60, 0.001, false)
    expect(ship().warning).toBeNull()
  }
}
const goToMars = () => {
  ship().flyTo(mars)
  ship().skipTrip()
  stepShip(1 / 60, 0.001, false)
}

test('approach goes closer, and orbit goes back up', () => {
  goToMars()
  const normal = height()
  ship().doManoeuvre('approach')
  expect(ship().manoeuvre).toBe('approach')
  run(8)
  expect(ship().orbiting?.id).toBe('mars')
  expect(height()).toBeLessThan(normal * 0.7)
  ship().doManoeuvre('orbit')
  run(8)
  expect(height()).toBeCloseTo(normal, -1)
})

test('a fly-by passes close and ends up on the far side', () => {
  goToMars()
  const normal = height()
  ship().doManoeuvre('approach') // must not change where the fly-by ends
  run(8)
  const start = [...ship().positionKm] as MutablePosition
  ship().doManoeuvre('fly-by')
  let lowest = Infinity
  for (let i = 0; i < 1_200 && ship().trip; i++) {
    stepShip(1 / 60, 0.001, false)
    expect(ship().warning).toBeNull()
    lowest = Math.min(lowest, height())
  }
  expect(lowest).toBeLessThan(normal * 0.6)
  expect(height()).toBeCloseTo(normal * 1.5, -1)
  expect(distanceBetween(start, ship().positionKm)).toBeGreaterThan(normal * 1.8)
})

test('a rendezvous stops the drift around the body', () => {
  goToMars()
  run(1)
  ship().doManoeuvre('rendezvous')
  const start = [...ship().positionKm] as MutablePosition
  run(2)
  expect(distanceBetween(start, ship().positionKm)).toBeLessThan(0.01)
})

test('needs a body to do them at', () => {
  ship().takeControl()
  ship().doManoeuvre('approach')
  expect(ship().trip).toBeNull()
  expect(ship().manoeuvre).toBe('orbit')
})

test('none of them ends in a warning zone, at any place', () => {
  for (const place of DESTINATIONS) {
    if (place.radiusKm === null) continue
    const isStar = place.kind === 'star' || place.id === 'sun'
    for (const how of ['approach', 'fly-by'] as const) {
      const end = manoeuvreTo(place, how, place.arrivalKm).arrivalKm
      const radii = distanceBetween(end, place.lookAtKm) / place.radiusKm
      expect(radii, `${how} at ${place.name}`).toBeGreaterThan(isStar ? 4 : 1.4)
    }
  }
})
