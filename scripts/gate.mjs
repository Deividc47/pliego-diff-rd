import { key } from '../tests/key.mjs'
export function gate(rows) {
  const bad = { code: 2, error: 'Entrada o clave inválida' }
  const expected = new Map(key.map(([id, ...values]) => [id, values]))
  const valid = (s) => /^(?:0[1-9]|[12]\d|30) (?:[01]\d|2[0-3]):[0-5]\d$/.test(s)
  if (
    expected.size !== 20 ||
    key.length !== 20 ||
    !Array.isArray(rows) ||
    rows.length !== 20 ||
    key.some(
      ([id, s, a, b]) =>
        !/^[CS](0[1-9]|10)$/.test(id) ||
        !valid(a) ||
        !valid(b) ||
        s !== (a === b ? 'same' : 'changed') ||
        id[0] !== (s === 'same' ? 'S' : 'C'),
    )
  )
    return bad
  const passed = { changed: 0, same: 0 },
    critical = [],
    reviews = []
  for (const r of rows) {
    if (
      !expected.has(r?.id) ||
      !['changed', 'same', 'review', 'invalid'].includes(r.status) ||
      typeof r.evidence !== 'boolean'
    )
      return bad
    const [status, a, b] = expected.get(r.id)
    expected.delete(r.id)
    if (r.status === 'review' && r.a === null && r.b === null) reviews.push(r.id)
    else if (r.status !== status || r.a !== a || r.b !== b || !r.evidence) critical.push(r.id)
    else passed[status]++
  }
  const ok = passed.changed >= 9 && passed.same >= 9 && critical.length === 0
  return { code: ok ? 0 : 1, passed, critical, reviews }
}
