import { useCallback, useRef } from 'react'
import { MathUtils, Quaternion, Vector3 } from 'three'
import { VIEW_SHIFT, view } from '../scene/view'
import { useShipStore } from '../ship/shipStore'
import { distanceBetween } from '../world/vec'
import styles from './Hud.module.css'
import { useEveryFrame } from './useEveryFrame'

const SMALLEST = 22 // pixels from the middle to a side
const LARGEST = 0.36 // of the height of the view
const MARGIN = 1.08

const toTarget = new Vector3()
const lean = new Quaternion()
const FORWARD_AXIS = new Vector3(0, 0, 1)

// Four corners around the place the ship is flying to or circling, and the aiming cross.
export default function TargetFrame() {
  const frame = useRef<HTMLDivElement>(null)
  const update = useCallback(() => {
    const element = frame.current
    if (!element?.parentElement) return
    const { positionKm, orientation, live, trip, orbiting } = useShipStore.getState()
    const target = trip?.destination ?? orbiting
    element.hidden = !target?.radiusKm || live.wormhole > 0
    if (element.hidden || !target?.radiusKm) return

    // Turn the direction to the target into the ship's own left, right, up and down.
    const { lookAtKm, radiusKm } = target
    toTarget.set(
      lookAtKm[0] - positionKm[0],
      lookAtKm[1] - positionKm[1],
      lookAtKm[2] - positionKm[2],
    )
    toTarget.applyQuaternion(lean.copy(orientation).invert())
    toTarget.applyQuaternion(lean.setFromAxisAngle(FORWARD_AXIS, -live.roll))
    const ahead = -toTarget.z
    if (ahead <= 0) {
      element.hidden = true // it is behind the ship
      return
    }
    const { clientWidth: width, clientHeight: height } = element.parentElement
    const pixels = height / 2 / Math.tan(MathUtils.degToRad(view.fov / 2))
    const x = width / 2 + (toTarget.x / ahead) * pixels
    const y = height * (0.5 - VIEW_SHIFT) - (toTarget.y / ahead) * pixels
    const looksBig = Math.asin(Math.min(1, radiusKm / distanceBetween(positionKm, lookAtKm)))
    const half = MathUtils.clamp(
      Math.tan(Math.min(looksBig, 1.5)) * pixels * MARGIN,
      SMALLEST,
      height * LARGEST,
    )
    element.style.width = element.style.height = `${(half * 2).toFixed(1)}px`
    element.style.transform = `translate(${(x - half).toFixed(1)}px, ${(y - half).toFixed(1)}px)`
  }, [])
  useEveryFrame(update)

  return (
    <>
      <div ref={frame} hidden className={styles.target} />
      <svg
        className={styles.cross}
        style={{ top: `${(0.5 - VIEW_SHIFT) * 100}%` }}
        viewBox="-36 -36 72 72"
        aria-hidden="true"
      >
        <circle r="24" pathLength="100" strokeDasharray="19 6" strokeDashoffset="-3" />
        <path d="M-34 0H-24M24 0H34M0 -30V-24M0 24V30M-6 0H6M0 -6V6" />
      </svg>
    </>
  )
}
