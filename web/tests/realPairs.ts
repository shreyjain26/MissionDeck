import { DESTINATIONS, type Destination } from '../src/world/destinations'

/**
 * Trips to check: every pair in our solar system, every pair inside one other star system,
 * and Earth to and from everywhere. (All 5,550 pairs would take too long.)
 */
export function realPairs(): [Destination, Destination][] {
  const home = (place: Destination) => ['body', 'site'].includes(place.kind)
  return DESTINATIONS.flatMap((from) =>
    DESTINATIONS.filter(
      (to) =>
        to !== from &&
        ((home(from) && home(to)) ||
          from.group === to.group ||
          from.id === 'earth' ||
          to.id === 'earth'),
    ).map((to): [Destination, Destination] => [from, to]),
  )
}
