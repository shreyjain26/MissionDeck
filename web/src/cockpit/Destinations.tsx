import { useEffect, useMemo, useState } from 'react'
import { fetchDestinations } from '../api/client'
import { useDisplayStore } from '../scene/displayStore'
import { useShipStore } from '../ship/shipStore'
import { CONSTELLATIONS } from '../world/constellations'
import { DESTINATIONS, type Destination, toDestination } from '../world/destinations'
import styles from './Destinations.module.css'
import { faceConstellation } from './faceConstellation'
import { uncoverView } from './panelStore'

const FIRST = ['Solar system', 'Apollo landing sites', 'Constellations', 'Stars']
const OPEN_AT_START = FIRST.slice(0, 2)

type Place = { id: string; name: string; go: () => void }

/** The list from the API. Until it answers, or without it, the list built into the app. */
function useDestinations(): Destination[] {
  const [destinations, setDestinations] = useState(DESTINATIONS)
  useEffect(() => {
    fetchDestinations()
      .then((routes) => setDestinations(routes.map(toDestination)))
      .catch(() => {}) // the built-in list is fine
  }, [])
  return destinations
}

function travelTo(destination: Destination) {
  const { constellation } = destination
  if (constellation) useDisplayStore.setState({ constellations: constellation })
  useShipStore.getState().flyTo(destination)
  uncoverView()
}

/** Every place under its heading, with the most important headings first. */
function groupPlaces(destinations: Destination[]): [string, Place[]][] {
  const groups = new Map<string, Place[]>()
  for (const destination of destinations) {
    const { id, name, group } = destination
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group)!.push({ id, name, go: () => travelTo(destination) })
  }
  const constellations = CONSTELLATIONS.map(({ id, name }) => ({
    id: `constellation-${id}`,
    name,
    go: () => void faceConstellation(id),
  }))
  groups.set('Constellations', constellations.sort((a, b) => a.name.localeCompare(b.name)))
  const rank = (group: string) => (FIRST.includes(group) ? FIRST.indexOf(group) : FIRST.length)
  return [...groups].sort(([a], [b]) => rank(a) - rank(b))
}

// Everywhere the ship can go. Choosing a place starts the autopilot, and choosing a
// constellation turns the ship towards it.
export default function Destinations() {
  const destinations = useDestinations()
  const groups = useMemo(() => groupPlaces(destinations), [destinations])
  const [words, setWords] = useState('')
  const target = useShipStore((state) => (state.trip?.destination ?? state.orbiting)?.id)
  const shown = useDisplayStore((state) => state.constellations)

  const wanted = words.trim().toLowerCase()
  const found = groups
    .map(([group, places]): [string, Place[]] => [
      group,
      group.toLowerCase().includes(wanted)
        ? places
        : places.filter(({ name }) => name.toLowerCase().includes(wanted)),
    ])
    .filter(([, places]) => places.length > 0)

  return (
    <>
      <input
        className={styles.find}
        type="search"
        aria-label="Find a place"
        placeholder="Find a place"
        value={words}
        onChange={(event) => setWords(event.target.value)}
      />
      {found.length === 0 && <p role="status">No place called “{words.trim()}”.</p>}
      {found.map(([group, places]) => (
        // The key makes every heading open during a search, and go back to normal after it.
        <details
          key={`${group}-${wanted !== ''}`}
          open={wanted !== '' || OPEN_AT_START.includes(group)}
        >
          <summary className={styles.group}>{group}</summary>
          <ul className={styles.places}>
            {places.map(({ id, name, go }) => (
              <li key={id}>
                <button
                  type="button"
                  aria-current={id === target || id === `constellation-${shown}` || undefined}
                  onClick={go}
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </>
  )
}
