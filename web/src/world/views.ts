import type { Vector3 } from 'three'
import { type BodyId, getBody } from './bodies'
import { KM_PER_PARSEC, type Position } from './coords'
import { upFrom } from './globe'
import type { Site } from './sites'
import type { StarData } from './stars'

export type View = {
  name: string
  positionKm: Position // where the ship is
  lookAtKm: Position // what it faces
  targetRadiusKm: number | null // the size of that body, or null for open sky
}

const TOWARDS_ORION: Position = [0.1, 0.99, -0.02] // Orion's belt
const orion = TOWARDS_ORION.map((part) => part * 200 * KM_PER_PARSEC) as [number, number, number]
const earth = getBody('earth')

function above(centre: Position, up: Vector3, distanceKm: number): Position {
  return [
    centre[0] + up.x * distanceKm,
    centre[1] + up.y * distanceKm,
    centre[2] + up.z * distanceKm,
  ]
}

/** Looks down at a body from above a latitude and longitude. */
function viewOfBody(id: BodyId, lat: number, lon: number, distanceInRadii: number): View {
  const body = getBody(id)
  return {
    name: body.name,
    positionKm: above(body.positionKm, upFrom(body, lat, lon), body.radiusKm * distanceInRadii),
    lookAtKm: body.positionKm,
    targetRadiusKm: body.radiusKm,
  }
}

/** Looks straight down at a landing site from 900 km up. */
export function viewOfSite(site: Site): View {
  const moon = getBody('moon')
  return { ...viewOfBody('moon', site.lat, site.lon, 1 + 900 / moon.radiusKm), name: site.mission }
}

/** Looks at a star from close enough to see it as a sphere. */
export function viewOfStar(stars: StarData, star: number, name: string): View {
  const [x, y, z] = stars.positions.subarray(star * 3, star * 3 + 3)
  const centre: Position = [x * KM_PER_PARSEC, y * KM_PER_PARSEC, z * KM_PER_PARSEC]
  const radiusKm = stars.radiiKm[star]
  return {
    name,
    // On the Sun's side of the star, so the sky behind it is the one we know.
    positionKm: shortOf(centre, radiusKm * 5),
    lookAtKm: centre,
    targetRadiusKm: radiusKm,
  }
}

/** The point `distanceKm` short of a target, on the straight line from the Sun. */
function shortOf(target: Position, distanceKm: number): Position {
  const scale = 1 - distanceKm / Math.hypot(...target)
  return [target[0] * scale, target[1] * scale, target[2] * scale]
}

// Places to look at until there are real flight controls (Phase 3).
export const VIEWS: View[] = [
  viewOfBody('earth', 18, -88, 3.6),
  viewOfBody('moon', 8, 38, 3.6), // half in sunlight: it was early morning at the landing site
  viewOfBody('mars', 5, -50, 3.6),
  viewOfBody('sun', 0, 0, 5),
  {
    name: 'Orion',
    positionKm: [earth.positionKm[0], earth.positionKm[1] + 30_000, earth.positionKm[2]],
    lookAtKm: orion,
    targetRadiusKm: null,
  },
  {
    name: 'Orion from 50 parsecs away',
    positionKm: [0, 0, 50 * KM_PER_PARSEC],
    lookAtKm: orion,
    targetRadiusKm: null,
  },
]
