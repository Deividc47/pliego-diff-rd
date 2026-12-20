import { make } from '../scripts/samples.mjs'
import { gate } from '../scripts/gate.mjs'
const inputs = [
  ['C01', '01/06/2026 08:00', '02/06/2026 08:00'],
  ['C02', '03/06/2026 09:30', '03 de junio de 2026 10:00'],
  ['C03', '04/06/2026 2:00 p. m.', '05/06/2026 11:00'],
  ['C04', '06/06/2026 12:00', '05/06/2026 12:00 p. m.'],
  ['C05', '08/06/2026 16:30', '09/06/2026 4:30 p. m.'],
  ['C06', '10/06/2026 11:30', '10/06/2026 11:00'],
  ['C07', '12 de junio de 2026 09:15', '13/06/2026 09:15'],
  ['C08', '15/06/2026 13:00', '16 de junio de 2026 14:00'],
  ['C09', '19/06/2026 08:00', '20/06/2026 10:30'],
  ['C10', '22/06/2026 11:00', '23/06/2026 9:45 a. m.'],
  ['S01', '01/06/2026 14:00', '01/06/2026 2:00 p. m.'],
  ['S02', '02/06/2026 09:30', '02 de junio de 2026 09:30'],
  ['S03', '04/06/2026 12:00', '04/06/2026 12:00 p. m.'],
  ['S04', '07/06/2026 10:15', '07/06/2026 10:15'],
  ['S05', '09/06/2026 14:30', '09/06/2026 2:30 p.m.'],
  ['S06', '11/06/2026 08:00', '11/06/2026 8:00 a.m.'],
  ['S07', '13/06/2026 11:00', '13 de junio de 2026 11:00'],
  ['S08', '14/06/2026 15:30', '14/06/2026 3:30 p. m.'],
  ['S09', '17/06/2026 17:00', '17/06/2026 5:00 p.m.'],
  ['S10', '30/06/2026 12:30', '30/06/2026 12:30 p. m.'],
]
export async function reserved(browser, page) {
  const rows = [],
    times = []
  for (const [id, a, b] of inputs) {
    for (const [i, value] of [a, b].entries()) {
      const buffer = await make(browser, i ? 'B' : 'A', value)
      await page
        .locator('input')
        .nth(i)
        .setInputFiles({ name: id + i + '.pdf', mimeType: 'application/pdf', buffer })
    }
    const start = performance.now()
    await page.locator('#compare').click()
    await page.waitForSelector('#result[data-status]')
    times.push(performance.now() - start)
    const status = await page.locator('#result').getAttribute('data-status')
    const dates = await page
      .locator('.date')
      .evaluateAll((nodes) => nodes.map((n) => n.dateTime.replace('T', ' ')))
    const visible = await page.locator('.date').allTextContents()
    const pages = await page.locator('output').allTextContents()
    const cites = await page.locator('blockquote').allTextContents()
    const normalize = (s) => s.replace(/\s+/g, ' ').trim()
    const title = await page.locator('#state').innerText()
    const evidence =
      title === { same: 'Sin cambio en el cierre', changed: 'Cambió el cierre' }[status] &&
      (await page.locator('time:visible').count()) === 2 &&
      (await page.locator('blockquote:visible').count()) === 2 &&
      (await page.locator('canvas:visible').count()) === 2 &&
      pages[0] === '2 / 2' &&
      pages[1] === '1 / 1' &&
      dates.every((d, i) => visible[i] === Number(d.slice(8, 10)) + ' jun 2026 · ' + d.slice(11)) &&
      [a, b].every(
        (v, i) =>
          normalize(cites[i]) === normalize('Pág. ' + (i ? 1 : 2) + ' · Recepción de ofertas ' + v),
      )
    const short = (s, i) => (!s ? visible[i] || null : s.startsWith('2026-06-') ? s.slice(8) : s)
    rows.push({ id, status, a: short(dates[0], 0), b: short(dates[1], 1), evidence })
  }
  if (process.argv.includes('--mutate')) rows[0].b = '02 08:01'
  if (process.argv.includes('--omit')) rows.pop()
  const report = gate(rows)
  times.sort((a, b) => a - b)
  console.log(
    JSON.stringify({
      version: browser.version(),
      report,
      rows,
      ms: { median: (times[9] + times[10]) / 2, p95: times[18] },
    }),
  )
  return report.code
}
