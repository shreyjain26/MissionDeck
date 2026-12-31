import data from '../../../data/out/systems.json'
import type { World } from './bodies'
import { KM_PER_PARSEC, type Position } from './coords'
import { distanceBetween } from './vec'

// Real planets around other stars. Their sizes and distances are measured, but nobody has
// seen them up close, so how they look is a guess (see pipeline/systems.py).

export type Look =
  | 'lava'
  | 'rock'
  | 'ocean'
  | 'ice'
  | 'haze'
  | 'giant'
  | 'hot-giant'
  | 'blue-giant'

export type Exoplanet = World & { look: Look }

/** A star and its planets. */
export type StarSystem = World & {
  star: number // its index in stars.bin
  planets: Exoplanet[]
}

export const SYSTEMS: StarSystem[] = data.map((system) => ({
  id: system.id,
  name: system.name,
  radiusKm: system.radius_km,
  star: system.star,
  positionKm: system.position_km as [number, number, number],
  planets: system.planets.map((planet) => ({
    id: planet.id,
    name: planet.name,
    radiusKm: planet.radius_km,
    positionKm: planet.position_km as [number, number, number],
    look: planet.look as Look,
  })),
}))

export const EXOPLANETS: Exoplanet[] = SYSTEMS.flatMap((system) => system.planets)

// The widest system here is about a thousand times smaller than this.
const NEARBY_KM = 0.3 * KM_PER_PARSEC

/** The star system the ship is in, or null. */
export function systemAt(shipKm: Position): StarSystem | null {
  for (const system of SYSTEMS) {
    if (distanceBetween(system.positionKm, shipKm) < NEARBY_KM) return system
  }
  return null
}
