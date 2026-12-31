// Saves a screenshot of the app to web/shots/.
// Usage: pnpm shot [name] [button]   (default name: latest)
// With a button, such as "Moon", it clicks that button first.
// Starts its own dev server, so `pnpm dev` doesn't need to be running.
// The API is optional: without it, the page shows "API: offline".
import { createServer } from 'vite'
import { clickButton, openPage, reportErrors } from './browser.ts'

const name = process.argv[2] ?? 'latest'
const button = process.argv[3]
const file = `shots/${name}.png`

const server = await createServer({ server: { port: 5199 } })
await server.listen()
const { browser, page, errors } = await openPage(server.resolvedUrls!.local[0])

try {
  if (button) await clickButton(page, button)
  await page.waitForTimeout(1500) // let a few frames draw
  await page.screenshot({ path: file })
  console.log(`Saved web/${file}`)
  reportErrors(errors)
} finally {
  await browser.close()
  await server.close()
}
