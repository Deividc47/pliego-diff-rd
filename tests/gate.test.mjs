import test from 'node:test'
import assert from 'node:assert/strict'
import { gate } from '../scripts/gate.mjs'
import { key } from './key.mjs'
test('cobertura, crítico y ejecución inválida', () => {
  const ok = key.map(([id, status, a, b]) => ({ id, status, a, b, evidence: true }))
  assert.equal(gate(ok).code, 0)
  const edit = (i, v) => ok.map((r, j) => (i === j ? { ...r, ...v } : r))
  assert.equal(gate(edit(0, { b: '02 09:00' })).code, 1)
  assert.equal(gate(edit(1, { evidence: false })).code, 1)
  const review = { status: 'review', a: null, b: null, evidence: false }
  const one = edit(0, review)
  assert.equal(gate(one).code, 0)
  one[1] = { ...one[1], ...review }
  assert.equal(gate(one).code, 1)
  assert.equal(gate(ok.slice(1)).code, 2)
  assert.equal(gate(edit(0, { id: 'C02' })).code, 2)
  assert.equal(gate(edit(0, { id: 'ZZZ' })).code, 2)
})
