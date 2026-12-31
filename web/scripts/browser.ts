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

  await page.goto(url, { waitUntil: 'networkidle' }) // the maps and stars have arrived
  await page.waitForSelector('canvas')
  return { browser, page, errors }
}

/** Clicks a button that starts a trip, then skips to the arrival. */
export async function flyTo(page: Page, name: string) {
  // first(): the debug panel has buttons with the same names, further down the page
  await page.getByRole('button', { name, exact: true }).first().click()
  await skipTrip(page)
}

/** Chooses one constellation, and skips the turn towards it. */
export async function showConstellation(page: Page, name: string) {
  await page.getByLabel('Constellation').selectOption(name)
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
