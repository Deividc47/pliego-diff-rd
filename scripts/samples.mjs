import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
export async function make(browser, role, value, blank = false, label = 'DEMO-CP-BS-2026-001') {
  const page = await browser.newPage()
  try {
    const date = value.match(/^(?:\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2} de [a-z]+ de \d{4})/)?.[0]
    const opening = date === '14/05/2026' ? '11:30' : '18:00'
    const isBase = role === 'A'
    const header = '<header><b>COMITÉ DE COMPRAS</b><span>' + label + '</span></header>'
    const cover = isBase
      ? '<section>' +
        header +
        '<h1>Pliego de condiciones</h1><p>Adquisición de equipos de oficina</p><p>Ejemplo ficticio · Consultar el cronograma en la página 2.</p></section>'
      : ''
    const title = isBase ? 'Pliego de condiciones' : 'Enmienda núm. 01'
    const subtitle = isBase ? 'Cronograma de actividades' : 'Cronograma actualizado'
    const styles = `<style>
      @page{size:A4;margin:16mm 16mm}body{font:18px/1.45 Arial;color:#1b3247;margin:0}
      section{break-after:page}header{display:flex;justify-content:space-between;padding-bottom:15px;border-bottom:3px solid #234a5c;font:15px Arial;letter-spacing:1px}
      h1{font:700 35px Georgia;margin:32px 0 4px}p{margin:0 0 18px}table{border-collapse:collapse;width:100%;font:18px Arial;margin:22px 0}
      td,th{border:1px solid #a9b7bf;text-align:left;padding:16px 10px}th{background:#e5ebef}
      td:first-child{width:42%}footer{border-top:1px solid #b8c5cf;margin-top:40px;padding-top:16px;font-size:14px}
    </style>`
    await page.setContent(
      blank
        ? '<div style="height:20px;background:black"></div>'
        : styles +
            cover +
            header +
            '<h1>' +
            title +
            '</h1><p>' +
            subtitle +
            '</p>' +
            '<table><tr><th>Actividad</th><th>Fecha y hora</th></tr>' +
            '<tr><td>Recepción de ofertas</td><td>' +
            value +
            '</td></tr>' +
            '<tr><td>Apertura de ofertas</td><td>' +
            date +
            ' ' +
            opening +
            '</td></tr></table>' +
            '<p>La entrega se realiza en el área de compras. El acto de apertura se celebra después del cierre.</p>' +
            '<footer>DOCUMENTO FICTICIO &nbsp; / &nbsp; Pliego al Día &nbsp; · &nbsp; Demostración</footer>',
    )
    return await page.pdf({ format: 'A4', printBackground: true })
  } finally {
    await page.close()
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const browser = await chromium.launch()
  try {
    const start = '12/05/2026 14:30'
    for (const [name, end] of Object.entries({
      change: '14/05/2026 11:00',
      same: '12 de mayo de 2026 2:30 p. m.',
      doubt: '14/05/2026 11:00 o 15/05/2026 11:00',
    }))
      for (const role of ['A', 'B'])
        await writeFile(
          'public/demo/' + name + '-' + role.toLowerCase() + '.pdf',
          await make(browser, role, role === 'A' ? start : end),
        )
  } finally {
    await browser.close()
  }
}
