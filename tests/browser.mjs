import { chromium } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { createApp } from '../server.mjs'
const server = createApp().listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } })
  const errors = []
  page.on('console', (m) => {
    if (m.text().includes('TypeError:')) errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(origin + '/') || r.method() !== 'GET') errors.push(r.url())
  })
  page.setDefaultTimeout(8000)
  assert.equal((await page.goto(origin)).status(), 200)
  await page.waitForSelector('input[type=file]')
  assert.equal(await page.locator('input[type=file]').count(), 2)
  assert.equal((await fetch(origin + '/tests/key.mjs')).status, 404)
  assert.equal((await fetch(origin + '/', { method: 'POST' })).status, 405)
  if (process.argv.includes('--reserved')) {
    const { reserved } = await import('./reserved.mjs')
    process.exitCode = await reserved(browser, page)
  } else if (!process.argv.includes('--shell')) {
    const { exercise } = await import('./exercise.mjs')
    await exercise(browser, page)
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(e.stack)
  process.exitCode = 2
} finally {
  await browser?.close()
  server.close()
}
