import { useCallback, useRef } from 'react'
import { Vector3 } from 'three'
import { headingOf } from '../ship/facing'
import { useShipStore } from '../ship/shipStore'
import styles from './Hud.module.css'
import { useEveryFrame } from './useEveryFrame'

const PER_DEGREE = 6.6 // units of the drawing
const SEEN = 40 // degrees to each side
const HALF = SEEN * PER_DEGREE

// Runs on past both ends, so the scale never stops at 0 or 360.
const DEGREES = Array.from({ length: (360 + 2 * SEEN) / 5 + 1 }, (_, i) => i * 5 - SEEN)
const facing = new Vector3()

// The compass scale at the top of the window. It slides along as the ship turns.
export default function HeadingTape() {
  const scale = useRef<SVGGElement>(null)
  const update = useCallback(() => {
    facing.set(0, 0, -1).applyQuaternion(useShipStore.getState().orientation)
    const moved = -headingOf(facing) * PER_DEGREE
    scale.current?.setAttribute('transform', `translate(${moved.toFixed(1)} 0)`)
  }, [])
  useEveryFrame(update)

  return (
    <svg className={styles.tape} viewBox={`${-HALF - 14} 0 ${2 * HALF + 28} 46`} aria-hidden="true">
      <clipPath id="tape">
        <rect x={-HALF - 14} width={2 * HALF + 28} height="46" />
      </clipPath>
      <g clipPath="url(#tape)">
        <g ref={scale}>
          {DEGREES.map((degree) => (
            <g key={degree} transform={`translate(${degree * PER_DEGREE} 0)`}>
              <path d={degree % 10 === 0 ? 'M0 18V28' : 'M0 23V28'} />
              {degree % 10 === 0 && (
                <text y="12">{String((degree + 360) % 360).padStart(3, '0')}</text>
              )}
            </g>
          ))}
        </g>
        <path d={`M${-HALF} 28H${HALF}`} />
      </g>
      <path className={styles.pointer} d="M0 31L6 43H-6Z" />
    </svg>
  )
}
