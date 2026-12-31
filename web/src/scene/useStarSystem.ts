import { useFrame } from '@react-three/fiber'
import { useState } from 'react'
import { useShipStore } from '../ship/shipStore'
import { type StarSystem, systemAt } from '../world/systems'

/** The star system the ship is in, or is flying to. React only hears about it when it changes. */
export function useStarSystem(): StarSystem | null {
  const [system, setSystem] = useState<StarSystem | null>(null)
  useFrame(() => {
    const { positionKm, trip } = useShipStore.getState()
    const now = (trip && systemAt(trip.destination.lookAtKm)) ?? systemAt(positionKm)
    if (now !== system) setSystem(now)
  })
  return system
}
