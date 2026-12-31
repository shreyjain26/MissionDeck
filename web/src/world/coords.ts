import type { Vector3 } from 'three'

// The only place where true positions become Three.js positions.
// Read docs/scale.md before changing anything here.

/** A true position [x, y, z]: 64-bit, measured from the Sun, same axes as the pipeline's data. */
export type Position = readonly [x: number, y: number, z: number]

/** A position that is updated in place, so that moving creates no garbage every frame. */
export type MutablePosition = [x: number, y: number, z: number]

export const KM_PER_UNIT = 1_000 // solar-system layer: 1 Three.js unit = 1,000 km
export const KM_PER_PARSEC = 30_856_775_814_913.67 // star layer: 1 Three.js unit = 1 parsec

// Both functions write their answer into `out` instead of creating a new vector,
// because they run every frame.

/** Solar-system layer: where to draw something, seen from the ship at (0, 0, 0). */
export function toSolarSystemLayer(positionKm: Position, shipKm: Position, out: Vector3): Vector3 {
  // Subtract first, while the numbers are still exact. Only then change units.
  return out.set(
    (positionKm[0] - shipKm[0]) / KM_PER_UNIT,
    (positionKm[1] - shipKm[1]) / KM_PER_UNIT,
    (positionKm[2] - shipKm[2]) / KM_PER_UNIT,
  )
}

/**
 * Star layer: where to put the whole layer, in parsecs. Star positions are measured from
 * the Sun, so this is simply where the Sun is, seen from the ship. One move shifts every star.
 */
export function toStarLayerOffset(shipKm: Position, out: Vector3): Vector3 {
  return out.set(
    (0 - shipKm[0]) / KM_PER_PARSEC,
    (0 - shipKm[1]) / KM_PER_PARSEC,
    (0 - shipKm[2]) / KM_PER_PARSEC,
  )
}
