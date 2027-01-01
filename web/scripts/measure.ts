// Measures how fast the built site loads and draws. Results go in docs/perf.md.
// Usage: pnpm measure              builds the site first
//        pnpm measure <folder>     measures a site that is already built
// Uses this computer's graphics card. The phone is only imitated: a small screen, a slow
// connection and a processor slowed down four times. The graphics card stays fast.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { createGzip } from 'node:zlib'
import { chromium, devices } from 'playwright'
import { build } from 'vite'

const PORT = 5195
const MBIT = 1_000_000 / 8
const DEVICES = {
  laptop: { look: { viewport: { width: 1440, height: 900 } }, mbit: 10, delay: 40, slowdown: 1 },
  phone: { look: devices['Pixel 7'], mbit: 4, delay: 100, slowdown: 4 },
}
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
}

// Vite's own preview server doesn't compress, and the real host does.
function serve(folder: string) {
  return createServer((request, response) => {
    const path = normalize(new URL(request.url!, 'http://localhost').pathname)
    const file = join(folder, path.endsWith('/') ? `${path}index.html` : path)
    if (!existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end()
      return
    }
    const type = TYPES[extname(file)] ?? 'application/octet-stream'
    if (/text|json|svg/.test(type)) {
      response.writeHead(200, { 'content-type': type, 'content-encoding': 'gzip' })
      createReadStream(file).pipe(createGzip()).pipe(response)
    } else {
      response.writeHead(200, { 'content-type': type })
      createReadStream(file).pipe(response)
    }
  }).listen(PORT)
}

async function measure(name: keyof typeof DEVICES) {
  const { look, mbit, delay, slowdown } = DEVICES[name]
  const browser = await chromium.launch({
    args: ['--use-angle=metal', '--disable-gpu-vsync', '--disable-frame-rate-limit'],
  })
  const page = await browser.newPage(look)
  const devtools = await page.context().newCDPSession(page)
  await devtools.send('Network.enable')
  await devtools.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: delay,
    downloadThroughput: mbit * MBIT,
    uploadThroughput: mbit * MBIT,
  })
  await devtools.send('Emulation.setCPUThrottlingRate', { rate: slowdown })
  let bytes = 0
  devtools.on('Network.loadingFinished', (event) => (bytes += event.encodedDataLength))

  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' })
  const times = await page.evaluate(() => {
    const files = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const arrived = (part: string) =>
      Math.max(...files.filter((file) => file.name.includes(part)).map((file) => file.responseEnd))
    return {
      'something on screen': performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      'stars arrived': arrived('stars.bin'),
      'last planet map arrived': arrived('/textures/'),
    }
  })
  const firstBytes = bytes

  const framesPerSecond = () =>
    page.evaluate(
      () =>
        new Promise<number>((done) => {
          const start = performance.now()
          let frames = 0
          const next = () => {
            frames++
            const passed = performance.now() - start
            if (passed < 3000) requestAnimationFrame(next)
            else done((frames * 1000) / passed)
          }
          next()
        }),
    )
  await page.waitForTimeout(1000)
  const fps = await framesPerSecond()
  const card = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')!
    const info = gl.getExtension('WEBGL_debug_renderer_info')!
    return gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
  })
  await browser.close()

  console.log(`\n${name} (${mbit} Mbit/s, ${delay} ms, processor ÷${slowdown}) on ${card}`)
  for (const [what, ms] of Object.entries(times)) {
    console.log(`  ${what}: ${ms ? (ms / 1000).toFixed(1) : '?'} s`)
  }
  console.log(`  downloaded: ${(firstBytes / 1_000_000).toFixed(2)} MB`)
  console.log(`  frames per second, without a limit: ${Math.round(fps)}`)
}

const folder = process.argv[2] ?? 'dist'
if (!process.argv[2]) await build({ logLevel: 'error' })
const server = serve(folder)
try {
  for (const name of Object.keys(DEVICES) as (keyof typeof DEVICES)[]) await measure(name)
} finally {
  server.closeAllConnections()
  server.close()
}
