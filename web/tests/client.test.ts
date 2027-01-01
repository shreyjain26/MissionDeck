import { expect, test, vi } from 'vitest'
import { searchTranscripts } from '../src/api/client'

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

test('an error from the API is an error here', async () => {
  stubFetch({ detail: 'missing' }, 503)
  await expect(searchTranscripts('go')).rejects.toThrow('503')
})

test('a built site without an API address does not ask anyone', async () => {
  const fetchMock = stubFetch([])
  const clientIn = async (dev: boolean, url: string) => {
    vi.resetModules()
    vi.stubEnv('DEV', dev)
    vi.stubEnv('VITE_API_URL', url)
    return import('../src/api/client')
  }
  await expect((await clientIn(false, '')).searchTranscripts('go')).rejects.toThrow('no API')
  expect(fetchMock).not.toHaveBeenCalled()

  await (await clientIn(false, 'https://api.example')).searchTranscripts('go')
  expect(fetchMock.mock.calls[0][0]).toBe('https://api.example/search?q=go')
  vi.unstubAllEnvs()
})
