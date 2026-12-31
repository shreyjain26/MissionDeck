import { useFrame } from '@react-three/fiber'
import { use, useRef } from 'react'
import type { Mesh, ShaderMaterial } from 'three'
import { useShipStore } from '../ship/shipStore'
import { KM_PER_PARSEC, KM_PER_UNIT } from '../world/coords'
import { loadStars, nearestStar } from '../world/stars'
import Halo from './Halo'
import { placeBody } from './placeBody'
import StarSurface from './StarSurface'

// Turns the star closest to the ship into a glowing ball, once it's near enough to look like one.
export default function NearStar() {
  const stars = use(loadStars())
  const mesh = useRef<Mesh>(null)
  const surface = useRef<ShaderMaterial>(null)
  const corona = useRef<ShaderMaterial>(null)
  const positionKm = useRef<[number, number, number]>([0, 0, 0])

  useFrame((state) => {
    if (!mesh.current || !surface.current || !corona.current) return
    const [x, y, z] = useShipStore.getState().positionKm
    const star = nearestStar(stars, x / KM_PER_PARSEC, y / KM_PER_PARSEC, z / KM_PER_PARSEC)
    for (let axis = 0; axis < 3; axis++) {
      positionKm.current[axis] = stars.positions[star * 3 + axis] * KM_PER_PARSEC
    }
    placeBody(mesh.current, positionKm.current, stars.radiiKm[star], state)
    mesh.current.scale.setScalar(stars.radiiKm[star] / KM_PER_UNIT)
    surface.current.uniforms.uColor.value.fromArray(stars.colors, star * 3)
    corona.current.uniforms.uColor.value.fromArray(stars.colors, star * 3)
  })

  return (
    <mesh ref={mesh} visible={false}>
      <sphereGeometry args={[1, 96, 64]} />
      <StarSurface ref={surface} color="white" />
      <Halo ref={corona} kind="corona" radius={1} />
    </mesh>
  )
}
