import { Quaternion } from 'three'
import { expect, test } from 'vitest'
import { placeAt, planTrip, stepTrip } from '../src/ship/autopilot'
import { hazardsAlong } from '../src/ship/hazards'
import { type Hazard, warningRadius } from '../src/ship/safety'
import type { MutablePosition, Position } from '../src/world/coords'
import { warpAt } from '../src/ship/timing'
import { type Destination, getDestination } from '../src/world/destinations'
import { styleFor } from '../src/ship/styles'
import { distanceBetween } from '../src/world/vec'
import { realPairs } from './realPairs'

const makeShip = (from: Position) => ({
  positionKm: [...from] as MutablePosition,
  orientation: new Quaternion(),
  live: { warp: 0, shake: 0, roll: 0 },
})
const plan = (from: Position, to: Destination, hazards: Hazard[]) =>
  planTrip(makeShip(from), to, hazards)

test('every trip, swoops included, stays out of every warning zone', () => {
  const at: MutablePosition = [0, 0, 0]
  for (const [from, to] of realPairs()) {
    const hazards = hazardsAlong(from.arrivalKm, to.arrivalKm)
    const trip = plan(from.arrivalKm, to, hazards)
    for (let i = 0; i <= 1_100; i++) {
      placeAt(trip, i / 1_100, at)
      for (const hazard of hazards) {
        if (distanceBetween(at, hazard.centreKm) < warningRadius(hazard)) {
          throw new Error(`${from.name} to ${to.name} comes too close to ${hazard.name}`)
        }
      }
    }
  }
})

test('the Moon trip swoops lower than where it ends', () => {
  const moon = getDestination('moon')
  const earth = getDestination('earth')
  const trip = plan(earth.arrivalKm, moon, hazardsAlong(earth.arrivalKm, moon.arrivalKm))
  const at: MutablePosition = [0, 0, 0]
  let lowest = Infinity
  for (let time = 0; time <= 1; time += 0.002) {
    placeAt(trip, time, at)
    lowest = Math.min(lowest, distanceBetween(at, moon.lookAtKm) / moon.radiusKm!)
  }
  expect(lowest).toBeLessThan(2.6) // it settles at 3.6 radii
  expect(lowest).toBeGreaterThan(1.5)
})

test('drops the swoops when something is in their way', () => {
  const moon = getDestination('moon')
  const earth = getDestination('earth')
  const hazards = hazardsAlong(earth.arrivalKm, moon.arrivalKm)
  const normal = plan(earth.arrivalKm, moon, hazards)
  expect(normal.style.swing).not.toBe(0)

  // Put a rock where the ship would swing past.
  const at: MutablePosition = [0, 0, 0]
  placeAt(normal, 0.86, at)
  const rock: Hazard = { name: 'Rock', centreKm: at, radiusKm: 300, isStar: false }
  expect(plan(earth.arrivalKm, moon, [...hazards, rock]).style.swing).toBe(0)
})

test.each([
  ...['mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
  ...['sun', 'betelgeuse', 'apollo11', 'trappist-1-e', 'hd-219134-b', 'hd-189733-b'],
])(
  '%s: the view neither jumps nor stays tilted on arrival',
  (id) => {
    const from = getDestination(id === 'mars' ? 'earth' : 'mars').arrivalKm
    const to = getDestination(id)
    const ship = makeShip(from)
    const trip = planTrip(ship, to, hazardsAlong(from, to.arrivalKm))
    const before = new Quaternion()
    let roll = 0
    let arrived = false
    while (!arrived) {
      before.copy(ship.orientation)
      roll = ship.live.roll
      arrived = stepTrip(ship, trip, 1 / 60)
    }
    expect(before.angleTo(ship.orientation)).toBeLessThan(0.03)
    expect(Math.abs(Math.sin(roll / 2))).toBeLessThan(0.01) // upright, or a whole roll
    expect(ship.live.roll).toBe(0)
  },
)

test('the trip from Earth to the Sun is long enough to show its golden streaks', () => {
  const from = getDestination('earth').arrivalKm
  const sun = getDestination('sun')
  const trip = plan(from, sun, hazardsAlong(from, sun.arrivalKm))
  expect(warpAt(trip.timing, 0.5)).toBe(1)
})

// Safety drops the swoops when they come too close to something. That must stay the exception.
test('coming from Earth, every place keeps its own style', () => {
  const earth = getDestination('earth')
  for (const [from, to] of realPairs()) {
    if (from !== earth || to.kind === 'site') continue
    const trip = plan(from.arrivalKm, to, hazardsAlong(from.arrivalKm, to.arrivalKm))
    expect(trip.style, to.name).toEqual(styleFor(to))
  }
})
