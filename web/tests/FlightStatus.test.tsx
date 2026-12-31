import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import FlightStatus from '../src/cockpit/FlightStatus'
import { useShipStore } from '../src/ship/shipStore'
import { stepShip } from '../src/ship/stepShip'
import { getDestination } from '../src/world/destinations'

const doing = () => screen.getByRole('status').textContent?.trim()

test('names the target, says what the ship is doing, and Skip ends a trip', () => {
  render(<FlightStatus />)
  expect(screen.getByText('Earth')).toBeTruthy()
  expect(doing()).toBe('Orbit stable')

  act(() => useShipStore.getState().flyTo(getDestination('mars')))
  expect(screen.getByText('Mars')).toBeTruthy()
  expect(doing()).toBe('En route')
  fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
  act(() => stepShip(0.016, 0.001, false))
  expect(doing()).toBe('Orbit stable')
  expect(screen.getByText(/Dust storms/)).toBeTruthy()

  act(() => useShipStore.getState().doManoeuvre('rendezvous'))
  expect(doing()).toBe('Holding position')
  act(() => useShipStore.getState().takeControl())
  expect(doing()).toBe('Manual flight')
  expect(screen.queryByText('Mars')).toBeNull()
})

test('Stop gives back control, and a warning comes first', () => {
  render(<FlightStatus />)
  act(() => useShipStore.getState().flyTo(getDestination('mars')))
  fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
  expect(useShipStore.getState().trip).toBeNull()
  act(() => useShipStore.setState({ warning: 'Sun' }))
  expect(doing()).toBe('Too close')
})

test('says when the ship is in a wormhole', () => {
  render(<FlightStatus />)
  act(() => useShipStore.getState().flyTo(getDestination('betelgeuse')))
  expect(doing()).toBe('En route')
  act(() => {
    for (let i = 0; i < 80; i++) stepShip(0.1, i * 0.1, false)
    useShipStore.setState({}) // the ship moves without telling the panels
  })
  expect(doing()).toBe('Wormhole')
})
