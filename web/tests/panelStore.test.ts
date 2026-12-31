import { afterEach, expect, test, vi } from 'vitest'
import { uncoverView, usePanelStore } from '../src/cockpit/panelStore'

afterEach(() => vi.unstubAllGlobals())
const { toggle } = usePanelStore.getState()
const openPanels = () =>
  Object.entries(usePanelStore.getState().open)
    .filter(([, open]) => open)
    .map(([id]) => id)

test('on a computer, each panel opens and closes on its own', () => {
  expect(openPanels()).toEqual(['navigation', 'comms'])
  toggle('comms')
  expect(openPanels()).toEqual(['navigation'])
  toggle('comms')
  expect(openPanels()).toHaveLength(2)
})

test('on a phone, opening one panel closes the other', () => {
  vi.stubGlobal('innerWidth', 390)
  usePanelStore.setState({ open: { navigation: true, comms: false } })
  toggle('comms')
  expect(openPanels()).toEqual(['comms'])
  toggle('comms')
  expect(openPanels()).toEqual([])
})

test('choosing a place uncovers the view on a phone, and leaves a computer alone', () => {
  uncoverView()
  expect(openPanels()).toHaveLength(2)
  vi.stubGlobal('innerWidth', 390)
  uncoverView()
  expect(openPanels()).toEqual([])
})
