import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { fetchDestinations } from '../src/api/client'
import type { Destination } from '../src/api/types'
import DestinationMenu from '../src/cockpit/DestinationMenu'
import { useDisplayStore } from '../src/scene/displayStore'
import { useShipStore } from '../src/ship/shipStore'
import { DESTINATIONS } from '../src/world/destinations'

vi.mock('../src/api/client')
beforeEach(() => void vi.mocked(fetchDestinations).mockRejectedValue(new Error('offline')))

const choose = (id: string) =>
  fireEvent.change(screen.getByRole('combobox', { name: 'Fly to' }), { target: { value: id } })

test('works without the API, and choosing a place starts a trip', () => {
  render(<DestinationMenu />)
  const menu = screen.getByRole('combobox', { name: 'Fly to' })
  expect(menu.querySelectorAll('optgroup option')).toHaveLength(DESTINATIONS.length)
  expect(screen.getByRole('group', { name: 'TRAPPIST-1' }).children).toHaveLength(8)

  choose('saturn')
  expect(useShipStore.getState().trip?.destination.id).toBe('saturn')
  expect(useDisplayStore.getState().constellations).toBe('all')
})

test('the far view of Orion hides the other constellations', () => {
  render(<DestinationMenu />)
  choose('orion-from-50-parsecs')
  expect(useDisplayStore.getState().constellations).toBe('Ori')
})

test('shows the list from the API once it arrives', async () => {
  const place: Destination = {
    id: 'new',
    kind: 'body',
    group: 'New group',
    name: 'New place',
    fact: 'From the API.',
    arrival_km: [9e9, 0, 0],
    look_at_km: [9e9, 1e5, 0],
    radius_km: 100,
    constellation: null,
  }
  vi.mocked(fetchDestinations).mockResolvedValue([place])
  render(<DestinationMenu />)
  await screen.findByRole('option', { name: 'New place' })
  choose('new')
  expect(useShipStore.getState().trip?.destination.arrivalKm).toEqual([9e9, 0, 0])
})
