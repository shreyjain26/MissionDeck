import { Color } from 'three'
import { starColor } from './starColor'

const FLOATS_PER_STAR = 6 // x, y, z, magnitude, colour index, radius
const BYTES_PER_FLOAT = 4

// stars.bin leaves the Sun out, but from far away it looks like any other star.
const SUN = { absoluteMagnitude: 4.83, colorIndex: 0.65, radiusKm: 695_700 }

export type StarData = {
  positions: Float32Array // x, y, z of each star, in parsecs from the Sun
  absoluteMagnitudes: Float32Array
  colors: Float32Array // red, green, blue of each star
  radiiKm: Float32Array // estimated from brightness and colour
}

/**
 * Reads stars.bin (its layout is described in pipeline/stars.py) and adds the Sun at the end.
 *
 * The file says how bright each star looks from the Sun. That changes when the ship
 * travels, so we store the absolute magnitude instead: the brightness from 10 parsecs away.
 */
export function parseStars(buffer: ArrayBuffer): StarData {
  if (buffer.byteLength === 0 || buffer.byteLength % (FLOATS_PER_STAR * BYTES_PER_FLOAT) !== 0) {
    throw new Error('stars.bin is missing or damaged. Run: uv run python -m pipeline.build')
  }
  const values = new Float32Array(buffer)
  const count = values.length / FLOATS_PER_STAR

  const positions = new Float32Array((count + 1) * 3) // the extra star stays at 0, 0, 0: the Sun
  positions.set(values.subarray(0, count * 3))
  const absoluteMagnitudes = new Float32Array(count + 1)
  const colors = new Float32Array((count + 1) * 3)
  const radiiKm = new Float32Array(count + 1)
  radiiKm.set(values.subarray(count * 5))
  const color = new Color()

  for (let i = 0; i < count; i++) {
    const parsecs = Math.hypot(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2])
    absoluteMagnitudes[i] = values[count * 3 + i] - 5 * Math.log10(parsecs / 10)
    starColor(values[count * 4 + i], color).toArray(colors, i * 3)
  }
  absoluteMagnitudes[count] = SUN.absoluteMagnitude
  radiiKm[count] = SUN.radiusKm
  starColor(SUN.colorIndex, color).toArray(colors, count * 3)

  return { positions, absoluteMagnitudes, colors, radiiKm }
}

let loading: Promise<StarData> | undefined
let loaded: StarData | undefined

/** Downloads stars.bin once; everyone who asks gets the same stars. */
export function loadStars(): Promise<StarData> {
  loading ??= fetch('/data/stars.bin')
    .then((response) => response.arrayBuffer())
    .then((buffer) => (loaded = parseStars(buffer)))
  return loading
}

/** The stars, or undefined while they are still downloading. For code that can't wait. */
export function loadedStars(): StarData | undefined {
  return loaded
}

/** For tests: use these stars instead of downloading them. */
export function setLoadedStars(stars: StarData | undefined): void {
  loaded = stars
  loading = stars && Promise.resolve(stars)
}

let loadingNames: Promise<Map<number, string>> | undefined

/** The names of the few hundred stars that have one, by star index. */
export function loadStarNames(): Promise<Map<number, string>> {
  loadingNames ??= fetch('/data/stars_meta.json')
    .then((response) => response.json())
    .then((meta: { names: { index: number; name: string }[] }) => {
      return new Map(meta.names.map(({ index, name }) => [index, name]))
    })
  return loadingNames
}

/** The index of the star closest to a point, given in parsecs. Leaves out the Sun. */
export function nearestStar({ positions }: StarData, x: number, y: number, z: number): number {
  let nearest = 0
  let shortest = Infinity
  for (let i = 0; i < positions.length / 3 - 1; i++) {
    const dx = positions[i * 3] - x
    const dy = positions[i * 3 + 1] - y
    const dz = positions[i * 3 + 2] - z
    const distance = dx * dx + dy * dy + dz * dz // squared: enough to compare
    if (distance < shortest) {
      shortest = distance
      nearest = i
    }
  }
  return nearest
}
