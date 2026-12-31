import { useFrame } from '@react-three/fiber'
import { type Ref, useImperativeHandle, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, type ShaderMaterial, Vector3 } from 'three'
import { directionTo } from '../ship/facing'
import type { Position } from '../world/coords'
import {
  airShader,
  coronaShader,
  earthHaloShader,
  haloVertexShader,
  jupiterHaloShader,
  marsHaloShader,
  neptuneHaloShader,
  venusHaloShader,
} from './haloShader'
import { useReducedMotion } from './useReducedMotion'

// Each kind of body is surrounded by something different. The Moon has no air, so no halo.
// `air` is only a thin layer, for planets that need nothing more.
const KINDS = {
  earth: { shader: earthHaloShader, size: 1.08, color: '#4d9dff' },
  venus: { shader: venusHaloShader, size: 1.07, color: '#ffe0a3' },
  mars: { shader: marsHaloShader, size: 1.06, color: '#ffb27a' },
  jupiter: { shader: jupiterHaloShader, size: 1.05, color: '#ffd9b0' },
  neptune: { shader: neptuneHaloShader, size: 1.06, color: '#5b8dff' },
  air: { shader: airShader, size: 1.06, color: '#ffffff' },
  corona: { shader: coronaShader, size: 1.7, color: '#ffd28a' },
}

type Props = {
  kind: keyof typeof KINDS
  radius: number // of the body, in Three.js units
  bodyKm?: Position // where the body is, to know which side is lit
  lightKm?: Position // where its star is
  color?: string // instead of the usual one
  ref?: Ref<ShaderMaterial>
}

const SUN: Position = [0, 0, 0]

export default function Halo({ kind, radius, bodyKm, lightKm = SUN, color, ref }: Props) {
  const { shader, size, color: usual } = KINDS[kind]
  const material = useRef<ShaderMaterial>(null)
  const reducedMotion = useReducedMotion()
  const uniforms = useMemo(() => {
    const toSun = bodyKm ? directionTo(bodyKm, lightKm, new Vector3()) : new Vector3(1, 0, 0)
    return {
      uColor: { value: new Color(color ?? usual) },
      uTime: { value: 0 },
      uSize: { value: size },
      uToSun: { value: toSun },
    }
  }, [bodyKm, lightKm, color, usual, size])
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
