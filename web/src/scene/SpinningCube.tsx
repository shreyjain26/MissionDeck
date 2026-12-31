import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh } from 'three'
import { useCubeStore } from './cubeStore'

const RADIANS_PER_SECOND = 0.6

type Props = {
  size: number
  color: string
}

export default function SpinningCube({ size, color }: Props) {
  const mesh = useRef<Mesh>(null)

  // Runs before every drawn frame. `delta` is the seconds since the last one,
  // so the cube turns at the same speed on a 60 Hz and a 120 Hz screen.
  useFrame((_, delta) => {
    if (!mesh.current || !useCubeStore.getState().spinning) return
    mesh.current.rotation.y += delta * RADIANS_PER_SECOND
  })

  return (
    <mesh ref={mesh}>
      <boxGeometry args={[size, size, size]} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}
