// Saves a screenshot of the app to web/shots/.
// Usage: pnpm shot [name]   (default name: latest)
// Starts its own dev server, so `pnpm dev` doesn't need to be running.
// The API is optional: without it, the page shows "API: offline".
import { chromium } from 'playwright'
import { createServer } from 'vite'

const name = process.argv[2] ?? 'latest'
const file = `shots/${name}.png`

const server = await createServer({ server: { port: 5199 } })
await server.listen()
// CI machines have no graphics card, so let Chromium draw WebGL in software.
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })

  // A crashed scene can still look like a plain dark page, so fail loudly.
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto(server.resolvedUrls!.local[0])
  await page.waitForSelector('canvas')
  await page.waitForTimeout(1500) // let a few frames draw
  await page.screenshot({ path: file })
  console.log(`Saved web/${file}`)

  if (errors.length > 0) {
    console.error(`Page errors:\n${errors.join('\n')}`)
    process.exitCode = 1
  }
} finally {
  await browser.close()
  await server.close()
}
