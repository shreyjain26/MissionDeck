import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { fetchHealth } from '../src/api/health'
import ApiStatus from '../src/cockpit/ApiStatus'

vi.mock('../src/api/health')

test('shows "checking…" and then the API status', async () => {
  vi.mocked(fetchHealth).mockResolvedValue('ok')
  render(<ApiStatus />)

  expect(screen.getByText('API: checking…')).toBeTruthy()
  expect(await screen.findByText('API: ok')).toBeTruthy()
})

test('shows "offline" when the check fails', async () => {
  vi.mocked(fetchHealth).mockRejectedValue(new Error('no API'))
  render(<ApiStatus />)

  expect(await screen.findByText('API: offline')).toBeTruthy()
})
