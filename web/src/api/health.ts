// Vite's dev proxy forwards /api/health to FastAPI's /health.
export async function fetchHealth(): Promise<string> {
  const response = await fetch('/api/health')
  if (!response.ok) throw new Error(`Health check failed: ${response.status}`)
  const body: { status: string } = await response.json()
  return body.status
}
