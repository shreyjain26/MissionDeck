import { expect, test, vi } from 'vitest'
import { fetchUtterances, searchTranscripts } from '../src/api/client'

function stubFetch(answer: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json(answer, { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

test('what people type is made safe for a web address', async () => {
  const fetchMock = stubFetch([])
  await expect(searchTranscripts('go & land?')).resolves.toEqual([])
  expect(fetchMock.mock.calls[0][0]).toBe('/api/search?q=go+%26+land%3F')
})

test('asks for a part of the transcript', async () => {
  const fetchMock = stubFetch([])
  await fetchUtterances('apollo11-landing', 10, 20)
  expect(fetchMock.mock.calls[0][0]).toBe('/api/missions/apollo11-landing/utterances?from=10&to=20')
})

test('an error from the API is an error here', async () => {
  stubFetch({ detail: 'missing' }, 503)
  await expect(searchTranscripts('go')).rejects.toThrow('503')
})
