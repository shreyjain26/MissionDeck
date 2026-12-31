import type { RootState } from '@react-three/fiber'
import type { Object3D, PerspectiveCamera } from 'three'
import { useShipStore } from '../ship/shipStore'
import { apparentRadiusPx } from '../world/apparentSize'
import { KM_PER_UNIT, type Position, toSolarSystemLayer } from '../world/coords'

const SMALLEST_VISIBLE_PX = 0.5

/** Puts a ball where the ship sees it, and hides it once it's smaller than a pixel. */
export function placeBody(
  object: Object3D,
  positionKm: Position,
  radiusKm: number,
  { camera, size }: Pick<RootState, 'camera' | 'size'>,
): void {
  toSolarSystemLayer(positionKm, useShipStore.getState().positionKm, object.position)
  const radiusPx = apparentRadiusPx(
    radiusKm / KM_PER_UNIT,
    object.position.length(),
    (camera as PerspectiveCamera).fov,
    size.height,
  )
  object.visible = radiusPx > SMALLEST_VISIBLE_PX
}
