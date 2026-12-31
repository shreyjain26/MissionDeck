import { type ChangeEvent, useEffect, useMemo, useState } from 'react'
import { fetchDestinations } from '../api/client'
import { useDisplayStore } from '../scene/displayStore'
import { useShipStore } from '../ship/shipStore'
import { DESTINATIONS, type Destination, toDestination } from '../world/destinations'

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

// Everywhere the autopilot can go: planets, landing sites, stars and other star systems.
export default function DestinationMenu() {
  const destinations = useDestinations()
  const flyTo = useShipStore((state) => state.flyTo)
  const groups = useMemo(() => [...new Set(destinations.map(({ group }) => group))], [destinations])

  const choose = (event: ChangeEvent<HTMLSelectElement>) => {
    const destination = destinations.find(({ id }) => id === event.target.value)
    event.target.blur() // give the keyboard back to the ship
    if (!destination) return
    const { constellation } = destination
    if (constellation) useDisplayStore.setState({ constellations: constellation })
    flyTo(destination)
  }

  return (
    <label>
      Fly to{' '}
      {/* Always shows "Choose…", so the same place can be picked twice in a row. */}
      <select value="" onChange={choose}>
        <option value="">Choose…</option>
        {groups.map((group) => (
          <optgroup key={group} label={group}>
            {destinations
              .filter((destination) => destination.group === group)
              .map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}
