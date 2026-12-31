import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import DestinationButtons from '../src/cockpit/DestinationButtons'
import { useDisplayStore } from '../src/scene/displayStore'
import { useShipStore } from '../src/ship/shipStore'

test('a click starts a trip', () => {
  render(<DestinationButtons />)
  fireEvent.click(screen.getByRole('button', { name: 'Moon' }))
  expect(useShipStore.getState().trip?.destination.id).toBe('moon')
  expect(useDisplayStore.getState().constellations).toBe('all')
})

test('the far view of Orion hides the other constellations', () => {
  render(<DestinationButtons />)
  fireEvent.click(screen.getByRole('button', { name: 'Orion from 50 parsecs away' }))
  expect(useDisplayStore.getState().constellations).toBe('Ori')
})
