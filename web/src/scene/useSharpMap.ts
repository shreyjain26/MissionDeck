import { useFrame, useThree } from '@react-three/fiber'
import { useRef, useState } from 'react'
import { type PerspectiveCamera, type Texture, TextureLoader } from 'three'
import { useShipStore } from '../ship/shipStore'
import { apparentRadiusPx } from '../world/apparentSize'
import type { BodyData } from '../world/bodies'
import { distanceBetween } from '../world/vec'

const isPhone = window.innerWidth < 800 || window.innerHeight < 500
// The 2K map has 2048 dots around the planet, so this many from its middle to its edge.
// Drawn any larger on the screen, it gets blurred.
const MAP_RADIUS_PX = 2048 / (2 * Math.PI)

/** The 4K map of a planet, or null until the ship is so close that it makes a difference. */
export function useSharpMap(body: BodyData): Texture | null {
  const [map, setMap] = useState<Texture | null>(null)
  const asked = useRef(isPhone) // a phone keeps the small map: less to download and remember
  const getThree = useThree((state) => state.get)

  useFrame(() => {
    if (asked.current) return
    const { camera, size, gl } = getThree()
    const distance = distanceBetween(useShipStore.getState().positionKm, body.positionKm)
    const { fov } = camera as PerspectiveCamera
    const radius = apparentRadiusPx(body.radiusKm, distance, fov, size.height) * gl.getPixelRatio()
    if (radius < MAP_RADIUS_PX) return
    asked.current = true
    // If it doesn't arrive, the small map stays.
    new TextureLoader().loadAsync(`/data/textures/${body.id}_4k.webp`).then(setMap, () => {})
  })

  return map
}
