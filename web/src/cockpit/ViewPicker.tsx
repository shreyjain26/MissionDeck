import { useShipStore } from '../ship/shipStore'
import { loadStars } from '../world/stars'
import { VIEWS, viewOfStar } from '../world/views'

const BETELGEUSE = 9 // its place in stars.bin, checked in tests/stars.test.ts

export default function ViewPicker() {
  const jumpTo = useShipStore((state) => state.jumpTo)

  const visitBetelgeuse = async () => {
    jumpTo(viewOfStar(await loadStars(), BETELGEUSE, 'Betelgeuse'))
  }

  return (
    <>
      {VIEWS.map((view) => (
        <button key={view.name} type="button" onClick={() => jumpTo(view)}>
          {view.name}
        </button>
      ))}
      <button type="button" onClick={visitBetelgeuse}>
        Betelgeuse up close
      </button>
    </>
  )
}
