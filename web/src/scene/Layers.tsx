import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { Bloom, BrightnessContrast, EffectComposer } from '@react-three/postprocessing'
import { type ReactNode, useMemo, useRef } from 'react'
import { Color, type Group, Scene } from 'three'
import { useShipStore } from '../ship/shipStore'
import { toStarLayerOffset } from '../world/coords'
import { QUALITY, useDisplayStore } from './displayStore'
import { solarSystemPass } from './solarSystemPass'
import Warp from './Warp'
import Wormhole from './Wormhole'

type Props = {
  stars: ReactNode // drawn first, 1 unit = 1 parsec
  children: ReactNode // the solar system, drawn on top, 1 unit = 1,000 km
}

// Draws two scenes with the same camera, one over the other (see docs/scale.md),
// then adds a glow around everything brighter than plain white.
export default function Layers({ stars, children }: Props) {
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const bloom = useDisplayStore((state) => state.bloom)
  const glow = useDisplayStore((state) => QUALITY[state.quality].glow)
  const starScene = useMemo(() => {
    const newScene = new Scene()
    newScene.background = new Color('black')
    return newScene
  }, [])
  const solarSystem = useMemo(() => solarSystemPass(scene, camera), [scene, camera])
  const starLayer = useRef<Group>(null)

  useFrame(() => {
    if (starLayer.current) {
      toStarLayerOffset(useShipStore.getState().positionKm, starLayer.current.position)
    }
  })

  const starContents = (
    <>
      <group ref={starLayer}>{stars}</group>
      {/* The streaks fly with the ship, so they don't move with the stars. */}
      <Warp />
    </>
  )
  return (
    <>
      {createPortal(starContents, starScene)}
      {children}
      <Wormhole />
      <EffectComposer scene={starScene} autoClear={false}>
        <primitive object={solarSystem} />
        {glow ? (
          <Bloom
            mipmapBlur
            luminanceThreshold={1}
            luminanceSmoothing={0.1}
            radius={0.65} // how far the glow spreads
            intensity={bloom}
          />
        ) : (
          // Changes nothing, but something must come last: the last step draws straight onto the
          // screen, and if that were the solar system, the stars below it would be missing.
          <BrightnessContrast />
        )}
      </EffectComposer>
    </>
  )
}
