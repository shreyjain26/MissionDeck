import styles from './Comms.module.css'
import Icon from './Icon'

// Only a picture of sound. The real one comes with the player in Phase 6.
const BARS = Array.from({ length: 46 }, (_, i) => {
  const swell = Math.exp(-(((i - 16) / 11) ** 2)) + 0.12
  return Math.round(2 + 24 * swell * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.4) * Math.cos(i * 0.9))))
})

// The player for the Apollo recordings. It can't play anything until Phase 6.
export default function Archive() {
  return (
    <section aria-label="Apollo archive">
      <h3 className={styles.title}>
        <Icon name="archive" /> Apollo archive
      </h3>
      <div className={styles.player}>
        <button type="button" disabled aria-label="Play">
          <svg width="12" height="14" aria-hidden="true">
            <path d="M0 0l12 7-12 7z" fill="currentColor" />
          </svg>
        </button>
        <svg viewBox="0 0 138 30" aria-hidden="true">
          {BARS.map((height, i) => (
            <rect key={i} x={i * 3} y={15 - height / 2} width="1.3" height={height} />
          ))}
        </svg>
      </div>
      <p className={styles.soon}>The Apollo recordings will play here soon.</p>
    </section>
  )
}
