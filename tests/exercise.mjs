import assert from 'node:assert/strict'
import { make } from '../scripts/samples.mjs'
export async function exercise(browser, p) {
  const q = (s) => p.locator(s)
  const select = async (name) => {
    await q('#demo').selectOption(name)
    await q('#compare').click()
  }
  const wait = (status) => p.waitForSelector('#result[data-status="' + status + '"]')
  for (const width of [1360, 390]) {
    await p.setViewportSize({ width, height: 900 })
    await select('change')
    await wait('changed')
    assert.deepEqual(
      await q('.date').evaluateAll((nodes) => nodes.map((n) => n.dateTime.replace('T', ' '))),
      ['2026-05-12 14:30', '2026-05-14 11:00'],
    )
    assert.equal(await q('canvas:visible').count(), 2)
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
    await q('.prev').first().click()
    await p.waitForFunction(() => document.querySelector('output').textContent === '1 / 2')
    await q('.source').first().click()
    await p.waitForFunction(() => document.querySelector('output').textContent === '2 / 2')
    await q('.zoom').first().click()
    assert.equal(
      await q('.paper')
        .first()
        .evaluate((el) => el.scrollWidth > el.clientWidth),
      true,
    )
    await q('.zoom').first().click()
    await select('same')
    await wait('same')
    await select('doubt')
    await wait('review')
    assert.deepEqual(
      await q('.date').evaluateAll((nodes) => nodes.map((n) => n.dateTime.replace('T', ' '))),
      ['', ''],
    )
  }
  await p.route('**/change-a.pdf', (route) => route.fulfill({ status: 404 }))
  await select('change')
  await wait('invalid')
  await p.unroute('**/change-a.pdf')
  let release
  const held = new Promise((resolve) => {
    release = resolve
  })
  await p.route('**/change-a.pdf', async (route) => {
    await held
    await route.abort().catch(() => {})
  })
  const req = p.waitForRequest('**/change-a.pdf')
  await select('change')
  await req
  await q('#demo').selectOption('same')
  release()
  await q('#compare').click()
  await wait('same')
  const good = await make(browser, 'A', '12/05/2026 14:30')
  const blank = await make(browser, 'B', '', true)
  const file = (buffer) => ({ name: 'entrada.pdf', mimeType: 'application/pdf', buffer })
  await q('input').first().setInputFiles(file(good))
  await q('input')
    .last()
    .setInputFiles(file(await make(browser, 'B', '14/05/2026 11:00')))
  await q('#compare').click()
  await wait('changed')
  for (const bad of [good, good.subarray(0, 100), blank]) {
    await q('input').last().setInputFiles(file(bad))
    await q('#compare').click()
    await wait('invalid')
    assert.deepEqual(
      await q('.date').evaluateAll((nodes) => nodes.map((n) => n.dateTime.replace('T', ' '))),
      ['', ''],
    )
  }

  const rival = await browser.newPage()
  try {
    await rival.setContent(
      '<p>DEMO-CP-BS-2026-001</p><p>Recepción de ofertas 12/05/2026 14:30</p><p style="break-before:page">Recepción de ofertas 13/05/2026 14:30</p>',
    )
    await q('input')
      .last()
      .setInputFiles(file(await rival.pdf()))
    await q('#compare').click()
    await wait('review')
    const options = q('article').last().locator('.alternatives button')
    assert.equal(await options.count(), 2)
    await options.last().click()
    await p.waitForFunction(() => document.querySelectorAll('output')[1].textContent === '2 / 2')
    assert.match(await q('blockquote').last().innerText(), /13\/05/)
  } finally {
    await rival.close()
  }
  const other = await make(browser, 'B', '14/05/2026 11:00', false, 'TEST-CP-BS-2026-002')
  await q('input').last().setInputFiles(file(other))
  await q('#compare').click()
  await wait('invalid')
  assert.match(await q('#note').innerText(), /Procesos diferentes/)
  await q('#reset').click()
  assert.equal(await q('canvas:visible').count(), 0)
  assert.deepEqual(await q('.date').allTextContents(), ['', ''])
  assert.deepEqual(await q('input').evaluateAll((nodes) => nodes.map((n) => n.files.length)), [0, 0])
  console.log('OK · 1360 px y 390 px · navegación, reemplazo, bloqueo y limpieza')
}
