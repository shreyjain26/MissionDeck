import type { Destination, Mission, SearchResult, Utterance } from './types'

const TIMEOUT_MS = 5000

/**
 * Asks the API for something. Vite's dev proxy forwards /api/... to FastAPI.
 * Throws if the API is down, too slow, or answers with something that isn't JSON.
 */
export async function getJson<Answer>(path: string): Promise<Answer> {
  const response = await fetch(`/api${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}`)
  return response.json()
}

export const fetchDestinations = () => getJson<Destination[]>('/destinations')

export const fetchMission = (id: string) => getJson<Mission>(`/missions/${id}`)

/** What was said between two moments, in seconds into the recording. */
export function fetchUtterances(missionId: string, from: number, to: number) {
  const query = new URLSearchParams({ from: String(from), to: String(to) })
  return getJson<Utterance[]>(`/missions/${missionId}/utterances?${query}`)
}

export function searchTranscripts(words: string) {
  return getJson<SearchResult[]>(`/search?${new URLSearchParams({ q: words })}`)
}
