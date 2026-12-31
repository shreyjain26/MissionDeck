import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import FlightStatus from '../src/cockpit/FlightStatus'
import { useShipStore } from '../src/ship/shipStore'
import { stepShip } from '../src/ship/stepShip'
import { getDestination } from '../src/world/destinations'

test('says what the ship is doing, and Skip ends a trip', () => {
  render(<FlightStatus />)
  expect(screen.getByText('At Earth')).toBeTruthy()
  expect(screen.getByText(/16,600 km from Earth/)).toBeTruthy()

  act(() => useShipStore.getState().flyTo(getDestination('mars')))
  expect(screen.getByText('Flying to Mars')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
  act(() => stepShip(0.016, 0.001, false))
  expect(screen.getByText('At Mars')).toBeTruthy()
  expect(screen.getByText(/Dust storms/)).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Fly free' }))
  expect(screen.getByText('Flying free')).toBeTruthy()
})
