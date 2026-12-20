import test from 'node:test'
import assert from 'node:assert/strict'
import { limit, validate } from '../public/reader.mjs'
test('límites inclusivos y firma insuficiente', () => {
  for (const max of [10485760, 100, 100000]) {
    assert.doesNotThrow(() => limit(max, max))
    for (const n of [0, max + 1, NaN]) assert.throws(() => limit(n, max))
  }
  assert.throws(() => validate(new TextEncoder().encode('%PDF-1.7\n')))
})
