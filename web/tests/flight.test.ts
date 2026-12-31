import { Quaternion, Vector3 } from 'three'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { maxSpeed, stepFree, stepOrbit } from '../src/ship/flight'
import { pointer, press, releaseAll } from '../src/ship/input'
import type { Hazard } from '../src/ship/safety'
import { KM_PER_PARSEC, type MutablePosition } from '../src/world/coords'
import { distanceBetween } from '../src/world/vec'

const moon: Hazard = { name: 'Moon', centreKm: [0, 0, 0], radiusKm: 1_737, isStar: false }
const FRAME = 1 / 60

/** A ship that looks along -z, as a camera does by default. */
let ship: ReturnType<typeof makeShip>
const makeShip = () => ({
  positionKm: [0, 0, 100_000] as MutablePosition,
  velocityKmS: [0, 0, 0] as MutablePosition,
  orientation: new Quaternion(),
  spin: new Vector3(),
})
const fly = (seconds: number, hazards = [moon]) => {
  for (let time = 0; time < seconds; time += FRAME) stepFree(ship, hazards, FRAME, 0.001)
}

beforeEach(() => {
  ship = makeShip()
})
afterEach(releaseAll)

test('the top speed grows with the distance, up to a limit', () => {
  expect(maxSpeed(2_000, false, false)).toBeCloseTo(maxSpeed(1_000, false, false) * 2)
  expect(maxSpeed(1_000, true, false)).toBeGreaterThan(maxSpeed(1_000, false, false) * 3)
  expect(maxSpeed(1_000, false, true)).toBeLessThan(maxSpeed(1_000, false, false) / 2)
  expect(maxSpeed(1e30, true, false)).toBeLessThan(100 * KM_PER_PARSEC)
  expect(maxSpeed(0, false, false)).toBeGreaterThan(0) // never completely stuck
})

test('W flies where the ship is facing, and letting go stops it', () => {
  press('test', 'forward')
  fly(1)
  expect(ship.positionKm[2]).toBeLessThan(70_000)
  expect(ship.positionKm[0]).toBeCloseTo(0)

  releaseAll()
  fly(4)
  expect(Math.hypot(...ship.velocityKmS)).toBeLessThan(5)
})

test('flying takes the same time at any frame rate', () => {
  press('test', 'back')
  fly(1)
  const smoothly = ship.positionKm[2]
  ship = makeShip()
  for (let i = 0; i < 20; i++) stepFree(ship, [moon], 1 / 20, 0.001)
  expect(ship.positionKm[2] / smoothly).toBeCloseTo(1, 0)
})

test('keys turn the right way', () => {
  const facing = () => new Vector3(0, 0, -1).applyQuaternion(ship.orientation)
  press('test', 'yawLeft')
  fly(0.5)
  expect(facing().x).toBeLessThan(-0.1)

  ship = makeShip()
  press('test', 'pitchUp')
  fly(0.5)
  expect(facing().y).toBeGreaterThan(0.1)

  ship = makeShip()
  press('test', 'rollLeft')
  fly(0.5)
  expect(new Vector3(0, 1, 0).applyQuaternion(ship.orientation).x).toBeLessThan(-0.1)
})

test('scrolling moves the ship even when nothing is selected', () => {
  pointer.zoom = 0.5
  fly(1)
  expect(ship.positionKm[2]).toBeLessThan(65_000)

  pointer.zoom = -1
  fly(1)
  expect(ship.positionKm[2]).toBeGreaterThan(100_000)
})

test('dragging right turns the view left, as if pulling the sky along', () => {
  pointer.dragX = 100
  stepFree(ship, [moon], FRAME, 0.001)
  expect(new Vector3(0, 0, -1).applyQuaternion(ship.orientation).x).toBeCloseTo(-0.1, 2)
})

test('full boost at the Moon reports the near miss and never gets inside', () => {
  press('a', 'forward')
  press('b', 'boost')
  let hit: Hazard | null = null
  for (let i = 0; i < 6_000 && !hit; i++) hit = stepFree(ship, [moon], FRAME, 0.001)
  expect(hit).toBe(moon)
  expect(distanceBetween(ship.positionKm, moon.centreKm)).toBeGreaterThanOrEqual(1_737 * 1.15)
})

test('circling keeps the height, faces the body, and drifts slowly', () => {
  ship.positionKm = [6_000, 0, 0]
  const orbit = (drifts: boolean) =>
    stepOrbit(ship, moon.centreKm, moon.radiusKm, [moon], FRAME, 0.001, drifts)
  orbit(false)
  expect(ship.positionKm[1]).toBeCloseTo(0)

  for (let i = 0; i < 120; i++) orbit(true)
  expect(ship.positionKm[1]).toBeGreaterThan(50)
  expect(distanceBetween(ship.positionKm, moon.centreKm)).toBeCloseTo(6_000)
  const facing = new Vector3(0, 0, -1).applyQuaternion(ship.orientation)
  const inward = new Vector3(...ship.positionKm).normalize().negate()
  expect(facing.angleTo(inward)).toBeLessThan(0.01)
})

test('scrolling in an orbit changes the height', () => {
  ship.positionKm = [6_000, 0, 0]
  pointer.zoom = 0.5
  for (let i = 0; i < 60; i++) {
    stepOrbit(ship, moon.centreKm, moon.radiusKm, [moon], FRAME, 0.001, false)
  }
  const height = distanceBetween(ship.positionKm, moon.centreKm) - 1_737
  expect(height).toBeGreaterThan(2_000)
  expect(height).toBeLessThan(3_000)
})
