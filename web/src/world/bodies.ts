import data from '../../../data/out/bodies.json'
import type { Position } from './coords'

export type BodyId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'

/** Any ball the ship can visit or bump into: a planet, a moon or the Sun. */
export type World = {
  id: string
  name: string
  radiusKm: number
  positionKm: Position
}

export type BodyData = World & {
  id: BodyId
  rotationHours: number // negative for Venus and Uranus, which spin backwards
  pole: Position // direction of the north pole
  primeMeridian: Position // direction of latitude 0, longitude 0
}

// The file is tiny, so it is built into the app instead of being fetched.
export const BODIES: BodyData[] = data.bodies.map((body) => ({
  id: body.id as BodyId,
  name: body.name,
  radiusKm: body.radius_km,
  positionKm: body.position_km as [number, number, number],
  rotationHours: body.rotation_hours,
  pole: body.pole as [number, number, number],
  primeMeridian: body.prime_meridian as [number, number, number],
}))

export function getBody(id: BodyId): BodyData {
  return BODIES.find((body) => body.id === id)!
}
