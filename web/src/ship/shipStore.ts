import { create } from 'zustand'
import type { Position } from '../world/coords'
import { VIEWS, type View } from '../world/views'
import { changeAltitude, orbitAround } from './orbit'

type ShipState = {
  positionKm: Position // the ship's one true position, measured from the Sun
  lookAtKm: Position // what the ship is facing
  targetRadiusKm: number | null // set when it faces a body; null when it faces open sky
  jumpTo: (view: View) => void
  orbit: (east: number, north: number) => void
  changeAltitude: (factor: number) => void
}

// The only place that knows where the ship is. Phase 3 adds speed and flight modes.
export const useShipStore = create<ShipState>((set) => ({
  positionKm: VIEWS[0].positionKm,
  lookAtKm: VIEWS[0].lookAtKm,
  targetRadiusKm: VIEWS[0].targetRadiusKm,
  jumpTo: ({ positionKm, lookAtKm, targetRadiusKm }) =>
    set({ positionKm, lookAtKm, targetRadiusKm }),
  orbit: (east, north) =>
    set((ship) => ({ positionKm: orbitAround(ship.positionKm, ship.lookAtKm, east, north) })),
  changeAltitude: (factor) =>
    set((ship) =>
      ship.targetRadiusKm === null
        ? ship
        : {
            positionKm: changeAltitude(
              ship.positionKm,
              ship.lookAtKm,
              ship.targetRadiusKm,
              factor,
            ),
          },
    ),
}))
