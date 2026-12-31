import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import Panel from '../src/cockpit/Panel'

test('the title is a button that hides and shows the panel', () => {
  render(
    <Panel id="comms" title="Comms">
      <p>Inside</p>
    </Panel>,
  )
  const title = screen.getByRole('button', { name: 'Comms' })
  expect(title.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByText('Inside')).toBeTruthy()
  fireEvent.click(title)
  expect(title.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByText('Inside')).toBeNull()
})
