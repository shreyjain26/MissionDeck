import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { getBody } from '../src/world/bodies'
import { latLonToVector3, upFrom } from '../src/world/globe'

const expectNear = (a: Vector3, b: Vector3) => expect(a.distanceTo(b)).toBeLessThan(1e-6)
const towards = (from: Vector3, to: Vector3) => to.clone().sub(from).normalize()
const place = (id: 'sun' | 'earth' | 'moon') => new Vector3(...getBody(id).positionKm)

test('puts latitude and longitude where Three.js draws them on a map', () => {
  expectNear(latLonToVector3(0, 0, 2), new Vector3(2, 0, 0)) // the middle of the map
  expectNear(latLonToVector3(90, 0, 2), new Vector3(0, 2, 0)) // the north pole
  expectNear(latLonToVector3(0, 90, 2), new Vector3(0, 0, -2)) // a quarter turn east
})

test('the poles and the zero meridian point where the data says', () => {
  const earth = getBody('earth')
  expectNear(upFrom(earth, 90, 0), new Vector3(...earth.pole))
  expectNear(upFrom(earth, 0, 0), new Vector3(...earth.primeMeridian))
})

test('the Sun was 10.8 degrees up when Apollo 11 landed', () => {
  const up = upFrom(getBody('moon'), 0.67416, 23.47314)
  const height = 90 - (up.angleTo(towards(place('moon'), place('sun'))) * 180) / Math.PI
  expect(Math.abs(height - 10.8)).toBeLessThan(0.3)
})

test('it was daytime in Houston and the middle of the night in Mumbai', () => {
  const sunlight = towards(place('earth'), place('sun'))
  expect(upFrom(getBody('earth'), 29.76, -95.37).dot(sunlight)).toBeGreaterThan(0.5)
  expect(upFrom(getBody('earth'), 19.08, 72.88).dot(sunlight)).toBeLessThan(0)
})
