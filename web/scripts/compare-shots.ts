// Compares three views with the pictures in web/shots/reference/.
// Usage: pnpm shot:compare            fails if a view has changed
//        pnpm shot:compare --update   saves the new look as the reference
// Uses the built site, so the debug panel and FPS counter aren't in the way.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import type { Page } from 'playwright'
import { build, preview } from 'vite'
import { flyTo, openPage, reportErrors, showConstellation } from './browser.ts'

const VIEWS = [
  { file: 'moon', go: (page: Page) => flyTo(page, 'Moon') },
  { file: 'orion', go: (page: Page) => showConstellation(page, 'Orion') },
  { file: 'from-50-parsecs', go: (page: Page) => flyTo(page, 'Orion from 50 parsecs away') },
]
const MOST_CHANGED = 0.002 // 0.2% of the pixels
const update = process.argv.includes('--update')

/** The share of pixels that clearly differ. The browser does the decoding for us. */
function changedShare(page: Page, before: Buffer, after: Buffer): Promise<number> {
  const urls = [before, after].map((png) => `data:image/png;base64,${png.toString('base64')}`)
  return page.evaluate(async (pictures) => {
    const pixels = await Promise.all(
      pictures.map(async (url) => {
        const image = new Image()
        image.src = url
        await image.decode()
        const canvas = new OffscreenCanvas(image.width, image.height)
        const context = canvas.getContext('2d')!
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height).data
      }),
    )
    const [a, b] = pixels
    if (a.length !== b.length) return 1
    let changed = 0
    for (let i = 0; i < a.length; i += 4) {
      const difference = Math.max(
        Math.abs(a[i] - b[i]),
        Math.abs(a[i + 1] - b[i + 1]),
        Math.abs(a[i + 2] - b[i + 2]),
      )
      if (difference > 32) changed++
    }
    return changed / (a.length / 4)
  }, urls)
}

await build({ logLevel: 'error' })
const server = await preview({ preview: { port: 5197 }, logLevel: 'error' })
const { browser, page, errors } = await openPage(server.resolvedUrls!.local[0], { calm: true })
mkdirSync('shots/reference', { recursive: true })

try {
  for (const { file, go } of VIEWS) {
    await go(page)
    await page.waitForTimeout(2500) // let the highlighted constellation finish fading in
    const reference = `shots/reference/${file}.png`

    if (update) {
      await page.screenshot({ path: reference })
      console.log(`Saved web/${reference}`)
    } else if (!existsSync(reference)) {
      console.error(`${file}: no reference yet. Run: pnpm shot:compare --update`)
      process.exitCode = 1
    } else {
      const now = await page.screenshot({ path: `shots/${file}.png` })
      const changed = await changedShare(page, readFileSync(reference), now)
      const ok = changed <= MOST_CHANGED
      console.log(`${file}: ${(changed * 100).toFixed(3)}% changed ${ok ? 'ok' : 'LOOK AT IT'}`)
      if (!ok) process.exitCode = 1
    }
  }
  reportErrors(errors)
} finally {
  await browser.close()
  await server.close()
}
