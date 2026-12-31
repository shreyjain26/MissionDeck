import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { fetchHealth } from '../src/api/health'
import App from '../src/App'
import Scene from '../src/scene/Scene'

// jsdom can't draw 3D, so a stand-in replaces the scene here. The real one is
// checked by the screenshot job.
vi.mock('../src/scene/Scene')
vi.mock('../src/api/health')

test('shows the scene and the controls', async () => {
  vi.mocked(fetchHealth).mockResolvedValue('ok')
  vi.mocked(Scene).mockReturnValue(<div>3D scene</div>)
  render(<App />)

  expect(screen.getByText('3D scene')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Stop spin' })).toBeTruthy()
  expect(await screen.findByText('API: ok')).toBeTruthy()
})

test('keeps the page up when the 3D view crashes', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // React logs the crash
  vi.mocked(fetchHealth).mockResolvedValue('ok')
  vi.mocked(Scene).mockImplementation(() => {
    throw new Error('Error creating WebGL context')
  })
  render(<App />)

  expect(screen.getByRole('alert').textContent).toContain("couldn't start")
  expect(screen.getByRole('button', { name: 'Stop spin' })).toBeTruthy()
  expect(await screen.findByText('API: ok')).toBeTruthy()
})
