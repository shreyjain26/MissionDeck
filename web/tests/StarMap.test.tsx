import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Vector3 } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import StarMap from '../src/cockpit/StarMap'
import { useDisplayStore } from '../src/scene/displayStore'
import { faceDirection } from '../src/ship/facing'
import { useShipStore } from '../src/ship/shipStore'
import { CONSTELLATIONS } from '../src/world/constellations'
import { KM_PER_PARSEC } from '../src/world/coords'
import { MAP_HEIGHT, MAP_WIDTH, toMap } from '../src/world/skyMap'
import { setLoadedStars } from '../src/world/stars'
import { fakeStars } from './fakeStars'

// Every star of a constellation sits in its middle, 100 parsecs away.
const middles: number[][] = Array.from({ length: 9_100 }, () => [0, 0, 100, 1, 1e6])
for (const { lines, center } of CONSTELLATIONS) {
  for (const star of lines.flat()) middles[star] = [...center.map((x) => x * 100), 1, 1e6]
}
const orion = new Vector3(...CONSTELLATIONS.find(({ id }) => id === 'Ori')!.center)

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  setLoadedStars(fakeStars(...middles))
})
afterEach(() => void vi.useRealTimers())
const map = () => screen.getByRole('img')
const wait = () => act(() => vi.advanceTimersByTime(150))

test('the marker follows where the ship points', () => {
  render(<StarMap />)
  faceDirection(orion, useShipStore.getState().orientation)
  wait()
  const [x, y] = toMap(orion).map((value) => value.toFixed(1))
  expect(map().querySelector('g')!.getAttribute('transform')).toBe(`translate(${x} ${y})`)
  expect(screen.getByText('Orion', { selector: 'span' })).toBeTruthy()
})

test('clicking a constellation turns the ship to it', async () => {
  render(<StarMap />)
  // Twice as big on the screen as the map's own units.
  map().getBoundingClientRect = () => ({ left: 10, top: 20, width: MAP_WIDTH * 2, height: MAP_HEIGHT * 2 }) as DOMRect
  const [x, y] = toMap(orion)
  const spot = { clientX: 10 + x * 2, clientY: 20 + y * 2 }
  fireEvent.pointerMove(map(), spot)
  expect(screen.getByText('Turn to')).toBeTruthy()
  fireEvent.pointerUp(map(), spot)
  expect(useDisplayStore.getState().constellations).toBe('Ori')
  await waitFor(() => expect(useShipStore.getState().trip?.destination.name).toBe('Orion'))
})

test('redraws the sky after the ship has travelled to another star', () => {
  render(<StarMap />)
  const lines = () => map().querySelector('[data-chosen]')!.getAttribute('d')
  const before = lines()
  wait()
  expect(lines()).toBe(before)
  useShipStore.getState().positionKm[0] = 50 * KM_PER_PARSEC
  wait()
  expect(lines()).not.toBe(before)
})
