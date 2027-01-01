import { useShipStore } from '../ship/shipStore'
import { missionAt } from './missions'
import { openMission } from './player'

/** Gets the recording ready on arrival at a landing site. Returns a function that stops this. */
export function startArrivals(): () => void {
  return useShipStore.subscribe(({ arrived }, before) => {
    if (arrived === before.arrived) return
    const mission = missionAt(arrived?.id)
    if (mission) openMission(mission)
  })
}
