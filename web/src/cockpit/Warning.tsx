import { useEffect, useState } from 'react'
import { useShipStore } from '../ship/shipStore'
import { startAlarm } from './alarm'
import styles from './Warning.module.css'

export default function Warning() {
  const warning = useShipStore((state) => state.warning)
  const mode = useShipStore((state) => state.mode)
  const [muted, setMuted] = useState(false)
  const sounding = warning !== null && !muted

  useEffect(() => {
    if (sounding) return startAlarm()
  }, [sounding])

  if (warning === null) return null
  const place = warning === 'star' ? 'a star' : ['Sun', 'Moon'].includes(warning) ? `the ${warning}` : warning
  return (
    <div className={styles.warning}>
      <p role="alert">
        <strong>PROXIMITY</strong>{' '}
        {mode === 'rebound' ? `Pushing away from ${place}` : `Too close to ${place}. Slowing down`}
      </p>
      <button type="button" aria-pressed={muted} onClick={() => setMuted(!muted)}>
        {muted ? 'Turn alarm on' : 'Mute alarm'}
      </button>
    </div>
  )
}
