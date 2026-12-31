import type { StarData } from '../src/world/stars'

/** Star data made from [x, y, z, absolute magnitude, radius in km], with the Sun at the end. */
export function fakeStars(...stars: number[][]): StarData {
  const all = [...stars, [0, 0, 0, 4.83, 695_700]]
  return {
    positions: new Float32Array(all.flatMap(([x, y, z]) => [x, y, z])),
    absoluteMagnitudes: new Float32Array(all.map((star) => star[3])),
    radiiKm: new Float32Array(all.map((star) => star[4])),
    colors: new Float32Array(all.length * 3).fill(1),
  }
}
