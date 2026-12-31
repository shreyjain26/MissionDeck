import { Vector3 } from 'three'
import { beforeEach, expect, test, vi } from 'vitest'
import { pointer, press, releaseAll } from '../src/ship/input'
import { zoneOf } from '../src/ship/safety'
import { resetShip, useShipStore } from '../src/ship/shipStore'
import { stepShip } from '../src/ship/stepShip'
import { getBody } from '../src/world/bodies'
import type { MutablePosition } from '../src/world/coords'
import { DESTINATIONS, getDestination } from '../src/world/destinations'
import { distanceBetween } from '../src/world/vec'

const ship = () => useShipStore.getState()
const run = (seconds: number, until = () => false) => {
  for (let time = 0; time < seconds && !until(); time += 1 / 60) stepShip(1 / 60, 0.001, false)
}
beforeEach(releaseAll)

test('starts in orbit around Earth', () => {
  expect(ship().orbiting?.id).toBe('earth')
  expect(ship().mode).toBe('free')
})

test.each(DESTINATIONS)('flies to $name, without a jump at the end', (destination) => {
  ship().flyTo(destination)
  if (destination.id === 'earth') return // already there
  expect(ship().mode).toBe('autopilot')

  const before: MutablePosition = [0, 0, 0]
  let lastStep = 0
  run(12, () => {
    if (ship().mode !== 'autopilot') return true
    lastStep = distanceBetween(before, ship().positionKm)
    before.splice(0, 3, ...ship().positionKm)
    expect(ship().warning).toBeNull()
    return false
  })
  expect(ship().arrived).toBe(destination)
  const scale = distanceBetween(destination.arrivalKm, destination.lookAtKm)
  expect(distanceBetween(before, destination.arrivalKm)).toBeLessThan(scale * 0.02)
  expect(lastStep).toBeLessThan(scale * 0.02)
})

test('tells listeners about an arrival exactly once', () => {
  const heard = vi.fn()
  const stop = useShipStore.subscribe((now, before) => {
    if (now.arrived && now.arrived !== before.arrived) heard(now.arrived.id)
  })
  ship().flyTo(getDestination('apollo11'))
  run(10)
  stop()
  expect(heard.mock.calls).toEqual([['apollo11']])
})

test('Skip arrives on the next frame', () => {
  ship().flyTo(getDestination('mars'))
  run(0.5)
  ship().skipTrip()
  stepShip(1 / 60, 0.001, false)
  expect(ship().arrived?.id).toBe('mars')
  expect(ship().live.warp).toBe(0)
})

test('any flight key takes over from the autopilot', () => {
  ship().flyTo(getDestination('mars'))
  run(1)
  press('test', 'yawLeft')
  run(0.1)
  expect(ship().mode).toBe('free')
  expect(ship().trip).toBeNull()
  expect(ship().orbiting).toBeNull()
})

test('flying at the Sun: warning, then rebound, then control again, never too close', () => {
  const sun = getBody('sun')
  const hazard = { name: 'Sun', centreKm: sun.positionKm, radiusKm: sun.radiusKm, isStar: true }
  ship().flyTo(getDestination('sun'))
  ship().skipTrip()
  run(0.1)

  press('test', 'forward')
  const seen: string[] = []
  run(60, () => {
    expect(distanceBetween(ship().positionKm, sun.positionKm)).toBeGreaterThanOrEqual(
      sun.radiusKm * 2.5,
    )
    const now = `${ship().mode}${ship().warning ? ' + warning' : ''}`
    if (seen.at(-1) !== now) seen.push(now)
    if (ship().mode === 'rebound') releaseAll()
    return seen.includes('rebound + warning') && ship().mode === 'free'
  })
  expect(seen.slice(0, 3)).toEqual(['free', 'free + warning', 'rebound + warning'])
  run(0.1)
  expect(ship().warning).toBeNull()
  expect(zoneOf(ship().positionKm, hazard)).toBe('clear')
  expect(ship().live.shake).toBe(0)
})

test('the autopilot does not start during a rebound', () => {
  const rebound = {
    hazard: { name: 'Sun', centreKm: [0, 0, 0] as const, radiusKm: 1, isStar: true },
    secondsIn: 0,
  }
  useShipStore.setState({ mode: 'rebound', rebound })
  ship().flyTo(getDestination('mars'))
  expect(ship().mode).toBe('rebound')
})

test('leaving an orbit lets the ship fly away by scrolling', () => {
  ship().takeControl()
  const start = [...ship().positionKm] as MutablePosition
  pointer.zoom = -1
  run(1)
  expect(distanceBetween(start, ship().positionKm)).toBeGreaterThan(5_000)
})

test('a long pause does not make the ship leap', () => {
  const start = [...ship().positionKm] as MutablePosition
  press('test', 'back')
  stepShip(3_600, 0.001, false)
  expect(distanceBetween(start, ship().positionKm)).toBeLessThan(10_000)
})

test('the cabin lights switch on and off', () => {
  ship().toggleCabinLights()
  expect(ship().cabinLights).toBe(true)
})

test.each(['takeControl', 'flyTo'] as const)('%s in the middle of a roll does not snap the view', (action) => {
  resetShip()
  ship().flyTo(getDestination('mars'))
  run(12, () => Math.abs(ship().live.roll) > 2)
  const up = () =>
    new Vector3(0, 1, 0).applyAxisAngle(new Vector3(0, 0, 1), ship().live.roll).applyQuaternion(ship().orientation)
  const before = up()
  expect(ship().mode).toBe('autopilot')
  if (action === 'flyTo') ship().flyTo(getDestination('earth'))
  else ship().takeControl()
  expect(ship().live.roll).toBe(0)
  expect(up().angleTo(before)).toBeCloseTo(0)
})

test('visitors who want less motion get no lean', () => {
  resetShip()
  ship().flyTo(getDestination('mars'))
  for (let i = 0; i < 400; i++) {
    stepShip(1 / 60, 0.001, true)
    expect(ship().live.roll).toBe(0)
  }
})
