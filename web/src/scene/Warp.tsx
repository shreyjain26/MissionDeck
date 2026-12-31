import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, type LineSegments, type ShaderMaterial } from 'three'
import type { Trip } from '../ship/autopilot'
import { useShipStore } from '../ship/shipStore'
import { KM_PER_PARSEC } from '../world/coords'
import { loadedStars, nearestStar } from '../world/stars'
import { useReducedMotion } from './useReducedMotion'

const STREAKS = 900
const SPEED = 90 // units per second at full warp

// Each streak is a line that rushes past the ship. The graphics card moves them all.
const vertexShader = /* glsl */ `
  uniform float uWarp;
  uniform float uTravelled;
  uniform float uTwist;
  attribute float isTail;
  varying float vBright;

  void main() {
    float z = mod(position.z + uTravelled, 100.0) - 100.0; // from far ahead to beside us
    vBright = uWarp * smoothstep(-100.0, -60.0, z) * (1.0 - isTail);
    float place = z - isTail * 22.0 * uWarp;
    float angle = uTwist * place * 0.02; // the further ahead, the further turned
    mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(turn * position.xy, place, 1.0);
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vBright;
  void main() {
    gl_FragColor = vec4(uColor * 1.6, vBright);
    #include <colorspace_fragment>
  }
`

function makeStreaks() {
  const positions = new Float32Array(STREAKS * 6)
  const isTail = new Float32Array(STREAKS * 2)
  for (let i = 0; i < STREAKS; i++) {
    const angle = Math.random() * Math.PI * 2
    const radius = 3 + Math.random() * 45
    const streak = [Math.cos(angle) * radius, Math.sin(angle) * radius, Math.random() * 100]
    positions.set(streak, i * 6)
    positions.set(streak, i * 6 + 3)
    isTail[i * 2 + 1] = 1
  }
  return { positions, isTail }
}

/** Streaks on the way to a star take on that star's own colour. */
function setStreakColor({ destination, style }: Trip, out: Color) {
  const stars = loadedStars()
  if (destination.kind !== 'star' || !stars) {
    out.set(style.streaks)
    return
  }
  const [x, y, z] = destination.lookAtKm
  const star = nearestStar(stars, x / KM_PER_PARSEC, y / KM_PER_PARSEC, z / KM_PER_PARSEC)
  out.fromArray(stars.colors, star * 3)
}

export default function Warp() {
  const streaks = useMemo(() => makeStreaks(), [])
  const uniforms = useMemo(
    () => ({
      uWarp: { value: 0 },
      uTravelled: { value: 0 },
      uTwist: { value: 0 },
      uColor: { value: new Color() },
    }),
    [],
  )
  const lines = useRef<LineSegments>(null)
  const reducedMotion = useReducedMotion()

  useFrame((_, delta) => {
    if (!lines.current) return
    const { live, orientation, trip } = useShipStore.getState()
    lines.current.visible = live.warp > 0 && !reducedMotion.matches
    if (!lines.current.visible) return
    lines.current.quaternion.copy(orientation)
    const { uWarp, uTravelled, uTwist, uColor } = (lines.current.material as ShaderMaterial).uniforms
    uWarp.value = live.warp
    if (trip) {
      uTwist.value = trip.style.twist
      setStreakColor(trip, uColor.value)
    }
    uTravelled.value += delta * SPEED * live.warp
  })

  return (
    <lineSegments ref={lines} visible={false} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[streaks.positions, 3]} />
        <bufferAttribute attach="attributes-isTail" args={[streaks.isTail, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        blending={AdditiveBlending}
        depthTest={false}
        depthWrite={false}
      />
    </lineSegments>
  )
}
