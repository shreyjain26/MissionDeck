import { expect, test, vi } from 'vitest'
import { fetchHealth } from '../src/api/health'

function stubFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

test('returns the status when the API is healthy', async () => {
  const fetchMock = stubFetch(Response.json({ status: 'ok' }))

  await expect(fetchHealth()).resolves.toBe('ok')
  expect(fetchMock.mock.calls[0][0]).toBe('/api/health')
})

test('throws on an error status', async () => {
  stubFetch(new Response('', { status: 502 }))

  await expect(fetchHealth()).rejects.toThrow('502')
})

// A static host with no API answers every unknown address with index.html.
test('throws when it gets a web page instead of JSON', async () => {
  stubFetch(new Response('<!doctype html>'))

  await expect(fetchHealth()).rejects.toThrow()
})

test('throws when the status is missing', async () => {
  stubFetch(Response.json({}))

  await expect(fetchHealth()).rejects.toThrow('Unexpected health response')
})

test('gives up when the API never answers', async () => {
  const timeout = new AbortController()
  const timeoutSpy = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal)
  vi.stubGlobal(
    'fetch',
    (_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason))
      }),
  )

  const result = fetchHealth()
  timeout.abort(new Error('timed out'))

  await expect(result).rejects.toThrow('timed out')
  expect(timeoutSpy).toHaveBeenCalledWith(5000)
})
