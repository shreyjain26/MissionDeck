import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import {
  KM_PER_PARSEC,
  type Position,
  toSolarSystemLayer,
  toStarLayerOffset,
} from '../src/world/coords'

// Real positions from data/out/bodies.json, in km from the Sun.
const SUN: Position = [0, 0, 0]
const EARTH: Position = [72160213.559, -122741491.078, -53224258.937]
const MOON: Position = [71774938.151, -122789396.737, -53255137.71]
const MARS: Position = [32350162.908, -192959374.68, -89379059.847]

/** The position [x, y, z] moved along x. */
const movedX = ([x, y, z]: Position, km: number): Position => [x + km, y, z]

test('the ship is always at the origin', () => {
  expect(toSolarSystemLayer(MOON, MOON, new Vector3()).toArray()).toEqual([0, 0, 0])
})

test('the solar-system layer uses 1 unit for 1,000 km', () => {
  const moonFromEarth = toSolarSystemLayer(MOON, EARTH, new Vector3())
  expect(moonFromEarth.length()).toBeCloseTo(389.468, 3)
})

test('directions keep their sign: flying towards +x moves things towards -x', () => {
  const ship = movedX(MOON, 5_000)
  expect(toSolarSystemLayer(MOON, ship, new Vector3()).x).toBeCloseTo(-5, 6)
})

test('a 1 metre move near the Moon survives the 32-bit graphics card', () => {
  const ship = movedX(MOON, 1_837.4) // 100 km above the surface
  const before = Math.fround(toSolarSystemLayer(MOON, ship, new Vector3()).x)
  const after = Math.fround(toSolarSystemLayer(MOON, movedX(ship, 0.001), new Vector3()).x)

  const movedMetres = (before - after) * 1_000_000
  expect(Math.abs(movedMetres - 1)).toBeLessThan(0.15)
})

test('the star layer is centred on the ship when the ship is at the Sun', () => {
  expect(toStarLayerOffset(SUN, new Vector3()).toArray()).toEqual([0, 0, 0])
})

test('flying to a star brings it to the ship, and flying past puts it behind', () => {
  const starX = 10 // parsecs from the Sun
  const offset = new Vector3()

  toStarLayerOffset([10 * KM_PER_PARSEC, 0, 0], offset)
  expect(starX + offset.x).toBeCloseTo(0, 9)

  toStarLayerOffset([50 * KM_PER_PARSEC, 0, 0], offset)
  expect(starX + offset.x).toBeCloseTo(-40, 9)
})

test('the star layer keeps x, y and z apart', () => {
  const ship: Position = [1 * KM_PER_PARSEC, 2 * KM_PER_PARSEC, 3 * KM_PER_PARSEC]
  expect(toStarLayerOffset(ship, new Vector3()).toArray()).toEqual([-1, -2, -3])
})

test('the stars stay still on a trip from Earth to Mars', () => {
  const nearestStar = 1.2957567 // parsecs, from stars.bin
  const atEarth = toStarLayerOffset(EARTH, new Vector3())
  const atMars = toStarLayerOffset(MARS, new Vector3())

  const shiftDegrees = (atEarth.distanceTo(atMars) / nearestStar) * (180 / Math.PI)
  expect(shiftDegrees).toBeGreaterThan(0)
  expect(shiftDegrees).toBeLessThan(0.001)
})

test('one parsec is 3.26 light years', () => {
  const KM_PER_LIGHT_YEAR = 299_792.458 * 86_400 * 365.25
  expect(KM_PER_PARSEC / KM_PER_LIGHT_YEAR).toBeCloseTo(3.26156, 5)
})

test('the answer goes into the vector passed in, so no new one is made every frame', () => {
  const out = new Vector3()
  expect(toSolarSystemLayer(MOON, EARTH, out)).toBe(out)
  expect(toStarLayerOffset(EARTH, out)).toBe(out)
})
