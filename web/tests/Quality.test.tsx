import { PerformanceMonitor } from '@react-three/drei'
import { create } from '@react-three/test-renderer'
import { act } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { QUALITY, fpsBounds, useDisplayStore } from '../src/scene/displayStore'
import Quality from '../src/scene/Quality'

vi.mock('@react-three/drei', () => ({ PerformanceMonitor: vi.fn(() => null) }))
beforeEach(() => void vi.stubGlobal('devicePixelRatio', 3))

test('a slow device gets a simpler picture step by step, and a faster one a better picture', async () => {
  await create(<Quality />)
  const { onDecline, onIncline } = vi.mocked(PerformanceMonitor).mock.lastCall![0]
  const quality = () => useDisplayStore.getState().quality

  await act(async () => onIncline!({} as never))
  expect(quality()).toBe(0) // already the best
  await act(async () => onDecline!({} as never))
  expect(quality()).toBe(1)
  for (const _ of QUALITY) await act(async () => onDecline!({} as never))
  expect(quality()).toBe(QUALITY.length - 1)
  await act(async () => onIncline!({} as never))
  expect(quality()).toBe(QUALITY.length - 2)
})

test('each step is as sharp as the one before, or less, and the glow goes before the last one', () => {
  const sharpness = QUALITY.map((step) => step.sharpness)
  expect(sharpness).toEqual([...sharpness].sort((a, b) => b - a))
  expect(QUALITY[0].glow).toBe(true)
  expect(QUALITY.at(-2)!.glow).toBe(false)
})

test('a normal 60 Hz screen can still reach "fast enough"', () => {
  expect(fpsBounds(60)[1]).toBeLessThan(60)
  expect(fpsBounds(120)[1]).toBeLessThan(120)
})

test('the picture keeps its quality when screenshots are compared', async () => {
  vi.mocked(PerformanceMonitor).mockClear()
  window.history.replaceState(null, '', '/?fixed-quality')
  await create(<Quality />)
  expect(PerformanceMonitor).not.toHaveBeenCalled()
  window.history.replaceState(null, '', '/')
})
