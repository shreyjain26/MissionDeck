import type { Destination, SearchResult } from './types'

const TIMEOUT_MS = 5000

/**
 * Where the API is. Set VITE_API_URL when building the site to use one. Without it, a built site
 * has no API (null) and uses what is built in; `pnpm dev` uses the one on this computer.
 */
export const API_URL: string | null =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api' : null)

/**
 * Asks the API for something. In development, Vite forwards /api/... to FastAPI.
 * Throws if the API is down, too slow, or answers with something that isn't JSON.
 */
export async function getJson<Answer>(path: string): Promise<Answer> {
  if (API_URL === null) throw new Error('This site has no API')
  const response = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}`)
  return response.json()
}

export const fetchDestinations = () => getJson<Destination[]>('/destinations')

export function searchTranscripts(words: string) {
  return getJson<SearchResult[]>(`/search?${new URLSearchParams({ q: words })}`)
}
