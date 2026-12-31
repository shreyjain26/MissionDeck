import data from '../../../data/out/routes.json'
import type { Position } from './coords'

export type Destination = {
  id: string
  kind: 'body' | 'site' | 'star' | 'viewpoint' | 'constellation'
  name: string
  arrivalKm: Position // where the trip ends
  lookAtKm: Position // what the ship faces there: the centre of the body, or a point in the sky
  radiusKm: number | null // the size of that body, or null for open sky
  constellation: string | null // show only this one on arrival
}

export const DESTINATIONS: Destination[] = data.map((route) => ({
  id: route.id,
  kind: route.kind as Destination['kind'],
  name: route.name,
  arrivalKm: route.arrival_km as [number, number, number],
  lookAtKm: route.look_at_km as [number, number, number],
  radiusKm: route.radius_km,
  constellation: route.constellation,
}))

export function getDestination(id: string): Destination {
  return DESTINATIONS.find((destination) => destination.id === id)!
}
