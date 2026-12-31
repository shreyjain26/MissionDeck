import { useCubeStore } from '../scene/cubeStore'

export default function SpinToggle() {
  const spinning = useCubeStore((state) => state.spinning)
  const toggleSpin = useCubeStore((state) => state.toggleSpin)

  return (
    <button type="button" onClick={toggleSpin}>
      {spinning ? 'Stop spin' : 'Start spin'}
    </button>
  )
}
