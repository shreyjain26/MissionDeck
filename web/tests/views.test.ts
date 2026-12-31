import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { BODIES, getBody } from '../src/world/bodies'
import { KM_PER_PARSEC } from '../src/world/coords'
import { SITES } from '../src/world/sites'
import { VIEWS, viewOfSite, viewOfStar } from '../src/world/views'

const allViews = [...VIEWS, ...SITES.map(viewOfSite)]

test.each(allViews)('$name: the ship is outside every body', ({ positionKm }) => {
  const ship = new Vector3(...positionKm)
  for (const body of BODIES) {
    expect(ship.distanceTo(new Vector3(...body.positionKm))).toBeGreaterThan(body.radiusKm * 1.1)
  }
})

test('a landing site is seen from 900 km up', () => {
  const moon = getBody('moon')
  const ship = new Vector3(...viewOfSite(SITES[0]).positionKm)
  expect(ship.distanceTo(new Vector3(...moon.positionKm)) - moon.radiusKm).toBeCloseTo(900, 3)
})

test('the far Orion view really is 50 parsecs from the Sun', () => {
  const far = VIEWS.find((view) => view.name.includes('50 parsecs'))!
  expect(new Vector3(...far.positionKm).length() / KM_PER_PARSEC).toBeCloseTo(50)
})

test('a star is seen from 5 of its own radii away, on our side of it', () => {
  const stars = {
    positions: new Float32Array([0, 100, 0]),
    radiiKm: new Float32Array([1e8]),
    absoluteMagnitudes: new Float32Array(1),
    colors: new Float32Array(3),
  }
  const { positionKm, lookAtKm } = viewOfStar(stars, 0, 'Test star')
  expect((lookAtKm[1] - positionKm[1]) / 1e8).toBeCloseTo(5)
})
