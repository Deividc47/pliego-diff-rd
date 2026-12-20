export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const months =
  'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')
export function stamp(text) {
  const s = fold(text)
  const dates = [...s.matchAll(/\b(\d{1,2})(?:\/(\d{1,2})\/| de ([a-z]+) de )(\d{4})\b/g)]
  const times = [...s.matchAll(/\b(\d{1,2}):(\d{2})\b(?:\s*([ap])\.?\s*m\b\.?)?/g)]
  if (dates.length !== 1 || times.length !== 1) return null
  const remainder = s.replace(dates[0][0], '')
  if (/\b\d{1,4}(?:[\/-]\d{1,2}|\s+de\s+[a-z]+)/.test(remainder)) return null
  const tail = s.slice(times[0].index + times[0][0].length)
  if (/\bhasta\b|\b(?:a|o)\s+(?:las\s+)?\d|\d+\s*h(?:oras?)?\b/.test(tail)) return null
  if (/^:\d|^\s*[ap]\s*\.?(?:\s|$)/.test(tail)) return null
  const [, day, mm, name, year] = dates[0]
  const month = mm ? +mm : months.indexOf(name) + 1
  const [, hh, min, mer] = times[0]
  if (+year < 1000 || +min > 59 || (mer ? +hh < 1 || +hh > 12 : +hh > 23)) return null
  const date = new Date(Date.UTC(+year, month - 1, +day))
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== +day) return null
  const hour = mer ? (+hh % 12) + (mer === 'p' ? 12 : 0) : +hh
  return date.toISOString().slice(0, 10) + 'T' + String(hour).padStart(2, '0') + ':' + (hh.length === 1 ? min[0] + '0' : min)
}
export function compare(a, b) {
  const stop = (status, reason) => ({ status, reason, before: null, after: null })
  if (a.id && b.id && a.id !== b.id) return stop('invalid', 'Procesos diferentes')
  if (!a.id || !b.id || !a.cite || !b.cite)
    return stop('review', a.reason || b.reason || 'Falta evidencia de recepción')
  return { status: a.cite.at === b.cite.at ? 'same' : 'changed', before: a.cite, after: b.cite }
}
