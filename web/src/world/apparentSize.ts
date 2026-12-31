/** How big a ball looks: its radius on screen, in pixels. */
export function apparentRadiusPx(
  radius: number,
  distance: number, // same unit as the radius
  fovDegrees: number,
  screenHeightPx: number,
): number {
  const halfScreen = Math.tan((fovDegrees * Math.PI) / 360)
  return ((radius / distance) * (screenHeightPx / 2)) / halfScreen
}
