import { Stats } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import Constellations from './Constellations'
import styles from './DevTools.module.css'
import Exoplanets from './Exoplanets'
import Flight from './Flight'
import Layers from './Layers'
import NearStar from './NearStar'
import PointerControls from './PointerControls'
import Quality from './Quality'
import SolarSystem from './SolarSystem'
import Stars from './Stars'
import { useStarSystem } from './useStarSystem'
import WorldLabels from './WorldLabels'

// Everything around another star: the star itself, and its planets if we know of any.
function OtherStars() {
  const system = useStarSystem()
  return (
    <>
      <Suspense fallback={null}>
        <NearStar />
      </Suspense>
      <Exoplanets system={system} />
      <WorldLabels system={system} />
    </>
  )
}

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
      style={{ overflow: 'clip' }} // names at the edge must never scroll the view
      gl={{ logarithmicDepthBuffer: true }}
    >
      <Flight />
      <Layers stars={sky}>
        <SolarSystem />
        <OtherStars />
      </Layers>
      <PointerControls />
      <Quality />
      {import.meta.env.DEV && <Stats className={styles.stats} />}
    </Canvas>
  )
}
