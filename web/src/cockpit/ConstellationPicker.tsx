import type { ChangeEvent } from 'react'
import { useDisplayStore } from '../scene/displayStore'
import { hazardsNear } from '../ship/hazards'
import { useShipStore } from '../ship/shipStore'
import { CONSTELLATIONS } from '../world/constellations'
import { loadStars } from '../world/stars'
import { constellationDestination } from '../world/targets'

const BY_NAME = [...CONSTELLATIONS].sort((a, b) => a.name.localeCompare(b.name))

// Show all constellations, none, or just one. Choosing one also turns the ship to face it.
export default function ConstellationPicker() {
  const shown = useDisplayStore((state) => state.constellations)

  const choose = async (event: ChangeEvent<HTMLSelectElement>) => {
    const choice = event.target.value
    event.target.blur() // give the keyboard back to the ship
    useDisplayStore.setState({ constellations: choice })

    const constellation = CONSTELLATIONS.find(({ id }) => id === choice)
    if (!constellation) return
    const stars = await loadStars()
    const { positionKm, flyTo } = useShipStore.getState()
    flyTo(constellationDestination(constellation, stars, positionKm, hazardsNear(positionKm)))
  }

  return (
    <label>
      Constellation{' '}
      <select value={shown} onChange={choose}>
        <option value="all">All</option>
        <option value="none">None</option>
        <optgroup label="Only one">
          {BY_NAME.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  )
}
