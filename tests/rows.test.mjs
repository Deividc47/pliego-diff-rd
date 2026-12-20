import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from '../public/rows.mjs'
const t = (text, x, y) => ({ text, x, y, w: 100, h: 10 })
const page = (value) => ({
  page: 2,
  items: [
    t('Apertura de ofertas 12/05/2026 15:00', 20, 140),
    t(value, 280, 101),
    t('RI-CP-BS-2025-006', 20, 40),
    t('4. Recepción de ofertas', 20, 100),
  ],
})
test('la fila se reconstruye por posición', () => {
  const p = page('12/05/2026 14:30')
  assert.equal(inspect([page('sin hora publicada')]).cite, null)
  const absent = page('12/05/2026 14:30')
  absent.items.pop()
  assert.equal(inspect([absent]).cite, null)
  const combined = page('12/05/2026 hasta las 2:30 p. m.')
  combined.items.at(-1).text = '4. Recepción y apertura de ofertas'
  assert.equal(inspect([combined]).cite.at, '2026-05-12T14:30')
  const r = inspect([p])
  assert.equal(r.cite.at, '2026-05-12T14:30')
  assert.equal(r.cite.page, 2)
  assert.ok(!r.cite.quote.includes('15:00'))
  assert.equal(inspect([page('12/05/2026 14:30 o 13/05/2026 14:30')]).cite, null)
  assert.equal(inspect([page('12/05/2026'), { page: 3, items: [t('14:30', 20, 20)] }]).cite, null)
  assert.equal(inspect([{ ...p, items: [...p.items, t('RI-CP-BS-2025-007', 20, 10)] }]).id, null)
})
const table = (values) => ({
  page: 1,
  items: [
    t('DOC-CP-BS-2026-001', 10, 10),
    t('ACTIVIDADES', 20, 30),
    t('PERÍODO DE EJECUCIÓN', 300, 30),
    t('3. Consultas', 20, 47),
    t('12 de agosto de 2025', 300, 47),
    t('a proveedores', 20, 60),
    t('4. Recepción y apertura de ofertas', 20, 112),
    t('técnicas (sobre A)', 20, 125),
    t('5. Evaluación', 20, 190),
    t('10/09/2025 15:40', 300, 190),
    ...values.map((v, i) => t(v, 300, 72 + 13 * i)),
  ],
})
test('separar columnas verticalmente desfasadas y excluir apertura', () => {
  const r = inspect([
    table([
      'Martes 02 de septiembre de 2025',
      'hasta las 2:30',
      'p.m. Entregar en',
      'recepción',
      'Apertura de ofertas',
      'a partir de las 3:00 p.m.',
    ]),
  ])
  assert.equal(r.cite?.at, '2025-09-02T14:30')
  assert.ok(!r.cite.quote.includes('3:00'))
  assert.ok(r.cite.box[1] < 72)
})
test('fragmentos sueltos o apertura por sí sola no definen el plazo', () => {
  for (const x of [
    'Apertura 12/05/2026 15:00',
    '12/05/2026 desde las 13:30',
    '12/05/2026 a partir de las 09:00',
    'sin efecto 12/05/2026 12:00',
    '12/05/2026 apertura de ofertas 14:30',
  ])
    assert.equal(inspect([page(x)]).cite, null, x)
  assert.equal(inspect([table([])]).cite, null)
  assert.equal(inspect([page('12/05/2026 14:30'), page('14/05/2026 15:45')]).cite, null)
})
test('una frase narrativa sin plazo no invalida una fila inequívoca', () => {
  const p = page('12/05/2026 14:30')
  p.items.push(t('El día de la recepción de las ofertas el comité asistirá.', 20, 260))
  assert.equal(inspect([p]).cite?.at, '2026-05-12T14:30')
})
test('el pie de página no forma parte de una cita', () => {
  const p = table(['02 de septiembre de 2025', 'hasta las 2:30 p.m.'])
  p.items.push(t('Página 2 de 10', 460, 165))
  assert.doesNotMatch(inspect([p]).cite.quote, /Página/)
})
test('no tomar el inicio o el plazo de una actividad vecina', () => {
  const label = t('Recepción de ofertas', 20, 60)
  const r = (...items) =>
    inspect([{ page: 1, items: [t('DOC-CP-BS-2026-001', 10, 10), label, ...items] }])
  for (const text of [
    'Plazo de subsanación',
    'Visitas técnicas',
    'Evaluación de ofertas',
    'Inicio de recepción',
    'desde',
    'a partir de',
  ]) {
    assert.equal(r(t(text + ' 12/05/2026 10:00', 20, 74)).cite, null, text)
  }
  assert.equal(
    r(t('12/05/2026', 300, 60), t('15:00', 300, 80), t('5. Apertura de ofertas', 20, 85)).cite,
    null,
  )
})
test('una fecha de consultas desplazada no pasa a recepción', () => {
  const p = table([])
  p.items[4].text = '12/05/2026 10:00'
  p.items[4].y = 61
  p.items[6].text = '4. Recepción de ofertas'
  p.items.splice(5, 1)
  assert.equal(inspect([p]).cite, null)
})
test('el identificador solo se acepta completo', () => {
  const p = page('12/05/2026 14:30')
  p.items[2].text = 'ABC1-CP-BS-2025-006'
  assert.equal(inspect([p]).id, 'ABC1-CP-BS-2025-006')
})
test('la celda de apertura en una tabla numerada queda fuera del cierre', () => {
  const p = table([])
  p.items[6].text = '4. Recepción de ofertas'
  p.items.splice(
    8,
    2,
    t('12/05/2026', 300, 112),
    t('15:00', 300, 157),
    t('5. Apertura de ofertas', 20, 162),
  )
  assert.equal(inspect([p]).cite, null)
})
test('una hora de inicio o subsanación en la misma línea no es un cierre', () => {
  for (const v of [
    '12/05/2026 09:00 hasta las 11',
    '12/05/2026 · Subsanación 15:30',
    '12/05/2026 09:00 a 11 horas',
    '12/05/2026 14:00 o 16 h',
    '12/05/2026 Consultas 13:00',
  ])
    assert.equal(inspect([page(v)]).cite, null, v)
})
test('una anotación de tachado en la página candidata exige cotejo', () => {
  const p = page('12/05/2026 14:30')
  const r = inspect([{ ...p, struck: true }])
  assert.equal(r.cite, null)
  assert.match(r.reason, /tachad/)
})
