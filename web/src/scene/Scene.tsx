import { Stats } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { getBody } from '../world/bodies'
import { SITES } from '../world/sites'
import Constellations from './Constellations'
import { useDisplayStore } from './displayStore'
import LandingSite from './LandingSite'
import Layers from './Layers'
import LookAround from './LookAround'
import NearStar from './NearStar'
import Planet from './Planet'
import Stars from './Stars'
import Sun from './Sun'

// Everything inside <Canvas> is a Three.js object, not an HTML element.
// <Suspense> lets each part appear as soon as its own files have arrived.
export default function Scene() {
  const showConstellations = useDisplayStore((state) => state.showConstellations)

  const sky = (
    <Suspense fallback={null}>
      <Stars />
      {showConstellations && <Constellations />}
    </Suspense>
  )
  return (
    <Canvas
      // The camera is the ship, always at (0, 0, 0). near and far are in units of 1,000 km.
      camera={{ position: [0, 0, 0], fov: 50, near: 1e-5, far: 1e7 }}
      gl={{ logarithmicDepthBuffer: true }}
    >
      <Layers stars={sky}>
        <ambientLight intensity={0.12} /> {/* so night sides aren't completely black */}
        <Sun />
        <Suspense fallback={null}>
          <Planet body={getBody('earth')} spins />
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
          <Planet body={getBody('mars')} spins />
        </Suspense>
        <Suspense fallback={null}>
          <NearStar />
        </Suspense>
      </Layers>
      <LookAround />
      {import.meta.env.DEV && <Stats />}
    </Canvas>
  )
}
