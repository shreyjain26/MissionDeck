import { useFrame } from '@react-three/fiber'
import { type Ref, useImperativeHandle, useMemo, useRef } from 'react'
import { Color, type ShaderMaterial } from 'three'
import { surfaceFragmentShader, surfaceVertexShader } from './surfaceShader'
import { useReducedMotion } from './useReducedMotion'

type Props = {
  color: string
  ref?: Ref<ShaderMaterial>
}

// The glowing material shared by the Sun and any star seen from close up.
export default function StarSurface({ color, ref }: Props) {
  const material = useRef<ShaderMaterial>(null)
  const reducedMotion = useReducedMotion()
  const uniforms = useMemo(
    () => ({ uColor: { value: new Color(color) }, uTime: { value: 0 } }),
    [color],
  )
  useImperativeHandle(ref, () => material.current!)

  useFrame((_, delta) => {
    if (material.current && !reducedMotion.matches) material.current.uniforms.uTime.value += delta
  })

  return (
    <shaderMaterial
      ref={material}
      uniforms={uniforms}
      vertexShader={surfaceVertexShader}
      fragmentShader={surfaceFragmentShader}
    />
  )
}
