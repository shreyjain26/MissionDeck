import { useState } from 'react'
import type { Manoeuvre } from '../ship/manoeuvres'
import { useShipStore } from '../ship/shipStore'
import Controls from './Controls'
import styles from './Dashboard.module.css'
import Icon from './Icon'
import Readouts from './Readouts'

const MANOEUVRES: { how: Manoeuvre; name: string; title: string }[] = [
  { how: 'orbit', name: 'Orbit', title: 'Circle at the normal height' },
  { how: 'approach', name: 'Approach', title: 'Go as close as is safe' },
  { how: 'fly-by', name: 'Fly-by', title: 'Rush past, and out on the far side' },
  { how: 'rendezvous', name: 'Rendezvous', title: 'Hold still above this spot' },
]

// The instruments along the bottom of the window, and the switch for the cabin lights.
export default function Dashboard() {
  const [flying, setFlying] = useState(false)
  const orbiting = useShipStore((state) => state.orbiting)
  const mode = useShipStore((state) => state.mode)
  const manoeuvre = useShipStore((state) => state.manoeuvre)
  const doManoeuvre = useShipStore((state) => state.doManoeuvre)
  const lights = useShipStore((state) => state.cabinLights)
  const toggleLights = useShipStore((state) => state.toggleCabinLights)

  return (
    <div className={styles.dashboard}>
      {flying && <Controls />}
      <div className={styles.bar}>
        <svg viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 9Q500 -7 1000 9L985 72Q500 60 15 72Z" />
        </svg>
        <Readouts />
        <button
          type="button"
          className={styles.fly}
          aria-label="Flight controls"
          aria-expanded={flying}
          title="Show the buttons for flying by hand"
          onClick={() => setFlying(!flying)}
        >
          <Icon name="navigation" solid />
        </button>
        <div className={styles.manoeuvres} role="group" aria-label="Manoeuvres">
          {MANOEUVRES.map(({ how, name, title }) => (
            <button
              key={how}
              type="button"
              title={title}
              disabled={!orbiting || mode !== 'free'}
              aria-pressed={orbiting !== null && manoeuvre === how}
              onClick={() => doManoeuvre(how)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        className={styles.lights}
        aria-pressed={lights}
        title="Cabin lights (L)"
        onClick={toggleLights}
      >
        <span className={styles.lamp} />
        Cabin lights
      </button>
    </div>
  )
}
