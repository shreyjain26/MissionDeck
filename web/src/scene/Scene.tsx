import { OrbitControls, Stats } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import SpinningCube from './SpinningCube'

// Everything inside <Canvas> is a Three.js object, not an HTML element.
export default function Scene() {
  return (
    <Canvas camera={{ position: [3, 2, 4], fov: 50 }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[4, 6, 3]} intensity={2.5} />
      <SpinningCube size={1.5} color="#5b8cff" />
      <OrbitControls />
      {import.meta.env.DEV && <Stats />}
    </Canvas>
  )
}
