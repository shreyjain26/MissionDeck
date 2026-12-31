import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import ViewPicker from '../src/cockpit/ViewPicker'
import { useShipStore } from '../src/ship/shipStore'
import { getBody } from '../src/world/bodies'
import { loadStars } from '../src/world/stars'

vi.mock('../src/world/stars')

test('a click sends the ship to that view', () => {
  render(<ViewPicker />)
  fireEvent.click(screen.getByRole('button', { name: 'Moon' }))
  expect(useShipStore.getState().lookAtKm).toEqual(getBody('moon').positionKm)
})

test('visits Betelgeuse once the stars have loaded', async () => {
  vi.mocked(loadStars).mockResolvedValue({
    positions: new Float32Array(30).fill(1),
    radiiKm: new Float32Array(10).fill(5e8),
    absoluteMagnitudes: new Float32Array(10),
    colors: new Float32Array(30),
  })
  render(<ViewPicker />)
  fireEvent.click(screen.getByRole('button', { name: 'Betelgeuse up close' }))
  await waitFor(() => expect(useShipStore.getState().targetRadiusKm).toBe(5e8))
})
