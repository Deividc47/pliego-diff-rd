import test from 'node:test'
import assert from 'node:assert/strict'
import { stamp, compare } from '../public/decision.mjs'
test('fecha civil, minutos y ambigüedad', () => {
  assert.equal(stamp('12 de mayo de 2026 hasta las 2:30 p. m.'), '2026-05-12T14:30')
  assert.equal(stamp('12/05/2026 12:00 a.m.'), '2026-05-12T00:00')
  assert.equal(stamp('12/05/2026 12:00 p.m.'), '2026-05-12T12:00')
  for (const s of [
    '31/02/2026 09:30',
    '10/12/2026',
    '12/05/2026 25:30',
    '12/05/2026 09:00 o 13/05/2026 10:00',
  ])
    assert.equal(stamp(s), null)
})
test('una hora distinta cambia el resultado', () => {
  const row = (time) => ({
    id: 'DEMO-CP-BS-2026-001',
    cite: {
      at: '2026-05-12T' + time,
      page: 1,
      quote: 'Recepción de ofertas 12/05/2026 ' + time,
      box: [1, 1, 10, 10],
    },
  })
  const a = row('14:30')
  assert.equal(compare(a, row('14:30')).status, 'same')
  assert.equal(compare(a, row('14:31')).status, 'changed')
  assert.equal(compare(a, { ...a, id: 'OTRO' }).status, 'invalid')
  assert.equal(compare(a, { id: a.id }).after, null)
  assert.equal(compare(a, { id: a.id }).status, 'review')
})
test('no aceptar segundos, horas inválidas ni sufijos incompletos', () => {
  for (const s of ['24:00', '00:10 a.m.', '09:60', '11:10:00', '2:30 p.', '15:30 pm', '14:00-15:00'])
    assert.equal(stamp('02/09/2025 ' + s), null, s)
  assert.equal(stamp('29/02/2024 00:00'), '2024-02-29T00:00')
})
test('otras fechas compiten aunque no se puedan normalizar', () => {
  for (const other of ['2026-05-15', '13 de mayo del 2026', '14-05-26', '14/05'])
    assert.equal(stamp('12/05/2026 14:30 o ' + other), null)
})
