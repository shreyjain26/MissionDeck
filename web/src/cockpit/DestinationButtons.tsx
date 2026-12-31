import { useDisplayStore } from '../scene/displayStore'
import { useShipStore } from '../ship/shipStore'
import { DESTINATIONS, type Destination } from '../world/destinations'

// Landing sites have their own beacons on the Moon.
const BUTTONS = DESTINATIONS.filter((destination) => destination.kind !== 'site')

export default function DestinationButtons() {
  const flyTo = useShipStore((state) => state.flyTo)

  const go = (destination: Destination) => {
    const { constellation } = destination
    if (constellation) useDisplayStore.setState({ constellations: constellation })
    flyTo(destination)
  }
  return BUTTONS.map((destination) => (
    <button key={destination.id} type="button" onClick={() => go(destination)}>
      {destination.name}
    </button>
  ))
}
