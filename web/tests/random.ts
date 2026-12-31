import type { Position } from '../src/world/coords'

/** The same "random" numbers on every run, so a failing test fails again. */
export function makeRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

export function randomDirection(random: () => number): Position {
  const z = random() * 2 - 1
  const angle = random() * Math.PI * 2
  const flat = Math.sqrt(1 - z * z)
  return [flat * Math.cos(angle), flat * Math.sin(angle), z]
}
