import { render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { fetchDestinations } from '../src/api/client'
import { fetchHealth } from '../src/api/health'
import App from '../src/App'
import Scene from '../src/scene/Scene'

// jsdom can't draw 3D, so a stand-in replaces the scene here. The real one is
// checked by the screenshot job.
vi.mock('../src/scene/Scene', () => ({ default: vi.fn() }))
// The debug panel loads late. Visitors never get it.
vi.mock('../src/scene/DebugPanel', () => ({ default: () => null }))
vi.mock('../src/api/health')
vi.mock('../src/api/client')
beforeEach(() => void vi.mocked(fetchDestinations).mockRejectedValue(new Error('offline')))

test('shows the scene and the controls', async () => {
  vi.mocked(fetchHealth).mockResolvedValue('ok')
  vi.mocked(Scene).mockReturnValue(<div>3D scene</div>)
  render(<App />)

  expect(await screen.findByText('3D scene')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Earth' })).toBeTruthy()
  expect(await screen.findByText('API: ok')).toBeTruthy()
})

test('keeps the page up when the 3D view crashes', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // React logs the crash
  vi.mocked(fetchHealth).mockResolvedValue('ok')
  vi.mocked(Scene).mockImplementation(() => {
    throw new Error('Error creating WebGL context')
  })
  render(<App />)

  expect((await screen.findByRole('alert')).textContent).toContain("couldn't start")
  expect(screen.getByRole('button', { name: 'Earth' })).toBeTruthy()
  expect(await screen.findByText('API: ok')).toBeTruthy()
})
