import { expect, test } from 'vitest'
import { hazardsAlong } from '../src/ship/hazards'
import { type Path, planPath, pointAt } from '../src/ship/path'
import { type Hazard, safetyRadius, warningRadius } from '../src/ship/safety'
import type { MutablePosition, Position } from '../src/world/coords'
import { DESTINATIONS } from '../src/world/destinations'
import { distanceBetween } from '../src/world/vec'
import { makeRandom, randomDirection } from './random'

const ball: Hazard = { name: 'Ball', centreKm: [0, 0, 0], radiusKm: 100, isStar: false }

/** The smallest distance to a hazard along the path, checking every piece closely. */
function closestApproach(path: Path, hazard: Hazard): number {
  const at: MutablePosition = [0, 0, 0]
  let closest = Infinity
  let done = 0
  for (const piece of path.pieces) {
    for (let i = 0; i <= 200; i++) {
      pointAt(path, done + (piece.length * i) / 200, 'start', at)
      closest = Math.min(closest, distanceBetween(at, hazard.centreKm))
    }
    if (piece.kind === 'line') {
      // The closest point of a straight line, exactly.
      const [from, to] = [piece.from, piece.to]
      const way = to.map((km, axis) => km - from[axis])
      const toCentre = hazard.centreKm.map((km, axis) => km - from[axis])
      const along =
        way.reduce((sum, part, axis) => sum + part * toCentre[axis], 0) / piece.length ** 2
      const t = Math.max(0, Math.min(1, along))
      const nearest = from.map((km, axis) => km + way[axis] * t) as unknown as Position
      closest = Math.min(closest, distanceBetween(nearest, hazard.centreKm))
    }
    done += piece.length
  }
  return closest
}

test('flies straight when nothing is in the way', () => {
  const path = planPath([500, 0, 0], [500, 300, 0], [ball])
  expect(path.pieces).toHaveLength(1)
  expect(path.length).toBeCloseTo(300)
})

test('goes around a ball in the way, without any sharp corner', () => {
  const path = planPath([-1000, 1, 0], [1000, 0, 0], [ball])
  expect(path.pieces.map((piece) => piece.kind)).toEqual(['line', 'arc', 'line'])
  expect(path.length).toBeLessThan(2050) // hardly longer than straight through

  const a: MutablePosition = [0, 0, 0]
  const b: MutablePosition = [0, 0, 0]
  const c: MutablePosition = [0, 0, 0]
  for (let km = 5; km < path.length - 5; km += 1) {
    pointAt(path, km - 1, 'start', a)
    pointAt(path, km, 'start', b)
    pointAt(path, km + 1, 'start', c)
    // Each step continues in almost the same direction as the one before.
    expect(distanceBetween(a, c)).toBeGreaterThan(1.999)
  }
})

test('measuring from the start or from the end gives the same places', () => {
  const path = planPath([-1000, 1, 0], [1000, 0, 0], [ball])
  const a: MutablePosition = [0, 0, 0]
  const b: MutablePosition = [0, 0, 0]
  for (let share = 0; share <= 1; share += 0.05) {
    pointAt(path, path.length * share, 'start', a)
    pointAt(path, path.length * (1 - share), 'end', b)
    expect(distanceBetween(a, b)).toBeLessThan(1e-6)
  }
})

test('random trips around one ball never enter its safety radius', () => {
  const random = makeRandom(2)
  for (let i = 0; i < 1_000; i++) {
    const place = () => {
      const distance = warningRadius(ball) * (1.06 + random() ** 3 * 100)
      return randomDirection(random).map((part) => part * distance) as unknown as Position
    }
    const [from, to] = [place(), place()]
    const path = planPath(from, to, [ball])
    expect(closestApproach(path, ball)).toBeGreaterThan(safetyRadius(ball))
    const end: MutablePosition = [0, 0, 0]
    pointAt(path, 0, 'end', end)
    expect(end).toEqual(to)
  }
})

const pairs = DESTINATIONS.flatMap((from) =>
  DESTINATIONS.filter((to) => to !== from).map((to) => [from, to] as const),
)
test('every route between two real destinations stays outside every safety radius', () => {
  expect(pairs).toHaveLength(12 * 11)
  for (const [from, to] of pairs) {
    const hazards = hazardsAlong(from.arrivalKm, to.arrivalKm)
    const path = planPath(from.arrivalKm, to.arrivalKm, hazards)
    for (const hazard of hazards) {
      expect(
        closestApproach(path, hazard) / safetyRadius(hazard),
        `${from.name} to ${to.name}, past ${hazard.name}`,
      ).toBeGreaterThan(1)
    }
  }
})

test('leaving from deep inside the warning zone goes up first', () => {
  const low = safetyRadius(ball) * 1.01
  const path = planPath([low, 0, 0], [-1000, 0, 0], [ball])
  expect(closestApproach(path, ball)).toBeGreaterThanOrEqual(low - 1e-6)
})
