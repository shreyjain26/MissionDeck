import { Stats } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { getBody } from '../world/bodies'
import { KM_PER_UNIT } from '../world/coords'
import { SITES } from '../world/sites'
import Constellations from './Constellations'
import Flight from './Flight'
import Halo from './Halo'
import LandingSite from './LandingSite'
import Layers from './Layers'
import NearStar from './NearStar'
import Planet from './Planet'
import PointerControls from './PointerControls'
import Stars from './Stars'
import Sun from './Sun'

const earth = getBody('earth')
const mars = getBody('mars')

// Everything inside <Canvas> is a Three.js object, not an HTML element.
// <Suspense> lets each part appear as soon as its own files have arrived.
export default function Scene() {
  const sky = (
    <Suspense fallback={null}>
      <Stars />
      <Constellations />
    </Suspense>
  )
  return (
    <Canvas
      // The camera is the ship, always at (0, 0, 0). near and far are in units of 1,000 km.
      camera={{ position: [0, 0, 0], fov: 50, near: 1e-5, far: 1e7 }}
      gl={{ logarithmicDepthBuffer: true }}
    >
      <Flight />
      <Layers stars={sky}>
        <ambientLight intensity={0.12} /> {/* so night sides aren't completely black */}
        <Sun />
        <Suspense fallback={null}>
          <Planet body={earth} spins>
            <Halo kind="earth" radius={earth.radiusKm / KM_PER_UNIT} bodyKm={earth.positionKm} />
          </Planet>
        </Suspense>
        <Suspense fallback={null}>
          {/* The Moon doesn't spin: it always shows Earth the same side. */}
          <Planet body={getBody('moon')}>
            {SITES.map((site) => (
              <LandingSite key={site.id} site={site} />
            ))}
          </Planet>
        </Suspense>
        <Suspense fallback={null}>
          <Planet body={mars} spins>
            <Halo kind="mars" radius={mars.radiusKm / KM_PER_UNIT} bodyKm={mars.positionKm} />
          </Planet>
        </Suspense>
        <Suspense fallback={null}>
          <NearStar />
        </Suspense>
      </Layers>
      <PointerControls />
      {import.meta.env.DEV && <Stats />}
    </Canvas>
  )
}
