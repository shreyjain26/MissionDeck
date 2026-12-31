import type { MutablePosition } from '../world/coords'
import { copyInto, distanceBetween } from '../world/vec'
import { stepTrip } from './autopilot'
import { stepFree, stepOrbit } from './flight'
import { hazardsNear } from './hazards'
import { pointer, wantsControl } from './input'
import { type Hazard, keepOutside, nearestHazard, stepRebound, zoneOf } from './safety'
import { type ShipState, keepLean, useShipStore } from './shipStore'

const LONGEST_STEP = 0.1 // seconds: after a pause, such as a hidden tab, don't leap ahead
const SHAKE_FADE = 3 // per second
const before: MutablePosition = [0, 0, 0]

/** Moves the ship by one frame. Every way of flying passes the safety check here. */
export function stepShip(seconds: number, radiansPerPixel: number, reducedMotion: boolean): void {
  const delta = Math.min(seconds, LONGEST_STEP)
  const ship = useShipStore.getState()
  const set = useShipStore.setState

  copyInto(before, ship.positionKm)

  // Any flight key takes over from the autopilot, and leaves an orbit.
  if ((ship.trip || ship.orbiting) && wantsControl()) ship.takeControl()

  // takeControl may have changed the mode, so ask again.
  const { mode, trip, rebound, orbiting, manoeuvre } = useShipStore.getState()
  if (mode === 'rebound' && rebound) {
    rebound.secondsIn += delta
    ship.live.shake = reducedMotion ? 0 : Math.exp(-SHAKE_FADE * rebound.secondsIn)
    if (stepRebound(ship.positionKm, rebound, delta)) {
      ship.live.shake = 0
      set({ mode: 'free', rebound: null })
    }
  } else if (mode === 'autopilot' && trip) {
    const arrived = stepTrip(ship, trip, delta)
    if (reducedMotion) ship.live.roll = 0
    // The path was planned around everything, so this should never happen.
    const hit = keepOutside(ship.positionKm, hazardsNear(ship.positionKm))
    if (hit) startRebound(ship, hit)
    else if (arrived) arrive(ship)
  } else {
    const hazards = hazardsNear(ship.positionKm)
    const hit =
      orbiting && orbiting.radiusKm !== null
        ? stepOrbit(
            ship,
            orbiting.lookAtKm,
            orbiting.radiusKm,
            hazards,
            delta,
            radiansPerPixel,
            // Hover above a landing site, and hold still in a rendezvous.
            orbiting.kind !== 'site' && manoeuvre !== 'rendezvous' && !reducedMotion,
          )
        : stepFree(ship, hazards, delta, radiansPerPixel)
    if (hit) startRebound(ship, hit)
  }
  pointer.dragX = 0
  pointer.dragY = 0
  if (delta > 0) ship.live.speedKmS = distanceBetween(before, ship.positionKm) / delta

  const nearest = nearestHazard(ship.positionKm, hazardsNear(ship.positionKm))
  const warning = zoneOf(ship.positionKm, nearest) === 'clear' ? null : nearest.name
  if (warning !== ship.warning) set({ warning })
}

function startRebound(ship: ShipState, hazard: Hazard): void {
  ship.velocityKmS.fill(0)
  ship.spin.set(0, 0, 0)
  ship.live.warp = 0
  ship.live.wormhole = 0
  keepLean(ship)
  pointer.zoom = 0
  useShipStore.setState({
    mode: 'rebound',
    rebound: { hazard, secondsIn: 0 },
    trip: null,
    orbiting: null,
    arrived: null,
  })
}

function arrive(ship: ShipState): void {
  const { destination } = ship.trip!
  pointer.zoom = 0
  useShipStore.setState({
    mode: 'free',
    trip: null,
    orbiting: destination.radiusKm === null ? null : destination,
    arrived: destination,
  })
}
