import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import Cockpit from '../src/cockpit/Cockpit'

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
