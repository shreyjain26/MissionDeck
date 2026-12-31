import { useLoader } from '@react-three/fiber'
import { useMemo } from 'react'
import { DoubleSide, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import { directionTo } from '../ship/facing'
import type { BodyData } from '../world/bodies'
import { KM_PER_UNIT } from '../world/coords'
import { ringFragmentShader, ringVertexShader } from './ringShader'

type Props = {
  body: BodyData
  innerKm: number
  outerKm: number
}

// The rings of Saturn or Uranus. Goes inside <Planet>, so they tilt with the planet.
export default function Rings({ body, innerKm, outerKm }: Props) {
  const strip = useLoader(TextureLoader, `/data/textures/${body.id}_rings.png`)
  const inner = innerKm / KM_PER_UNIT
  const outer = outerKm / KM_PER_UNIT
  const uniforms = useMemo(
    () => ({
      uStrip: { value: strip },
      uInner: { value: inner },
      uOuter: { value: outer },
      uPlanet: { value: body.radiusKm / KM_PER_UNIT },
      uToSun: { value: directionTo(body.positionKm, [0, 0, 0], new Vector3()) },
    }),
    [strip, inner, outer, body],
  )

  return (
    // A ring is made standing up. Turned a quarter, it lies around the equator.
    <mesh rotation-x={-Math.PI / 2}>
      <ringGeometry args={[inner, outer, 256]} />
      <shaderMaterial
        uniforms={uniforms}
        uniforms-uStrip-value-colorSpace={SRGBColorSpace}
        vertexShader={ringVertexShader}
        fragmentShader={ringFragmentShader}
        side={DoubleSide}
        transparent
        depthWrite={false}
      />
    </mesh>
  )
}
