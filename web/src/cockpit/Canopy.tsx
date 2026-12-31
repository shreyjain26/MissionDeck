import styles from './Canopy.module.css'

// The outlines of the cabin, on a drawing 1600 wide. The left half; the right one is mirrored.
const PILLAR = 'M0 0H205C120 38 38 128 0 268Z' // the frame above and beside the window
const PILLAR_EDGE = 'M205 0C120 38 38 128 0 268'
const PILLAR_EDGE_OUTER = 'M172 0C98 36 30 110 0 222'
const SILL = 'M0 26C70 74 150 82 262 84C420 88 560 96 800 96'
const SILL_LOWER = 'M0 46C76 90 160 96 262 98C420 101 560 110 800 110'
const CONSOLE = 'M250 190C420 142 610 132 800 132'
const DESK = `${SILL}V190H0Z`

function Half({ mirrored = false }: { mirrored?: boolean }) {
  return (
    <div className={styles.half} data-mirrored={mirrored}>
      <svg className={styles.pillar} viewBox="0 0 205 268" preserveAspectRatio="none">
        <path className={styles.metal} d={PILLAR} />
        <path className={styles.litMetal} fill="url(#pillar-lit)" d={PILLAR} />
        <path className={styles.seam} d="M60 0L42 118M0 120L70 82M120 0L104 52" />
        <path className={styles.coolRim} d={PILLAR_EDGE_OUTER} />
        <path className={styles.warmGlow} d={PILLAR_EDGE} />
        <path className={styles.rim} d={PILLAR_EDGE} />
      </svg>
      <svg className={styles.desk} viewBox="0 0 800 190" preserveAspectRatio="none">
        <path className={styles.metal} d={DESK} />
        <path className={styles.litMetal} fill="url(#desk-lit)" d={DESK} />
        <path className={styles.seam} d="M120 80L80 190M330 86L300 190M560 95L548 190" />
        <path className={styles.warmGlow} d={SILL_LOWER} />
        <path className={styles.rim} stroke="url(#sill)" d={SILL} />
        <path className={styles.coolRim} d={SILL_LOWER} />
        <path className={styles.coolRim} d={CONSOLE} />
      </svg>
      <span className={styles.projector} />
      <span className={styles.lampHead} />
    </div>
  )
}

// The cabin around the window: the frame, the dashboard and the lamps. There are two layers of
// metal, one in the dark and one lit by the lamps, and the light switch fades between them.
export default function Canopy() {
  return (
    <div className={styles.canopy} aria-hidden="true">
      <svg className={styles.paints}>
        <linearGradient id="pillar-lit" x1="0" y1="0" x2="0.75" y2="0.75">
          <stop offset="0" stopColor="#5d6673" />
          <stop offset="0.45" stopColor="#8e8b86" />
          <stop offset="0.72" stopColor="#d8bd97" />
          <stop offset="1" stopColor="#6b5a48" />
        </linearGradient>
        <linearGradient id="desk-lit" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#e3c096" />
          <stop offset="0.3" stopColor="#8d8579" />
          <stop offset="0.65" stopColor="#474d58" />
          <stop offset="1" stopColor="#252a33" />
        </linearGradient>
        <linearGradient id="sill">
          <stop offset="0" stopColor="#ffd9b0" />
          <stop offset="0.25" stopColor="#8b8f9d" />
          <stop offset="0.7" stopColor="#a9c4e6" />
          <stop offset="1" stopColor="#d5e9ff" />
        </linearGradient>
      </svg>
      <div className={styles.lamplight} />
      <Half />
      <Half mirrored />
    </div>
  )
}
