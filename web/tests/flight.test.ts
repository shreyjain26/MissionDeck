import { Quaternion, Vector3 } from 'three'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { maxSpeed, stepFree, stepOrbit } from '../src/ship/flight'
import { pointer, press, releaseAll } from '../src/ship/input'
import type { Hazard } from '../src/ship/safety'
import { MAX_SPEED_KM_S } from '../src/ship/timing'
import type { MutablePosition } from '../src/world/coords'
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
  const speed = (height: number, boost = false, warning = false) =>
    maxSpeed(height, 1_000, boost, warning)
  expect(speed(1_000)).toBeCloseTo(speed(500) * 2) // near the ground: in step with the height
  expect(speed(100_000)).toBeGreaterThan(speed(1_000) * 300) // in open space: even faster
  expect(speed(1_000, true)).toBeGreaterThan(speed(1_000) * 2)
  expect(speed(1_000, false, true)).toBeLessThan(speed(1_000) / 2)
  expect(speed(1e30, true)).toBe(MAX_SPEED_KM_S)
  expect(speed(0)).toBeGreaterThan(0) // never completely stuck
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

test('neither the keys nor scrolling fly faster than the ship can', () => {
  ship.positionKm = [0, 0, 1e12]
  press('a', 'back')
  press('b', 'boost')
  const speed = () => {
    const before = ship.positionKm[2]
    stepFree(ship, [moon], FRAME, 0.001)
    return (ship.positionKm[2] - before) / FRAME
  }
  fly(3)
  expect(speed()).toBeGreaterThan(MAX_SPEED_KM_S * 0.9)
  expect(speed()).toBeLessThan(MAX_SPEED_KM_S * 1.001)
  releaseAll()
  fly(3)
  pointer.zoom = -3
  expect(speed()).toBeLessThan(MAX_SPEED_KM_S * 1.001)
})

test('even at 10 frames per second, one frame never covers the whole way to a surface', () => {
  press('a', 'forward')
  press('b', 'boost')
  for (let i = 0; i < 20; i++) {
    const height = ship.positionKm[2] - 1_737
    const before = ship.positionKm[2]
    stepFree(ship, [moon], 0.1, 0.001)
    expect(before - ship.positionKm[2]).toBeLessThan(height * 0.51)
  }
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
