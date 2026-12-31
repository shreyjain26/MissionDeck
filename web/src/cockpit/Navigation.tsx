import { useState } from 'react'
import Destinations from './Destinations'
import styles from './Navigation.module.css'
import StarMap from './StarMap'

// Where to go: the list of destinations with a small star map, or only a large star map.
export default function Navigation() {
  const [showing, setShowing] = useState<'list' | 'map'>('list')
  return (
    <div className={styles.navigation} data-showing={showing}>
      {showing === 'list' && (
        <section className={styles.list} aria-label="Destinations">
          <Destinations />
        </section>
      )}
      <section className={styles.map} aria-label="Star map">
        <StarMap />
      </section>
      <div className={styles.tabs}>
        <button
          type="button"
          aria-label="Show destinations"
          aria-pressed={showing === 'list'}
          onClick={() => setShowing('list')}
        >
          Dest
        </button>
        <button
          type="button"
          aria-label="Show only the star map"
          aria-pressed={showing === 'map'}
          onClick={() => setShowing('map')}
        >
          Map
        </button>
      </div>
    </div>
  )
}
