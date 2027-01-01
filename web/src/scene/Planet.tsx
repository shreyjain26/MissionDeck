import { useFrame, useLoader } from '@react-three/fiber'
import { type ReactNode, useEffect, useMemo, useRef } from 'react'
import { type Group, type Mesh, SRGBColorSpace, TextureLoader } from 'three'
import type { BodyData } from '../world/bodies'
import { KM_PER_UNIT } from '../world/coords'
import { globeOrientation } from '../world/globe'
import { placeBody } from './placeBody'
import { useStartup } from './startupStore'
import { useReducedMotion } from './useReducedMotion'
import { useSharpMap } from './useSharpMap'

const SPIN_SPEED_UP = 60 // an hour of real turning takes a minute
const TWO_PI = Math.PI * 2

type Props = {
  body: BodyData
  spins?: boolean
  spinHours?: number // when the clouds on the map turn at another speed than the ground
  startsTurned?: number // radians: which side of the map to show first
  children?: ReactNode // things fixed to the surface, such as landing sites
}

export default function Planet({
  body,
  spins = false,
  spinHours = body.rotationHours,
  startsTurned = 0,
  children,
}: Props) {
  const smallMap = useLoader(TextureLoader, `/data/textures/${body.id}_2k.webp`)
  const map = useSharpMap(body) ?? smallMap
  const globe = useRef<Group>(null)
  const surface = useRef<Mesh>(null)
  const reducedMotion = useReducedMotion()
  const orientation = useMemo(() => globeOrientation(body), [body])

  useEffect(() => useStartup.setState({ planets: true }), [])

  useFrame((state, delta) => {
    if (!globe.current || !surface.current) return
    placeBody(globe.current, body.positionKm, body.radiusKm, state)
    if (spins && !reducedMotion.matches) {
      const hours = (delta / 3600) * SPIN_SPEED_UP
      surface.current.rotation.y += (hours / spinHours) * TWO_PI
    }
  })

  return (
    <group ref={globe} quaternion={orientation}>
      <mesh ref={surface} rotation-y={startsTurned}>
        <sphereGeometry args={[body.radiusKm / KM_PER_UNIT, 128, 96]} />
        <meshStandardMaterial
          map={map}
          map-colorSpace={SRGBColorSpace}
          map-anisotropy={8} // keeps the map sharp near the edge
          roughness={1}
        />
      </mesh>
      {children}
    </group>
  )
}
