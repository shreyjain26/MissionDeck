const TIMEOUT_MS = 5000

// Vite's dev proxy forwards /api/health to FastAPI's /health.
// Throws if the API is down, too slow, or answers with anything but "ok".
export async function fetchHealth(): Promise<string> {
  const response = await fetch('/api/health', {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Health check failed: ${response.status}`)
  const body: { status?: string } = await response.json()
  if (body.status !== 'ok') throw new Error('Unexpected health response')
  return body.status
}
