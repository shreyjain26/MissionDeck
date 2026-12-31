import { Color } from 'three'

// A star's colour index says how blue (low) or red (high) it is.
// These are the usual screen colours for each type of star.
const STEPS: [colorIndex: number, color: Color][] = [
  [-0.3, new Color('#9bb0ff')], // hot and blue
  [0.0, new Color('#cad7ff')], // Vega, Sirius
  [0.35, new Color('#f8f7ff')],
  [0.65, new Color('#fff4ea')], // the Sun
  [1.0, new Color('#ffd2a1')],
  [1.6, new Color('#ffb070')], // cool and orange: Betelgeuse
  [2.4, new Color('#ff9c62')], // the smallest and coolest: TRAPPIST-1
]

/** Turns a colour index into a screen colour, blending between the steps above. */
export function starColor(colorIndex: number, out: Color): Color {
  const next = STEPS.findIndex(([step]) => colorIndex < step)
  if (next === 0) return out.copy(STEPS[0][1])
  if (next === -1) return out.copy(STEPS[STEPS.length - 1][1])

  const [lowIndex, lowColor] = STEPS[next - 1]
  const [highIndex, highColor] = STEPS[next]
  return out.lerpColors(lowColor, highColor, (colorIndex - lowIndex) / (highIndex - lowIndex))
}
