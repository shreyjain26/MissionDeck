import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import ConstellationToggle from '../src/cockpit/ConstellationToggle'
import { useDisplayStore } from '../src/scene/displayStore'

test('hides the constellations and changes its own text', () => {
  render(<ConstellationToggle />)
  fireEvent.click(screen.getByRole('button', { name: 'Hide constellations' }))

  expect(useDisplayStore.getState().showConstellations).toBe(false)
  expect(screen.getByRole('button', { name: 'Show constellations' })).toBeTruthy()
})
