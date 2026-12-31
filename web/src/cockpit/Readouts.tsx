import { useEffect, useState } from 'react'
import { hazardsNear } from '../ship/hazards'
import type { Manoeuvre } from '../ship/manoeuvres'
import { nearestHazard } from '../ship/safety'
import { type Mode, useShipStore } from '../ship/shipStore'
import { distanceBetween } from '../world/vec'
import { formatDistance, formatSpeed } from './format'
import styles from './Readouts.module.css'

const UPDATE_MS = 200 // 5 times a second is enough to read, and far cheaper than every frame

const MODES: Record<Mode, string> = {
  free: 'Manual',
  autopilot: 'Autopilot',
  rebound: 'Safety',
}

const AT_A_BODY: Record<Manoeuvre, string> = {
  orbit: 'Orbit',
  approach: 'Close orbit',
  'fly-by': 'Orbit',
  rendezvous: 'Hold',
}

/** The place the ship is flying to or circling, or else whatever is closest. */
function distanceToTarget(): [name: string, distance: string] {
  const { positionKm, trip, orbiting } = useShipStore.getState()
  const target = trip?.destination ?? orbiting
  if (target?.kind === 'constellation') return [target.name, 'Turning'] // not a place to reach
  if (target) {
    const { name, radiusKm, lookAtKm, arrivalKm } = target
    const km =
      radiusKm === null
        ? distanceBetween(positionKm, arrivalKm)
        : distanceBetween(positionKm, lookAtKm) - radiusKm
    return [name, formatDistance(km)]
  }
  const { name, centreKm, radiusKm } = nearestHazard(positionKm, hazardsNear(positionKm))
  return [
    name === 'star' ? 'nearest star' : name,
    formatDistance(distanceBetween(positionKm, centreKm) - radiusKm),
  ]
}

function readings() {
  const { mode, orbiting, manoeuvre, live } = useShipStore.getState()
  const [target, distance] = distanceToTarget()
  return {
    mode: mode === 'free' && orbiting ? AT_A_BODY[manoeuvre] : MODES[mode],
    // Inside a wormhole the ship itself is slow: space is what's folded.
    speed: live.wormhole > 0 ? 'Folded space' : formatSpeed(live.speedKmS),
    target,
    distance,
  }
}

// The instruments: what the ship is doing, how fast, and how far from where.
export default function Readouts() {
  const [now, setNow] = useState(readings)

  useEffect(() => {
    const timer = setInterval(() => setNow(readings()), UPDATE_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <dl className={styles.readouts}>
      <div>
        <dt>Mode</dt>
        <dd>{now.mode}</dd>
      </div>
      <div>
        <dt>Velocity</dt>
        <dd>{now.speed}</dd>
      </div>
      <div>
        <dt>Range · {now.target}</dt>
        <dd>{now.distance}</dd>
      </div>
    </dl>
  )
}
