import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, DoubleSide, Quaternion, type ShaderMaterial, Vector3 } from 'three'
import { directionTo } from '../ship/facing'
import type { BodyData } from '../world/bodies'
import { KM_PER_UNIT } from '../world/coords'
import { globeOrientation } from '../world/globe'
import { NOISE } from './noise'
import { useReducedMotion } from './useReducedMotion'

const LENGTH = 26 // in radii. The real one is hundreds of times longer, but far too faint to see

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying float vAlong; // 0 at the planet, 1 at the far end
  varying float vFacing;
  varying vec3 vPlace;

  void main() {
    vAlong = uv.y;
    vPlace = vec3(normalize(position.xz + 0.0001), uv.y);
    vec4 fromShip = modelViewMatrix * vec4(position, 1.0);
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(fromShip.xyz)));
    gl_Position = projectionMatrix * fromShip;
    #include <logdepthbuf_vertex>
  }
`
const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uTime;
  varying float vAlong;
  varying float vFacing;
  varying vec3 vPlace;
  ${NOISE}

  void main() {
    #include <logdepthbuf_fragment>
    float wisps = blobs(vec3(vPlace.xy * 3.0, vPlace.z * 7.0 - uTime * 0.6));
    // Clamped: a power of even a tiny negative number is "not a number", and the glow effect
    // would spread that over the whole screen.
    float left = clamp(1.0 - vAlong, 0.0, 1.0);
    float fade = left * left * smoothstep(0.0, 0.05, vAlong);
    // Fainter where we look along its skin, so the tail has no hard edge.
    float light = fade * pow(clamp(vFacing, 0.0, 1.0), 3.0) * (0.3 + wisps) * 0.11;
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.3) * light, 1.0);
    #include <colorspace_fragment>
  }
`

// Sunlight pushes sodium atoms off Mercury, into a tail like a comet's. Goes inside <Planet>.
export default function SodiumTail({ body }: { body: BodyData }) {
  const material = useRef<ShaderMaterial>(null)
  const reducedMotion = useReducedMotion()
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  const radius = body.radiusKm / KM_PER_UNIT
  const length = radius * LENGTH

  const { away, turn } = useMemo(() => {
    // Away from the Sun, in the planet's own (tilted) axes.
    const direction = directionTo([0, 0, 0], body.positionKm, new Vector3())
    direction.applyQuaternion(globeOrientation(body).invert())
    const up = new Vector3(0, 1, 0)
    return { away: direction, turn: new Quaternion().setFromUnitVectors(up, direction) }
  }, [body])

  useFrame((_, delta) => {
    if (material.current && !reducedMotion.matches) material.current.uniforms.uTime.value += delta
  })

  return (
    <mesh position={away.clone().multiplyScalar(length / 2)} quaternion={turn}>
      <cylinderGeometry args={[radius * 3.2, radius * 0.95, length, 64, 1, true]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={DoubleSide}
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  )
}
