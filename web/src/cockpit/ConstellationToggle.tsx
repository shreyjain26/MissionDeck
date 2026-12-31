import { useDisplayStore } from '../scene/displayStore'

export default function ConstellationToggle() {
  const shown = useDisplayStore((state) => state.showConstellations)
  const toggle = useDisplayStore((state) => state.toggleConstellations)

  return (
    <button type="button" aria-pressed={shown} onClick={toggle}>
      {shown ? 'Hide constellations' : 'Show constellations'}
    </button>
  )
}
