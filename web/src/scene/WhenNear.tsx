import { useFrame } from '@react-three/fiber'
import { type ReactNode, Suspense, useState } from 'react'
import type { PerspectiveCamera } from 'three'
import { useShipStore } from '../ship/shipStore'
import { apparentRadiusPx } from '../world/apparentSize'
import type { World } from '../world/bodies'
import { distanceBetween } from '../world/vec'

type Props = {
  world: World
  children: ReactNode
}

// Waits with a planet, and the download of its large map, until the ship sets off for it or
// comes close enough to see more than a dot. After that it stays.
export default function WhenNear({ world, children }: Props) {
  const [needed, setNeeded] = useState(false)

  useFrame(({ camera, size }) => {
    if (needed) return
    const { positionKm, trip } = useShipStore.getState()
    const distance = distanceBetween(positionKm, world.positionKm)
    const { fov } = camera as PerspectiveCamera
    const flyingThere =
      trip !== null && distanceBetween(trip.destination.lookAtKm, world.positionKm) < world.radiusKm
    if (flyingThere || apparentRadiusPx(world.radiusKm, distance, fov, size.height) > 0.5) {
      setNeeded(true)
    }
  })

  return needed && <Suspense fallback={null}>{children}</Suspense>
}
