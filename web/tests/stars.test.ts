import { beforeEach, expect, test, vi } from 'vitest'
import { nearestStar, parseStars } from '../src/world/stars'

// Two stars laid out like stars.bin: positions, magnitudes, colour indices, radii.
const file = new Float32Array([0, 0, 10, 0, 100, 0, 1, 2, -0.3, 1.6, 5e6, 7e6]).buffer

beforeEach(() => vi.resetModules()) // loadStars remembers its answer

test('keeps the positions and adds the Sun at the end', () => {
  const { positions, radiiKm } = parseStars(file)
  expect([...positions]).toEqual([0, 0, 10, 0, 100, 0, 0, 0, 0])
  expect([...radiiKm]).toEqual([5e6, 7e6, 695_700])
})

test('works out how bright each star is from 10 parsecs', () => {
  const { absoluteMagnitudes } = parseStars(file)
  expect(absoluteMagnitudes[0]).toBeCloseTo(1) // already 10 parsecs away
  expect(absoluteMagnitudes[1]).toBeCloseTo(-3) // 10 times further: 5 magnitudes brighter
  expect(absoluteMagnitudes[2]).toBeCloseTo(4.83) // the Sun
})

test('gives each star its own colour', () => {
  const { colors } = parseStars(file)
  expect(colors).toHaveLength(9)
  expect(colors[2]).toBeGreaterThan(colors[0]) // first star: more blue than red
  expect(colors[3]).toBeGreaterThan(colors[5]) // second star: more red than blue
})

test('says what to do when the file is damaged or empty', () => {
  expect(() => parseStars(new ArrayBuffer(21))).toThrow('pipeline.build')
  expect(() => parseStars(new ArrayBuffer(0))).toThrow('pipeline.build')
})

test('finds the nearest star, but never the Sun', () => {
  const stars = parseStars(file)
  expect(nearestStar(stars, 0, 90, 0)).toBe(1)
  expect(nearestStar(stars, 0, 0, 0.1)).toBe(0)
})

test('downloads the stars only once', async () => {
  const { loadStars } = await import('../src/world/stars')
  const fetchFile = vi.fn(async () => new Response(file))
  vi.stubGlobal('fetch', fetchFile)
  expect(await loadStars()).toBe(await loadStars())
  expect(fetchFile).toHaveBeenCalledTimes(1)
})

test('knows the names of stars, by their place in the file', async () => {
  const { loadStarNames } = await import('../src/world/stars')
  const meta = { names: [{ index: 9, name: 'Betelgeuse' }] }
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(meta)))
  expect((await loadStarNames()).get(9)).toBe('Betelgeuse')
})
