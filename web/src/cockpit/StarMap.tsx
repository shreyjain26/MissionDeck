import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Vector3 } from 'three'
import { useDisplayStore } from '../scene/displayStore'
import { useShipStore } from '../ship/shipStore'
import { CONSTELLATIONS } from '../world/constellations'
import { toStarLayerOffset } from '../world/coords'
import {
  MAP_HEIGHT,
  MAP_RINGS,
  MAP_SPOKES,
  MAP_WIDTH,
  drawSkyMap,
  fromMap,
  nearestShape,
  toMap,
} from '../world/skyMap'
import { loadStars, loadedStars } from '../world/stars'
import ConstellationPicker from './ConstellationPicker'
import { faceConstellation } from './faceConstellation'
import Icon from './Icon'
import styles from './StarMap.module.css'

const UPDATE_MS = 100
const REDRAW_PARSECS = 0.05 // after moving this far, the stars have visibly shifted

/** The spot on the map under the mouse or finger. */
function spotUnder(event: PointerEvent<SVGSVGElement>): Vector3 {
  const box = event.currentTarget.getBoundingClientRect()
  return fromMap(
    ((event.clientX - box.left) / box.width) * MAP_WIDTH,
    ((event.clientY - box.top) / box.height) * MAP_HEIGHT,
  )
}

// A map of the sky as seen from the ship, like a hologram on a table. Click a constellation to turn towards it.
// With the keyboard, the menu below it or the list of destinations does the same.
export default function StarMap() {
  const [stars, setStars] = useState(loadedStars)
  const [offset, setOffset] = useState(() =>
    toStarLayerOffset(useShipStore.getState().positionKm, new Vector3()),
  )
  const [ahead, setAhead] = useState<string>() // the constellation the ship points at
  const [hovered, setHovered] = useState<string>()
  const shown = useDisplayStore((state) => state.constellations)
  const marker = useRef<SVGGElement>(null)

  useEffect(() => {
    loadStars()
      .then(setStars)
      .catch(() => {}) // the map stays empty
  }, [])

  const map = useMemo(() => stars && drawSkyMap(CONSTELLATIONS, stars, offset), [stars, offset])

  useEffect(() => {
    if (!map) return
    const facing = new Vector3()
    const now = new Vector3()
    const update = () => {
      const { orientation, positionKm } = useShipStore.getState()
      facing.set(0, 0, -1).applyQuaternion(orientation)
      const [x, y] = toMap(facing)
      marker.current?.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
      setAhead(nearestShape(map.shapes, facing).name)
      toStarLayerOffset(positionKm, now)
      if (now.distanceTo(offset) > REDRAW_PARSECS) setOffset(now.clone())
    }
    update()
    const timer = setInterval(update, UPDATE_MS)
    return () => clearInterval(timer)
  }, [map, offset])

  if (!map) return <p>Loading the stars…</p>
  const underMouse = map.shapes.find(({ id }) => id === hovered)
  const [x, y] = [MAP_WIDTH / 2, MAP_HEIGHT / 2]
  return (
    <>
      <h3 className={styles.title}>
        <Icon name="starMap" /> Star map
      </h3>
      <svg
        className={styles.map}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label={`Map of the sky. The ship points at ${ahead}.`}
        onPointerMove={(event) => setHovered(nearestShape(map.shapes, spotUnder(event)).id)}
        onPointerLeave={() => setHovered(undefined)}
        onPointerUp={(event) => {
          void faceConstellation(nearestShape(map.shapes, spotUnder(event)).id)
        }}
      >
        <radialGradient id="spokes" gradientUnits="userSpaceOnUse" cx={x} cy={y} r={x}>
          <stop offset="0" stopColor="#a8dcff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#5b8cff" stopOpacity="0" />
        </radialGradient>
        {MAP_RINGS.map(([rx, ry]) => (
          <ellipse key={rx} className={styles.grid} cx={x} cy={y} rx={rx} ry={ry} />
        ))}
        <path className={styles.spokes} d={MAP_SPOKES} />
        {map.shapes.map(({ id, path }) => (
          <path
            key={id}
            className={styles.lines}
            data-chosen={id === shown || id === hovered}
            d={path}
          />
        ))}
        <path className={styles.stars} strokeWidth="1.5" d={map.otherStars} />
        <path className={styles.stars} strokeWidth="3" d={map.brightStars} />
        <g ref={marker} className={styles.marker}>
          <circle r="9" />
          <path d="M-14 0H-5M5 0H14M0 -14V-5M0 5V14" />
        </g>
      </svg>
      <div className={styles.captions}>
        <span className={styles.label}>{underMouse ? 'Turn to' : 'Pointing at'}</span>
        <span>{underMouse ? underMouse.name : ahead}</span>
        <ConstellationPicker />
      </div>
    </>
  )
}
