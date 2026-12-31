import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { useCubeStore } from '../src/scene/cubeStore'
import SpinToggle from '../src/cockpit/SpinToggle'

test('clicking changes the store and the label', () => {
  render(<SpinToggle />)

  fireEvent.click(screen.getByRole('button', { name: 'Stop spin' }))
  expect(useCubeStore.getState().spinning).toBe(false)

  fireEvent.click(screen.getByRole('button', { name: 'Start spin' }))
  expect(useCubeStore.getState().spinning).toBe(true)
})
