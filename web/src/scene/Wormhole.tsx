import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, type Mesh, type ShaderMaterial, Vector2 } from 'three'
import { useShipStore } from '../ship/shipStore'
import { tripColor } from './tripColor'
import { useReducedMotion } from './useReducedMotion'
import { VIEW_SHIFT } from './view'
import { wormholeFragmentShader, wormholeVertexShader } from './wormholeShader'

// The way between the stars. A hole opens ahead, the ship flies through a winding tunnel, and
// the sky at the other end opens up in the middle. Drawn over everything else.
export default function Wormhole() {
  const mesh = useRef<Mesh>(null)
  const reducedMotion = useReducedMotion()
  const uniforms = useMemo(
    () => ({
      uStage: { value: 0 }, // see `wormhole` in shipStore.ts
      uTime: { value: 0 },
      uCalm: { value: 0 },
      uShape: { value: new Vector2(1, 1) }, // half the width of the view, if half its height is 1
      uMiddle: { value: VIEW_SHIFT * 2 },
      uColor: { value: new Color() },
    }),
    [],
  )

  useFrame(({ size }, delta) => {
    if (!mesh.current) return
    const { live, trip } = useShipStore.getState()
    mesh.current.visible = live.wormhole > 0
    if (!mesh.current.visible) return
    const { uStage, uTime, uCalm, uShape, uColor } = (mesh.current.material as ShaderMaterial).uniforms
    uStage.value = live.wormhole
    uTime.value += delta
    uCalm.value = reducedMotion.matches ? 1 : 0
    uShape.value.set(size.width / size.height, 1)
    if (trip) tripColor(trip, uColor.value)
  })

  return (
    <mesh ref={mesh} visible={false} frustumCulled={false} renderOrder={1000}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={wormholeVertexShader}
        fragmentShader={wormholeFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  )
}
