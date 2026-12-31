import { Quaternion } from 'three'
import { expect, test } from 'vitest'
import { placeAt, planTrip, stepTrip } from '../src/ship/autopilot'
import { hazardsAlong } from '../src/ship/hazards'
import { type Hazard, warningRadius } from '../src/ship/safety'
import type { MutablePosition, Position } from '../src/world/coords'
import { MAX_SPEED_KM_S, tripSeconds, wormholeAt } from '../src/ship/timing'
import { type Destination, getDestination } from '../src/world/destinations'
import { styleFor } from '../src/ship/styles'
import { distanceBetween } from '../src/world/vec'
import { realPairs } from './realPairs'

const makeShip = (from: Position) => ({
  positionKm: [...from] as MutablePosition,
  orientation: new Quaternion(),
  live: { warp: 0, wormhole: 0, shake: 0, roll: 0 },
})
const plan = (from: Position, to: Destination, hazards: Hazard[]) =>
  planTrip(makeShip(from), to, hazards)

test('every trip, swoops included, stays out of every warning zone', () => {
  const at: MutablePosition = [0, 0, 0]
  for (const [from, to] of realPairs()) {
    const hazards = hazardsAlong(from.arrivalKm, to.arrivalKm)
    const trip = plan(from.arrivalKm, to, hazards)
    const flying = tripSeconds(trip.timing)
    for (let i = 0; i <= 1_100; i++) {
      placeAt(trip, (i / 1_100) * flying, at)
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
  for (let time = 0; time <= tripSeconds(trip.timing); time += 0.02) {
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
  placeAt(normal, tripSeconds(normal.timing) - 1.9, at)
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

test('no trip breaks the speed limit, curves and swoops included', () => {
  const step = 0.05
  const before: MutablePosition = [0, 0, 0]
  const at: MutablePosition = [0, 0, 0]
  for (const [from, to] of realPairs()) {
    const trip = plan(from.arrivalKm, to, hazardsAlong(from.arrivalKm, to.arrivalKm))
    const inside = (time: number) => wormholeAt(trip.timing, time) >= 1
    let fastest = 0
    for (let time = step; time < tripSeconds(trip.timing); time += step) {
      if (inside(time) || inside(time - step)) continue
      placeAt(trip, time - step, before)
      placeAt(trip, time, at)
      fastest = Math.max(fastest, distanceBetween(before, at) / step)
    }
    expect(fastest, `${from.name} to ${to.name}`).toBeLessThan(MAX_SPEED_KM_S)
  }
})

test('a long trip really curves, and comes back to the line', () => {
  const [from, to] = [getDestination('earth'), getDestination('neptune')]
  const trip = plan(from.arrivalKm, to, hazardsAlong(from.arrivalKm, to.arrivalKm))
  const straight = { ...trip, curve: [0, 0, 0] as const }
  const [a, b]: MutablePosition[] = [[0, 0, 0], [0, 0, 0]]
  const away = (seconds: number) => {
    placeAt(trip, seconds, a)
    placeAt(straight, seconds, b)
    return distanceBetween(a, b)
  }
  const { leaving, middle, turns, length } = trip.timing
  expect(away(leaving + (middle * 0.5) / turns)).toBeGreaterThan(length * 0.01)
  expect(away(leaving)).toBeCloseTo(0)
  expect(away(leaving + middle)).toBeLessThan(1)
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

test('leaves out the turns when a planet is in their way', () => {
  const [from, to] = [getDestination('earth').arrivalKm, getDestination('neptune')]
  const hazards = hazardsAlong(from, to.arrivalKm)
  const normal = plan(from, to, hazards)
  const { leaving, middle, turns } = normal.timing
  const inTheTurn: MutablePosition = [0, 0, 0]
  placeAt(normal, leaving + (middle * 1.5) / turns, inTheTurn)
  const planet: Hazard = { name: 'Planet', centreKm: inTheTurn, radiusKm: 1e6, isStar: false }

  const trip = plan(from, to, [...hazards, planet])
  expect(trip.curve).toEqual([0, 0, 0])
  const at: MutablePosition = [0, 0, 0]
  for (let i = 0; i <= 2_000; i++) {
    placeAt(trip, (i / 2_000) * tripSeconds(trip.timing), at)
    expect(distanceBetween(at, inTheTurn)).toBeGreaterThan(warningRadius(planet))
  }
})

test('leans both ways in the turns of a long trip', () => {
  const ship = makeShip(getDestination('earth').arrivalKm)
  const to = getDestination('neptune')
  const trip = planTrip(ship, to, hazardsAlong(ship.positionKm, to.arrivalKm))
  const rolls: number[] = []
  while (trip.secondsIn < trip.timing.leaving + trip.timing.middle) {
    stepTrip(ship, trip, 0.1)
    rolls.push(ship.live.roll)
  }
  expect(Math.max(...rolls)).toBeGreaterThan(0.2)
  expect(Math.min(...rolls)).toBeLessThan(-0.2)
})

test('shows either the wormhole or the streaks, never both', () => {
  const ship = makeShip(getDestination('earth').arrivalKm)
  const to = getDestination('betelgeuse')
  const trip = planTrip(ship, to, hazardsAlong(ship.positionKm, to.arrivalKm))
  let inside = 0
  while (!stepTrip(ship, trip, 0.05)) {
    if (ship.live.wormhole === 0) continue
    inside++
    expect(ship.live.warp).toBe(0)
  }
  expect(inside).toBeGreaterThan(100)
})
