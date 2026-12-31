import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type Group, MathUtils, type PerspectiveCamera, Vector3 } from 'three'
import { useShipStore } from '../ship/shipStore'
import { BODIES } from '../world/bodies'
import { toSolarSystemLayer } from '../world/coords'
import { getDestination } from '../world/destinations'
import { chooseLabels } from '../world/labels'
import type { StarSystem } from '../world/systems'
import styles from './WorldLabels.module.css'

const START = [0, 0, -1] as const
const onScreen = new Vector3() // -1 to 1 across and up. Reused, because this runs every frame
const HIDE_FROM_WARP = 0.3 // names would only flash past

// From most places a planet is smaller than a pixel. A dot with its name shows where it is.
// Each one is an ordinary button, so a click or the keyboard can start a trip.
export default function WorldLabels({ system }: { system: StarSystem | null }) {
  const worlds = useMemo(() => {
    const all = system ? [...BODIES, system, ...system.planets] : [...BODIES]
    return all.sort((a, b) => b.radiusKm - a.radiusKm)
  }, [system])
  // By id, not by place in the list: the list changes when the ship reaches another star.
  const places = useRef(new Map<string, Group | null>())
  const buttons = useRef(new Map<string, HTMLButtonElement | null>())
  const shown = useRef<boolean[]>([])

  useFrame(({ camera, size }) => {
    const { positionKm, live } = useShipStore.getState()
    const radiansPerPixel = MathUtils.degToRad((camera as PerspectiveCamera).fov) / size.height
    chooseLabels(worlds, positionKm, radiansPerPixel, shown.current)
    for (let i = 0; i < worlds.length; i++) {
      const place = places.current.get(worlds[i].id)
      const button = buttons.current.get(worlds[i].id)
      if (!place || !button) continue
      toSolarSystemLayer(worlds[i].positionKm, positionKm, place.position)
      // Off the screen, a label must be hidden too, or the Tab key could still land on it.
      onScreen.copy(place.position).project(camera)
      const inView = Math.abs(onScreen.x) < 1 && Math.abs(onScreen.y) < 1 && onScreen.z < 1
      button.hidden = !shown.current[i] || !inView || live.warp > HIDE_FROM_WARP || live.wormhole > 0
    }
  })

  return worlds.map((world) => (
    // Not at 0, 0, 0 to begin with: that is where the camera is, and <Html> can't work out a
    // place on the screen for it. It then never moves again.
    <group
      key={world.id}
      position={START}
      ref={(group) => void places.current.set(world.id, group)}
    >
      <Html zIndexRange={[1, 0]}>
        <button
          ref={(button) => void buttons.current.set(world.id, button)}
          type="button"
          hidden
          className={styles.label}
          onClick={() => useShipStore.getState().flyTo(getDestination(world.id))}
        >
          <span className={styles.dot} />
          {world.name}
        </button>
      </Html>
    </group>
  ))
}
