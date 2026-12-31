import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type PerspectiveCamera, Vector3 } from 'three'
import { useShipStore } from '../ship/shipStore'
import { apparentRadiusPx } from '../world/apparentSize'
import { getBody } from '../world/bodies'
import { KM_PER_UNIT, toSolarSystemLayer } from '../world/coords'
import { getDestination } from '../world/destinations'
import { latLonToVector3, upFrom } from '../world/globe'
import type { Site } from '../world/sites'
import styles from './LandingSite.module.css'

const moon = getBody('moon')
const MOON_RADIUS = moon.radiusKm / KM_PER_UNIT
const SMALLEST_MOON_PX = 60 // on a smaller Moon, six names would cover it

// A beacon on the Moon. It's an ordinary button, so the keyboard can reach it too.
export default function LandingSite({ site }: { site: Site }) {
  const button = useRef<HTMLButtonElement>(null)
  const toMoon = useMemo(() => new Vector3(), [])
  const up = useMemo(() => upFrom(moon, site.lat, site.lon), [site])
  const position = useMemo(() => latLonToVector3(site.lat, site.lon, MOON_RADIUS), [site])

  useFrame(({ camera, size }) => {
    if (!button.current) return
    toSolarSystemLayer(moon.positionKm, useShipStore.getState().positionKm, toMoon)
    const { fov } = camera as PerspectiveCamera
    const moonPx = apparentRadiusPx(MOON_RADIUS, toMoon.length(), fov, size.height)
    // The ship is above the site's horizon when it's higher than the ground there.
    const onOurSide = -toMoon.dot(up) > MOON_RADIUS
    button.current.hidden = !onOurSide || moonPx < SMALLEST_MOON_PX
  })

  return (
    <group position={position}>
      <Html zIndexRange={[1, 0]}>
        <button
          ref={button}
          type="button"
          hidden
          className={
            site.id === 'apollo12' ? `${styles.site} ${styles.nameOnLeft}` : styles.site
          }
          title={`${site.name}. ${site.description}`}
          onClick={() => useShipStore.getState().flyTo(getDestination(site.id))}
        >
          <span className={styles.beacon} />
          {site.mission}
        </button>
      </Html>
    </group>
  )
}
