import data from '../../../data/out/routes.json'
import type { Destination as Route } from '../api/types'
import type { Position } from './coords'

export type Destination = {
  id: string
  kind: 'body' | 'site' | 'star' | 'exoplanet' | 'viewpoint' | 'constellation'
  group: string // its heading in the menu, such as 'Solar system'
  name: string
  fact: string | null
  arrivalKm: Position // where the trip ends
  lookAtKm: Position // what the ship faces there: the centre of the body, or a point in the sky
  radiusKm: number | null // the size of that body, or null for open sky
  constellation: string | null // show only this one on arrival
  normally?: Destination // for a manoeuvre around a body: the same place with its usual orbit
}

/** The pipeline and the API send the same fields. */
export function toDestination(route: Route): Destination {
  return {
    id: route.id,
    kind: route.kind,
    group: route.group,
    name: route.name,
    fact: route.fact,
    arrivalKm: route.arrival_km,
    lookAtKm: route.look_at_km,
    radiusKm: route.radius_km,
    constellation: route.constellation,
  }
}

// Built into the app, so the ship can fly even when the API is offline.
export const DESTINATIONS: Destination[] = (data as unknown as Route[]).map(toDestination)

export function getDestination(id: string): Destination {
  return DESTINATIONS.find((destination) => destination.id === id)!
}
