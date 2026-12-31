import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import Icon from '../src/cockpit/Icon'

test('is hidden from screen readers, because the button next to it has a name', () => {
  const { container } = render(<Icon name="comms" />)
  expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
})
