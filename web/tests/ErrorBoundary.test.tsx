import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import ErrorBoundary from '../src/ErrorBoundary'

function Crash(): never {
  throw new Error('crashed')
}

test('shows its children when nothing goes wrong', () => {
  render(<ErrorBoundary fallback="Something broke">All good</ErrorBoundary>)

  expect(screen.getByText('All good')).toBeTruthy()
})

test('shows the fallback when a child crashes', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // React logs the crash
  render(
    <ErrorBoundary fallback="Something broke">
      <Crash />
    </ErrorBoundary>,
  )

  expect(screen.getByText('Something broke')).toBeTruthy()
})
