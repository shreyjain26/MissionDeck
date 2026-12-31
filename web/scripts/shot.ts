// Saves a screenshot of the app to web/shots/.
// Usage: pnpm shot [name] [place]   (default name: latest)
// With a place from the list of destinations, such as "Moon", it flies there first (and skips the trip).
// Starts its own dev server, so `pnpm dev` doesn't need to be running.
// The API is optional: without it, the page shows "API: offline".
import { createServer } from 'vite'
import { flyTo, openPage, reportErrors } from './browser.ts'

const name = process.argv[2] ?? 'latest'
const place = process.argv[3]
const file = `shots/${name}.png`

const server = await createServer({ server: { port: 5199 } })
await server.listen()
const { browser, page, errors } = await openPage(server.resolvedUrls!.local[0])

try {
  if (place) await flyTo(page, place)
  await page.waitForTimeout(1500) // let a few frames draw
  await page.screenshot({ path: file })
  console.log(`Saved web/${file}`)
  reportErrors(errors)
} finally {
  await browser.close()
  await server.close()
}
