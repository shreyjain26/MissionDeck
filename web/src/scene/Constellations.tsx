import { useFrame } from '@react-three/fiber'
import { use, useMemo, useRef } from 'react'
import {
  Color,
  type Group,
  MathUtils,
  type PerspectiveCamera,
  type ShaderMaterial,
  type Sprite,
  Vector2,
  Vector3,
} from 'three'
import { useShipStore } from '../ship/shipStore'
import {
  CONSTELLATIONS,
  buildLines,
  buildRings,
  labelPosition,
} from '../world/constellations'
import { toStarLayerOffset } from '../world/coords'
import { loadStars } from '../world/stars'
import { useDisplayStore } from './displayStore'
import {
  lineFragmentShader,
  lineVertexShader,
  ringFragmentShader,
  ringVertexShader,
} from './constellationShader'
import { LABEL_HEIGHT_PX, labelTexture } from './labelTexture'
import { useReducedMotion } from './useReducedMotion'

const BACKGROUND_STRENGTH = 0.22 // every constellation except the one we face
const FAR_AWAY = 10 // parsecs from the Sun: the shapes only make sense from near it
const COLOR = '#9db8ff'

export default function Constellations() {
  const { positions } = use(loadStars())
  const lines = useMemo(() => buildLines(CONSTELLATIONS, positions), [positions])
  const rings = useMemo(() => buildRings(CONSTELLATIONS, positions), [positions])
  const labels = useMemo(
    () =>
      CONSTELLATIONS.map((constellation) => ({
        name: constellation.name,
        position: labelPosition(constellation, positions),
        ...labelTexture(constellation.name),
      })),
    [positions],
  )
  // The lines and the rings share the list of strengths and the colour. Each has its own copy of
  // a plain number, so the rings are told the pixel ratio separately.
  const uniforms = useMemo(
    () => ({
      uStrength: { value: new Float32Array(CONSTELLATIONS.length) },
      uScreen: { value: new Vector2(1, 1) },
      uPixelRatio: { value: 1 },
      uTime: { value: 0 },
      uSteady: { value: 0 },
      uColor: { value: new Color(COLOR) },
    }),
    [],
  )
  const scratch = useMemo(
    () => ({ facing: new Vector3(), offset: new Vector3(), toLabel: new Vector3() }),
    [],
  )
  const reducedMotion = useReducedMotion()
  const material = useRef<ShaderMaterial>(null)
  const ringMaterial = useRef<ShaderMaterial>(null)
  const names = useRef<Group>(null)

  useFrame(({ gl, size, camera }, delta) => {
    if (!material.current || !ringMaterial.current || !names.current) return
    const { uStrength, uScreen, uTime, uSteady } = material.current.uniforms
    uScreen.value.set(size.width, size.height)
    ringMaterial.current.uniforms.uPixelRatio.value = gl.getPixelRatio()

    uTime.value += delta
    uSteady.value = reducedMotion.matches ? 1 : 0

    // Which name is closest to the middle of the view?
    camera.getWorldDirection(scratch.facing)
    toStarLayerOffset(useShipStore.getState().positionKm, scratch.offset)
    let facing = 0
    let closest = -1
    for (let i = 0; i < labels.length; i++) {
      scratch.toLabel.copy(labels[i].position).add(scratch.offset).normalize()
      const closeness = scratch.toLabel.dot(scratch.facing)
      if (closeness > closest) {
        closest = closeness
        facing = i
      }
    }

    // Brighten that one and dim the rest, or hide everything except the chosen one.
    const shown = useDisplayStore.getState().constellations
    const { fov } = camera as PerspectiveCamera
    const unitsPerPixel = (2 * Math.tan(MathUtils.degToRad(fov) / 2)) / size.height
    for (let i = 0; i < labels.length; i++) {
      let target = i === facing ? 1 : BACKGROUND_STRENGTH
      if (scratch.offset.length() > FAR_AWAY) target = 0
      if (shown !== 'all') target = CONSTELLATIONS[i].id === shown ? 1 : 0
      target *= 1 - useShipStore.getState().live.warp // out of the way at top speed
      const strength = MathUtils.damp(uStrength.value[i], target, 6, delta)
      uStrength.value[i] = strength

      const name = names.current.children[i] as Sprite
      name.material.opacity = strength
      name.visible = strength > 0.01
      name.scale.set(labels[i].widthPx * unitsPerPixel, LABEL_HEIGHT_PX * unitsPerPixel, 1)
    }
  })

  return (
    <>
      <mesh frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="index" args={[lines.triangles, 1]} />
          <bufferAttribute attach="attributes-position" args={[lines.start, 3]} />
          <bufferAttribute attach="attributes-end" args={[lines.end, 3]} />
          <bufferAttribute attach="attributes-corner" args={[lines.corner, 2]} />
          <bufferAttribute attach="attributes-owner" args={[lines.owner, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={material}
          uniforms={uniforms}
          vertexShader={lineVertexShader}
          fragmentShader={lineFragmentShader}
          side={2} // both sides: a line can run either way across the screen
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[rings.positions, 3]} />
          <bufferAttribute attach="attributes-owner" args={[rings.owner, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={ringMaterial}
          uniforms={uniforms}
          vertexShader={ringVertexShader}
          fragmentShader={ringFragmentShader}
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </points>
      <group ref={names}>
        {labels.map(({ name, position, texture }) => (
          <sprite key={name} position={position}>
            <spriteMaterial
              map={texture}
              color={COLOR}
              sizeAttenuation={false} // the same size however far away it is
              depthTest={false}
              depthWrite={false}
              transparent
            />
          </sprite>
        ))}
      </group>
    </>
  )
}
