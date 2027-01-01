import { act, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import Startup from '../src/cockpit/Startup'
import { useStartup } from '../src/scene/startupStore'

test('shows what is still loading, and goes away when everything is there', () => {
  render(<Startup />)
  const said = () => screen.getAllByRole('listitem').map((item) => item.textContent)
  expect(said()).toEqual(['Cockpit ready', 'Star field loading', 'Planets loading'])
  act(() => useStartup.setState({ stars: true }))
  expect(said()).toEqual(['Cockpit ready', 'Star field ready', 'Planets loading'])
  act(() => useStartup.setState({ planets: true }))
  expect(screen.queryByRole('status')).toBeNull()
})
