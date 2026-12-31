import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, type Group, type ShaderMaterial, Vector3 } from 'three'
import { directionTo } from '../ship/facing'
import { KM_PER_UNIT } from '../world/coords'
import { loadedStars } from '../world/stars'
import type { Exoplanet as ExoplanetData, Look, StarSystem } from '../world/systems'
import { exoplanetFragmentShader, exoplanetVertexShader } from './exoplanetShader'
import Halo from './Halo'
import { placeBody } from './placeBody'
import { useReducedMotion } from './useReducedMotion'

// The colour of the air. Lava, rock and ice worlds are drawn without any.
const AIR: Partial<Record<Look, string>> = {
  ocean: '#6fb4ff',
  haze: '#d9ccff',
  giant: '#ffe2bd',
  'hot-giant': '#ff5a4a',
  'blue-giant': '#4d7dff',
}

type Props = {
  planet: ExoplanetData
  system: StarSystem
}

export default function Exoplanet({ planet, system }: Props) {
  const globe = useRef<Group>(null)
  const material = useRef<ShaderMaterial>(null)
  const reducedMotion = useReducedMotion()
  const radius = planet.radiusKm / KM_PER_UNIT
  const air = AIR[planet.look]
  const fragmentShader = useMemo(() => exoplanetFragmentShader(planet.look), [planet.look])
  const uniforms = useMemo(() => {
    const starColor = new Color('white')
    const stars = loadedStars()
    if (stars) starColor.fromArray(stars.colors, system.star * 3)
    return {
      // Any number that differs from planet to planet but never changes.
      uSeed: { value: (planet.radiusKm % 997) / 997 },
      uTime: { value: 0 },
      uToStar: { value: directionTo(planet.positionKm, system.positionKm, new Vector3()) },
      uStarColor: { value: starColor },
    }
  }, [planet, system])

  useFrame((state, delta) => {
    if (!globe.current || !material.current) return
    placeBody(globe.current, planet.positionKm, planet.radiusKm, state)
    if (!reducedMotion.matches) material.current.uniforms.uTime.value += delta
  })

  return (
    <group ref={globe}>
      <mesh>
        <sphereGeometry args={[radius, 128, 96]} />
        <shaderMaterial
          ref={material}
          uniforms={uniforms}
          vertexShader={exoplanetVertexShader}
          fragmentShader={fragmentShader}
        />
      </mesh>
      {air && (
        <Halo
          kind="air"
          color={air}
          radius={radius}
          bodyKm={planet.positionKm}
          lightKm={system.positionKm}
        />
      )}
    </group>
  )
}
