import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import ConstellationPicker from '../src/cockpit/ConstellationPicker'
import { useDisplayStore } from '../src/scene/displayStore'
import { useShipStore } from '../src/ship/shipStore'
import { setLoadedStars } from '../src/world/stars'
import { fakeStars } from './fakeStars'

test('choosing one shows only that one and turns the ship to it', async () => {
  setLoadedStars(fakeStars(...Array.from({ length: 9_100 }, () => [0, 100, 0, 1, 1e6])))
  render(<ConstellationPicker />)
  const menu = screen.getByRole('combobox', { name: 'Constellation' })
  expect(menu.querySelectorAll('optgroup option')).toHaveLength(88)

  fireEvent.change(menu, { target: { value: 'Ori' } })
  expect(useDisplayStore.getState().constellations).toBe('Ori')
  await waitFor(() => expect(useShipStore.getState().trip?.destination.name).toBe('Orion'))
})

test('None hides them without moving the ship', () => {
  render(<ConstellationPicker />)
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'none' } })
  expect(useDisplayStore.getState().constellations).toBe('none')
  expect(useShipStore.getState().trip).toBeNull()
})
