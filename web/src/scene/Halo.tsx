import { useFrame } from '@react-three/fiber'
import { type Ref, useImperativeHandle, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, type ShaderMaterial, Vector3 } from 'three'
import type { Position } from '../world/coords'
import { coronaShader, earthHaloShader, haloVertexShader, marsHaloShader } from './haloShader'
import { useReducedMotion } from './useReducedMotion'

// Each kind of body is surrounded by something different. The Moon has no air, so no halo.
const KINDS = {
  earth: { shader: earthHaloShader, size: 1.08, color: '#4d9dff' },
  mars: { shader: marsHaloShader, size: 1.06, color: '#ffb27a' },
  corona: { shader: coronaShader, size: 1.7, color: '#ffd28a' },
}

type Props = {
  kind: keyof typeof KINDS
  radius: number // of the body, in Three.js units
  bodyKm?: Position // where the body is, to know which side the Sun lights
  ref?: Ref<ShaderMaterial>
}

export default function Halo({ kind, radius, bodyKm, ref }: Props) {
  const { shader, size, color } = KINDS[kind]
  const material = useRef<ShaderMaterial>(null)
  const reducedMotion = useReducedMotion()
  const uniforms = useMemo(() => {
    const toSun = new Vector3(1, 0, 0)
    if (bodyKm) toSun.set(-bodyKm[0], -bodyKm[1], -bodyKm[2]).normalize() // the Sun is at 0, 0, 0
    return {
      uColor: { value: new Color(color) },
      uTime: { value: 0 },
      uSize: { value: size },
      uToSun: { value: toSun },
    }
  }, [bodyKm, color, size])
  useImperativeHandle(ref, () => material.current!)

  useFrame((_, delta) => {
    if (material.current && !reducedMotion.matches) material.current.uniforms.uTime.value += delta
  })

  return (
    <mesh>
      <sphereGeometry args={[radius * size, 128, 96]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={haloVertexShader}
        fragmentShader={shader}
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  )
}
