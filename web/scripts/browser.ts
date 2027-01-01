// Shared by the screenshot scripts: opens Chromium and collects page errors.
import { type Page, chromium } from 'playwright'

export async function openPage(url: string, options: { calm?: boolean } = {}) {
  // CI machines have no graphics card, so let Chromium draw WebGL in software.
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    // Without twinkling and spinning, two pictures of the same thing are the same.
    reducedMotion: options.calm ? 'reduce' : 'no-preference',
  })

  // A crashed scene can still look like a plain dark page, so fail loudly.
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  // On a slow computer the picture gets simpler after a while, so switch that off here.
  await page.goto(`${url}?fixed-quality`, { waitUntil: 'networkidle' }) // the maps and stars have arrived
  await page.waitForSelector('canvas')
  return { browser, page, errors }
}

/** Picks a place in the list of destinations, then skips to the arrival. */
export async function flyTo(page: Page, name: string) {
  const panel = page.getByRole('region', { name: 'Destinations', exact: true })
  await panel.getByRole('searchbox').fill(name)
  await panel.getByRole('button', { name, exact: true }).first().click()
  await panel.getByRole('searchbox').fill('')
  await skipTrip(page)
}

/** Chooses one constellation, and skips the turn towards it. */
export async function showConstellation(page: Page, name: string) {
  await page.getByRole('combobox', { name: 'Constellation' }).selectOption(name)
  await skipTrip(page)
}

async function skipTrip(page: Page) {
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
}

export function reportErrors(errors: string[]) {
  if (errors.length === 0) return
  console.error(`Page errors:\n${errors.join('\n')}`)
  process.exitCode = 1
}
