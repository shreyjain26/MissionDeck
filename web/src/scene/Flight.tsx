import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import { MathUtils, type PerspectiveCamera } from 'three'
import { listenToKeyboard } from '../ship/input'
import { useShipStore } from '../ship/shipStore'
import { stepShip } from '../ship/stepShip'
import { useReducedMotion } from './useReducedMotion'
import { VIEW_SHIFT, view as windowView } from './view'

const WARP_FOV = 20 // extra degrees at full warp: a wider view feels faster
const SHAKE = 0.02 // radians
const NORMAL_FOV = windowView.fov

// Moves the ship once per frame, then points the camera the way the ship points.
export default function Flight() {
  const reducedMotion = useReducedMotion()
  useEffect(listenToKeyboard, [])

  // Priority -1: before everything else, so the whole picture uses the same ship position.
  useFrame(({ camera, size, clock }, delta) => {
    const view = camera as PerspectiveCamera
    const radiansPerPixel = MathUtils.degToRad(view.fov) / size.height
    stepShip(delta, radiansPerPixel, reducedMotion.matches)

    const { orientation, live } = useShipStore.getState()
    view.quaternion.copy(orientation)
    view.rotateZ(live.roll)
    if (live.shake > 0) {
      const time = clock.elapsedTime
      view.rotateX(Math.sin(time * 71) * SHAKE * live.shake)
      view.rotateY(Math.sin(time * 83) * SHAKE * live.shake)
    }
    const fov = NORMAL_FOV + (reducedMotion.matches ? 0 : WARP_FOV * live.warp)
    if (fov !== view.fov || !view.view) {
      view.view ??= {
        ...{ enabled: true, fullWidth: 1, fullHeight: 1 },
        ...{ offsetX: 0, offsetY: VIEW_SHIFT, width: 1, height: 1 },
      }
      view.fov = fov
      windowView.fov = fov
      view.updateProjectionMatrix()
    }
  }, -1)

  return null
}
