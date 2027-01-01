import { useEffect, useState } from 'react'
import { type ShipState, useShipStore } from '../ship/shipStore'
import Captions from './Captions'
import styles from './Hud.module.css'
import Icon from './Icon'

const UPDATE_MS = 200

function describe({ mode, trip, orbiting, manoeuvre, warning, live }: ShipState): string {
  if (mode === 'rebound') return 'Moving to safety'
  if (warning) return 'Too close'
  if (live.wormhole > 0) return 'Wormhole'
  if (trip) return trip.path.length < 1 ? 'Turning' : live.warp > 0.5 ? 'Top speed' : 'En route'
  if (!orbiting) return 'Manual flight'
  return manoeuvre === 'rendezvous' || orbiting.kind === 'site' ? 'Holding position' : 'Orbit stable'
}

// The name of the target below the compass, and what the ship is doing, at the top right.
export default function FlightStatus() {
  const trip = useShipStore((state) => state.trip)
  const orbiting = useShipStore((state) => state.orbiting)
  const skipTrip = useShipStore((state) => state.skipTrip)
  const takeControl = useShipStore((state) => state.takeControl)
  const [doing, setDoing] = useState(() => describe(useShipStore.getState()))

  // The wormhole and the speed change without telling the panels, so look now and then.
  useEffect(() => {
    const update = () => setDoing(describe(useShipStore.getState()))
    const timer = setInterval(update, UPDATE_MS)
    const stopFollowing = useShipStore.subscribe(update)
    return () => {
      clearInterval(timer)
      stopFollowing()
    }
  }, [])

  const target = trip?.destination ?? orbiting
  return (
    <>
      <div className={styles.name}>
        {target && <strong>{target.name}</strong>}
        {orbiting?.fact && <p>{orbiting.fact}</p>}
        {trip && (
          <div className={styles.buttons}>
            <button type="button" onClick={skipTrip}>
              Skip
            </button>
            <button type="button" onClick={takeControl}>
              Stop
            </button>
          </div>
        )}
        <Captions />
      </div>
      <p className={styles.badge} role="status">
        <Icon name="orbit" /> {doing}
      </p>
    </>
  )
}
