import { act, render } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import TargetFrame from '../src/cockpit/TargetFrame'
import { useShipStore } from '../src/ship/shipStore'

let nextFrame = () => {}
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
    nextFrame = run
    return 1
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800)
})

test('fits around the target, above the middle, and hides when it is behind the ship', () => {
  const frame = render(<TargetFrame />).container.querySelector('div')!
  expect(frame.hidden).toBe(false)
  const size = Number.parseFloat(frame.style.width)
  expect(size).toBeGreaterThan(200)
  expect(size).toBeLessThan(600)
  const [x, y] = frame.style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number)
  expect(x + size / 2).toBeCloseTo(500, 0) // the ship starts facing Earth
  expect(y + size / 2).toBeCloseTo(800 * 0.43, 0)

  useShipStore.getState().orientation.set(0, 0, 0, 1)
  const { positionKm, orbiting } = useShipStore.getState()
  // Facing -z, with Earth far up at +z.
  act(() =>
    useShipStore.setState({
      orbiting: { ...orbiting!, lookAtKm: [positionKm[0], positionKm[1], positionKm[2] + 1e5] },
    }),
  )
  nextFrame()
  expect(frame.hidden).toBe(true)
})
