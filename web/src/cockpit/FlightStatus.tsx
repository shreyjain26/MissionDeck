import { useEffect, useState } from 'react'
import { hazardsNear } from '../ship/hazards'
import { nearestHazard } from '../ship/safety'
import { useShipStore } from '../ship/shipStore'
import { distanceBetween } from '../world/vec'
import { formatDistance, formatSpeed } from './format'
import styles from './FlightStatus.module.css'

const UPDATE_MS = 200 // 5 times a second is enough to read, and far cheaper than every frame

function readings() {
  const { positionKm, live } = useShipStore.getState()
  const nearest = nearestHazard(positionKm, hazardsNear(positionKm))
  const height = distanceBetween(positionKm, nearest.centreKm) - nearest.radiusKm
  const place = nearest.name === 'star' ? 'the nearest star' : nearest.name
  return `${formatSpeed(live.speedKmS)} · ${formatDistance(height)} from ${place}`
}

export default function FlightStatus() {
  const trip = useShipStore((state) => state.trip)
  const mode = useShipStore((state) => state.mode)
  const orbiting = useShipStore((state) => state.orbiting)
  const skipTrip = useShipStore((state) => state.skipTrip)
  const takeControl = useShipStore((state) => state.takeControl)
  const [text, setText] = useState(readings)

  useEffect(() => {
    const timer = setInterval(() => setText(readings()), UPDATE_MS)
    return () => clearInterval(timer)
  }, [])

  let doing = 'Flying free'
  if (mode === 'rebound') doing = 'Moving to a safe distance'
  else if (trip) doing = `Flying to ${trip.destination.name}`
  else if (orbiting) doing = `At ${orbiting.name}`

  return (
    <div className={styles.status}>
      <strong>{doing}</strong>
      <span>{text}</span>
      {orbiting?.fact && !trip && <p className={styles.fact}>{orbiting.fact}</p>}
      {trip && (
        <button type="button" onClick={skipTrip}>
          Skip
        </button>
      )}
      {(trip || orbiting) && (
        <button type="button" onClick={takeControl}>
          {trip ? 'Stop' : 'Fly free'}
        </button>
      )}
    </div>
  )
}
