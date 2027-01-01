import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { searchTranscripts } from '../src/api/client'
import type { SearchResult } from '../src/api/types'
import TranscriptSearch from '../src/cockpit/TranscriptSearch'
import { useMissionClock } from '../src/mission/missionClock'
import { stubSound } from './fakeAudio'
import { useShipStore } from '../src/ship/shipStore'

vi.mock('../src/api/client')
beforeEach(() => {
  stubSound()
  vi.useFakeTimers()
})
afterEach(() => void vi.useRealTimers())

const result = (snippet: string): SearchResult => ({
  mission: 'apollo11-landing',
  mission_title: 'Apollo 11 landing',
  site: 'apollo11',
  time: 1089,
  mission_time: 369_959,
  speaker_name: 'Neil Armstrong',
  snippet,
})
const type = (words: string) =>
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: words } })
const wait = (ms = 300) => act(() => vi.advanceTimersByTimeAsync(ms))

test('picking a result jumps to that moment and flies to the landing site', async () => {
  vi.mocked(searchTranscripts).mockResolvedValue([result('Tranquility Base here')])
  render(<TranscriptSearch />)
  type('tranq')
  await wait()
  fireEvent.click(screen.getByRole('button', { name: /102:45:59.*Neil Armstrong/ }))
  expect(useMissionClock.getState().seconds).toBe(1089)
  expect(useShipStore.getState().trip?.destination.id).toBe('apollo11')
  expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('') // back to the messages
})

test('waits until the typing pauses, and never searches for nothing', async () => {
  vi.mocked(searchTranscripts).mockResolvedValue([])
  render(<TranscriptSearch />)
  type('e')
  await wait(100)
  type('eagle')
  await wait()
  type('  ')
  await wait()
  expect(vi.mocked(searchTranscripts).mock.calls).toEqual([['eagle']])
})

test('a slow answer to an earlier search does not replace a newer one', async () => {
  let answerFirst!: (results: SearchResult[]) => void
  vi.mocked(searchTranscripts)
    .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
    .mockResolvedValueOnce([result('new')])
  render(<TranscriptSearch />)
  type('one')
  await wait()
  type('two')
  await wait()
  await act(async () => answerFirst([result('old')]))
  expect(screen.getByRole('button').textContent).toContain('new')
})

test('says so when nothing is found, and searches by itself when the API is offline', async () => {
  vi.mocked(searchTranscripts).mockResolvedValueOnce([])
  render(<TranscriptSearch />)
  type('xylophone')
  await wait()
  expect(screen.getByRole('status').textContent).toContain('Nobody said “xylophone”')

  vi.mocked(searchTranscripts).mockRejectedValueOnce(new Error('offline'))
  type('eagle')
  await wait()
  expect(screen.getByRole('button', { name: /The Eagle has landed/ })).toBeTruthy()
})
