import { getJson } from './client'
import type { Health } from './types'

/** Throws if the API is down, or answers with anything but "ok". */
export async function fetchHealth(): Promise<string> {
  const { status } = await getJson<Partial<Health>>('/health')
  if (status !== 'ok') throw new Error('Unexpected health response')
  return status
}
