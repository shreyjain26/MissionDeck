const KM_PER_LIGHT_YEAR = 9.4607e12
const LIGHT_SPEED_KM_S = 299_792.458

/** Three significant digits, in words where that's easier: 3.2 million. */
function short(value: number): string {
  for (const [size, word] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']] as const) {
    if (value >= size) return `${Number((value / size).toPrecision(3))} ${word}`
  }
  return Number(value.toPrecision(3)).toLocaleString('en')
}

export function formatDistance(km: number): string {
  return km < 0.1 * KM_PER_LIGHT_YEAR
    ? `${short(km)} km`
    : `${short(km / KM_PER_LIGHT_YEAR)} light years`
}

export function formatSpeed(kmPerSecond: number): string {
  if (kmPerSecond < 0.5) return 'Not moving'
  return kmPerSecond < LIGHT_SPEED_KM_S
    ? `${short(kmPerSecond)} km/s`
    : `${short(kmPerSecond / LIGHT_SPEED_KM_S)} × light speed`
}

/** Minutes and seconds: 17:46. */
export function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

/** Hours, minutes and seconds since launch, the way Mission Control wrote it: 102:45:59. */
export function formatMissionTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const two = (value: number) => String(Math.floor(value)).padStart(2, '0')
  return `${hours}:${two((seconds % 3600) / 60)}:${two(seconds % 60)}`
}
