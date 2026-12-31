import { Quaternion, Vector3 } from 'three'
import { create } from 'zustand'
import type { MutablePosition } from '../world/coords'
import { type Destination, getDestination } from '../world/destinations'
import { type Trip, planTrip } from './autopilot'
import { directionTo, faceDirection } from './facing'
import { hazardsAlong } from './hazards'
import { type Manoeuvre, manoeuvreTo } from './manoeuvres'
import type { Rebound } from './safety'

export type Mode = 'free' | 'autopilot' | 'rebound'

export type ShipState = {
  // These change every frame, in place, so moving creates no garbage and redraws no panels.
  // Read them with useShipStore.getState(). Only stepShip.ts writes to them.
  positionKm: MutablePosition // the ship's one true position, measured from the Sun
  velocityKmS: MutablePosition
  orientation: Quaternion
  spin: Vector3 // how fast it is turning: pitch, yaw, roll, in radians per second
  live: {
    warp: number // 0 to 1
    wormhole: number // 0 outside, up to 1 going in, 1 inside, up to 2 coming out
    shake: number // 0 to 1
    roll: number // radians the view leans during a trip
    speedKmS: number
  }

  // These change now and then, and panels can subscribe to them.
  mode: Mode
  trip: Trip | null // only in autopilot mode
  rebound: Rebound | null // only in rebound mode
  orbiting: Destination | null // the body the ship is circling
  manoeuvre: Manoeuvre // what it does at that body
  arrived: Destination | null // set on arrival; Phase 6 starts the mission audio from this
  warning: string | null // what the ship is too close to
  cabinLights: boolean

  flyTo: (destination: Destination) => void
  doManoeuvre: (how: Manoeuvre) => void // only while circling a body
  skipTrip: () => void
  takeControl: () => void // stops a trip, or stops circling a body
  toggleCabinLights: () => void
}

/** A ship waiting above Earth. */
function newShip() {
  const earth = getDestination('earth')
  const orientation = new Quaternion()
  faceDirection(directionTo(earth.arrivalKm, earth.lookAtKm, new Vector3()), orientation)
  return {
    positionKm: [...earth.arrivalKm] as MutablePosition,
    velocityKmS: [0, 0, 0] as MutablePosition,
    orientation,
    spin: new Vector3(),
    live: { warp: 0, wormhole: 0, shake: 0, roll: 0, speedKmS: 0 },
    mode: 'free' as Mode,
    trip: null,
    rebound: null,
    orbiting: earth,
    manoeuvre: 'orbit' as Manoeuvre,
    arrived: earth,
    warning: null,
    cabinLights: false,
  }
}

const ROLL_AXIS = new Vector3(0, 0, 1)
const lean = new Quaternion()

/** When a trip is cut short, the ship itself keeps the lean, so the view doesn't snap. */
export function keepLean({ orientation, live }: Pick<ShipState, 'orientation' | 'live'>): void {
  orientation.multiply(lean.setFromAxisAngle(ROLL_AXIS, live.roll))
  live.roll = 0
}

// The only place that knows where the ship is and what it's doing.
export const useShipStore = create<ShipState>((set, get) => ({
  ...newShip(),

  flyTo: (destination) => {
    const ship = get()
    if (ship.mode === 'rebound') return // safety first
    ship.velocityKmS.fill(0)
    ship.spin.set(0, 0, 0)
    keepLean(ship)
    set({
      mode: 'autopilot',
      trip: planTrip(
        ship,
        destination,
        hazardsAlong(ship.positionKm, destination.arrivalKm),
        ship.orbiting?.id === destination.id, // already here: no need to show off
      ),
      orbiting: null,
      manoeuvre: 'orbit',
      arrived: null,
    })
  },
  doManoeuvre: (how) => {
    const { orbiting, mode, positionKm, flyTo } = get()
    if (!orbiting || mode !== 'free') return
    // A rendezvous stays exactly here: stepShip.ts stops the slow drift around the body.
    if (how !== 'rendezvous') flyTo(manoeuvreTo(orbiting, how, positionKm))
    set({ manoeuvre: how })
  },
  skipTrip: () => {
    const { trip } = get()
    if (trip) trip.secondsIn = Infinity // the next frame arrives
  },
  takeControl: () => {
    const ship = get()
    if (ship.mode === 'rebound') return
    ship.live.warp = 0
    ship.live.wormhole = 0
    keepLean(ship)
    set({ mode: 'free', trip: null, orbiting: null, arrived: null })
  },
  toggleCabinLights: () => set((ship) => ({ cabinLights: !ship.cabinLights })),
}))

/** Puts the ship back at the start. */
export function resetShip(): void {
  useShipStore.setState(newShip())
}
