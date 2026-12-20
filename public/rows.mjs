import { fold, stamp } from './decision.mjs'
function lines(items) {
  const rows = []
  for (const t of [...items].sort((a, b) => a.y - b.y || a.x - b.x)) {
    if (!rows.length || t.y - rows.at(-1)[0].y > 3) rows.push([])
    rows.at(-1).push(t)
  }
  return rows.map((parts) => {
    parts.sort((a, b) => a.x - b.x)
    return { parts, text: parts.map((t) => t.text.trim()).join(' '), y: parts[0].y }
  })
}
const receipt =
  /^(?:\d+[.)]\s*)?(?:(?:fecha (?:limite )?(?:de|para)|plazo (?:de|para)) (?:la )?)?recepcion (?:y apertura )?de (?:las )?ofertas\b/
const activity =
  /^(?:\d+[.)]\s|apertura\b|recepcion de\b|consultas?\b|visitas?\b|plazo\b|inicio\b|subsanacion\b|evaluacion\b|verificacion\b|adjudicacion\b)/

// A centered activity label can be lower than the date in its adjacent column.
// Only expand upward within a numbered schedule with an identified right column.
function tableBand(rows, i) {
  const row = rows[i],
    start = row.parts[0].x
  if (!/^\d+[.)]/.test(row.text)) return
  const before = rows.slice(0, i)
  const header = before.findLast((r) => /actividades.*periodo de ejecucion/.test(fold(r.text)))
  if (!header) return
  const head = header.parts.find((p) => fold(p.text).includes('periodo'))
  if (!head || head.x - start < 120) return
  const prev = before.findLastIndex(
    (r) => r.y > header.y && Math.abs(r.parts[0].x - start) < 12 && /^\d+[.)]/.test(r.text),
  )
  if (prev < 0) return
  const date = before
    .slice(prev)
    .flatMap((r) => r.parts)
    .find(
      (p) =>
        p.x >= head.x - 55 &&
        /(?:\d{4}|lunes|martes|miercoles|jueves|viernes|sabado|domingo)/.test(fold(p.text)),
    )
  if (!date) return
  const split = date.x - 4
  const left = (r) => r.parts[0].x < split
  const top = before.slice(prev).findLast(left).y
  const next = rows.slice(i + 1).find((r) => left(r) && activity.test(fold(r.text)))
  const band = rows.filter(
    (r) =>
      r.y > Math.max(top + 2, date.y + 3, row.y - 55) &&
      r.y < Math.min(next?.y - 3 || Infinity, row.y + 65),
  )
  const label = band.flatMap((r) => r.parts.filter((p) => p.x < split))
  const value = []
  for (const r of band) {
    if (next && next.y - r.y < r.y - row.y && r.y > row.y + 3) break
    const items = r.parts.filter((p) => p.x >= split)
    if (/^apertura\b/i.test(items[0]?.text.trim())) break
    value.push(...items)
  }
  return [...label, ...value]
}

function simpleBand(rows, i) {
  const result = [...rows[i].parts]
  for (let j = i + 1; j < rows.length; j++) {
    const row = rows[j]
    if (row.y - rows[j - 1].y > 22 || activity.test(fold(row.text))) break
    const next = rows[j + 1]
    if (next && activity.test(fold(next.text)) && next.y - row.y < row.y - rows[i].y) break
    result.push(...row.parts)
  }
  return result
}

function evidence(page, parts) {
  const text = parts
    .map((p) => p.text.trim())
    .join(' ')
    .replace(/\s+/g, ' ')
  const quote = text.split(/(?<!y )\bapertura\b/i)[0].trim()
  const s = fold(quote)
  const unsafe =
    /subsanacion|consultas?\b|visitas?\b|evaluacion\b|tachad|anulad|sin efecto|por definir|pendiente|desde\b|a partir de\b|inicio\b|cancelad|prorrogad[oa] sin/.test(
      s,
    )
  const combined = s.includes('recepcion y apertura') && !s.includes('hasta')
  const at = unsafe || combined ? null : stamp(quote)
  const box = parts.reduce(
    ([x, y, r, b], p) => [
      Math.min(x, p.x),
      Math.min(y, p.y - p.h),
      Math.max(r, p.x + p.w),
      Math.max(b, p.y + 3),
    ],
    [Infinity, Infinity, 0, 0],
  )
  return { page, quote, box, at }
}

export function inspect(pages) {
  const ids = new Set(),
    hits = []
  for (const { page, items } of pages) {
    const rows = lines(items).filter((r) => !/^pagina \d+ de \d+$/i.test(fold(r.text)))
    for (const [i, row] of rows.entries()) {
      const text = row.text.replace(/\s+/g, ' ')
      for (const id of text
        .toUpperCase()
        .match(/(?<![\w-])[A-Z][A-Z0-9]{1,14}(?:-[A-Z]{2,10}){1,4}-\d{4}-\d{2,6}(?![\w-])/g) || [])
        ids.add(id)
      if (receipt.test(fold(text))) hits.push(evidence(page, tableBand(rows, i) || simpleBand(rows, i)))
    }
  }
  const id = ids.size === 1 ? [...ids][0] : null
  const struck = pages.some((p) => p.struck && hits.some((h) => h.page === p.page))
  const cite = !struck && id && hits.length === 1 && hits[0].at ? hits[0] : null
  const reason = !id
    ? 'Identificador ausente o ambiguo'
    : struck
      ? 'Hay una anotación de tachado en la página. Verifica el plazo.'
      : !hits.length
        ? 'No se localizó la recepción'
        : !cite
          ? 'La fila no permite fijar un cierre único'
          : null
  return { id, cite, reason, hits }
}
