import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh, PointLight } from 'three'
import { useShipStore } from '../ship/shipStore'
import { getBody } from '../world/bodies'
import { KM_PER_UNIT, toSolarSystemLayer } from '../world/coords'
import Halo from './Halo'
import { placeBody } from './placeBody'
import StarSurface from './StarSurface'

const sun = getBody('sun')

export default function Sun() {
  const mesh = useRef<Mesh>(null)
  const light = useRef<PointLight>(null)

  useFrame((state) => {
    if (!mesh.current || !light.current) return
    // Once the ball is too small to see, its point in Stars.tsx carries on.
    placeBody(mesh.current, sun.positionKm, sun.radiusKm, state)
    toSolarSystemLayer(sun.positionKm, useShipStore.getState().positionKm, light.current.position)
  })

  return (
    <>
      <mesh ref={mesh}>
        <sphereGeometry args={[sun.radiusKm / KM_PER_UNIT, 96, 64]} />
        <StarSurface color="#ffecd0" />
        <Halo kind="corona" radius={sun.radiusKm / KM_PER_UNIT} />
      </mesh>
      {/* decay 0: the light doesn't fade with distance */}
      <pointLight ref={light} intensity={3.4} decay={0} />
    </>
  )
}
