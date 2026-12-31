import { Leva, button, folder, useControls } from 'leva'
import { useShipStore } from '../ship/shipStore'
import { DESTINATIONS } from '../world/destinations'
import styles from './DevTools.module.css'
import { useDisplayStore } from './displayStore'

const { starBrightness, bloom } = useDisplayStore.getInitialState()

// Only for development: App.tsx leaves it out of the live site.
export default function DebugPanel() {
  useControls({
    starBrightness: {
      value: starBrightness,
      min: 0,
      max: 3,
      onChange: (value: number) => useDisplayStore.setState({ starBrightness: value }),
    },
    bloom: {
      value: bloom,
      min: 0,
      max: 3,
      onChange: (value: number) => useDisplayStore.setState({ bloom: value }),
    },
    'Jump to': folder(
      Object.fromEntries(
        DESTINATIONS.map((destination) => [
          destination.name,
          button(() => {
            useShipStore.getState().flyTo(destination)
            useShipStore.getState().skipTrip()
          }),
        ]),
      ),
    ),
  })
  return (
    <div className={styles.debug}>
      <Leva collapsed fill />
    </div>
  )
}
