import type { ChangeEvent } from 'react'
import { useDisplayStore } from '../scene/displayStore'
import { CONSTELLATIONS } from '../world/constellations'
import { faceConstellation } from './faceConstellation'
import styles from './StarMap.module.css'

const BY_NAME = [...CONSTELLATIONS].sort((a, b) => a.name.localeCompare(b.name))

// Show all constellations, none, or just one. Choosing one also turns the ship to face it.
export default function ConstellationPicker() {
  const shown = useDisplayStore((state) => state.constellations)

  const choose = (event: ChangeEvent<HTMLSelectElement>) => {
    const choice = event.target.value
    event.target.blur() // give the keyboard back to the ship
    if (choice === 'all' || choice === 'none') useDisplayStore.setState({ constellations: choice })
    else void faceConstellation(choice)
  }

  return (
    <label>
      <span className={styles.label}>Constellation</span>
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
