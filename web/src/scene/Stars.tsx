import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, type ShaderMaterial } from 'three'
import { loadStars } from '../world/stars'
import { useDisplayStore } from './displayStore'
import { starFragmentShader, starVertexShader } from './starShader'
import { useStartup } from './startupStore'
import { useReducedMotion } from './useReducedMotion'

const TWINKLE = 0.18 // how much the brightness goes up and down

// All stars are one object, so the graphics card draws them in a single go.
export default function Stars() {
  const stars = use(loadStars())
  const reducedMotion = useReducedMotion()
  const uniforms = useMemo(
    () => ({
      uPixelRatio: { value: 1 },
      uTime: { value: 0 },
      uTwinkle: { value: 0 },
      uBrightness: { value: 1 },
    }),
    [],
  )
  const material = useRef<ShaderMaterial>(null)

  useEffect(() => useStartup.setState({ stars: true }), [])

  // Uniforms are the values we send to the shader each frame.
  useFrame(({ gl }, delta) => {
    if (!material.current) return
    const { uPixelRatio, uTime, uTwinkle, uBrightness } = material.current.uniforms
    uPixelRatio.value = gl.getPixelRatio()
    uTime.value += delta
    uTwinkle.value = reducedMotion.matches ? 0 : TWINKLE
    uBrightness.value = useDisplayStore.getState().starBrightness
  })

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[stars.positions, 3]} />
        <bufferAttribute
          attach="attributes-absoluteMagnitude"
          args={[stars.absoluteMagnitudes, 1]}
        />
        <bufferAttribute attach="attributes-starColor" args={[stars.colors, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={starVertexShader}
        fragmentShader={starFragmentShader}
        transparent
        blending={AdditiveBlending} // overlapping stars add their light together
        depthTest={false}
        depthWrite={false}
      />
    </points>
  )
}
