import { act, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import Cockpit from '../src/cockpit/Cockpit'
import { useMissionClock } from '../src/mission/missionClock'
import { useShipStore } from '../src/ship/shipStore'

// Each part has its own test.
vi.mock('../src/cockpit/Navigation', () => ({ default: () => null }))
vi.mock('../src/cockpit/Comms', () => ({ default: () => null }))

test('puts the cabin and its instruments around the view', () => {
  render(<Cockpit>the view</Cockpit>)
  expect(screen.getByText('the view')).toBeTruthy()
  const panels = screen.getAllByRole('region').map((panel) => panel.getAttribute('aria-label'))
  expect(panels).toEqual(['Navigation', 'Comms'])
  expect(screen.getByRole('button', { name: 'Cabin lights' })).toBeTruthy()
  expect(screen.getByRole('status').textContent).toContain('Orbit stable')
})

test('goes dim when the Eagle has landed, but never hides a warning', () => {
  const { container } = render(<Cockpit>the view</Cockpit>)
  const dimmed = () => container.querySelector('main')!.dataset.dimmed
  expect(dimmed()).toBe('false')
  act(() => useMissionClock.setState({ missionId: 'apollo11-landing', seconds: 1_095, playing: true }))
  expect(dimmed()).toBe('true')
  act(() => useShipStore.setState({ warning: 'Moon' }))
  expect(dimmed()).toBe('false')
})
