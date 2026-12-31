import { useDisplayStore } from '../scene/displayStore'
import { hazardsNear } from '../ship/hazards'
import { useShipStore } from '../ship/shipStore'
import { CONSTELLATIONS } from '../world/constellations'
import { loadStars } from '../world/stars'
import { constellationDestination } from '../world/targets'
import { uncoverView } from './panelStore'

/** Shows only this constellation, and turns the ship to face it. */
export async function faceConstellation(id: string): Promise<void> {
  useDisplayStore.setState({ constellations: id })
  const constellation = CONSTELLATIONS.find((one) => one.id === id)
  if (!constellation) return
  uncoverView()
  const stars = await loadStars()
  const { positionKm, flyTo } = useShipStore.getState()
  flyTo(constellationDestination(constellation, stars, positionKm, hazardsNear(positionKm)))
}
