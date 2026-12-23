import test from 'node:test'
import assert from 'node:assert/strict'
import { ranked, withCoding, comparisonUrl, format } from '../site/src/data.js'

test('coding uses raw percentages and adjusts the task mix', () => {
  const m = { frontiercode: 25.5, terminal_bench: 67.2 }
  assert.equal(withCoding(m).coding, 42.18)
  assert.equal(withCoding(m, 100).coding, 25.5)
  assert.equal(withCoding(m, 0).coding, 67.2)
})
test('missing scores never stand in for a zero', () => {
  assert.equal(withCoding({ frontiercode: 0 }).coding, null)
  assert.equal(withCoding({ frontiercode: 0 }, 100).coding, 0)
  assert.equal(format('automation', null), '—')
  assert.equal(format('automation', 0), '0.0%')
})
test('rank positions handle ties and stay consistent when sorted ascending', () => {
  const models = [null, 6, 8, 8, 0, undefined].map((score) => ({ score }))
  assert.deepEqual(
    ranked(models, 'score').map((r) => r.rank),
    [1, 1, 3, 4],
  )
  assert.deepEqual(
    ranked(models, 'score', true).map((r) => r.rank),
    [4, 3, 1, 1],
  )
})
test('links preserve exact model variants and weights', () => {
  const names = ['a+b', 'Q (max)']
  const { searchParams } = new URL(comparisonUrl(names, 0), 'https://example.org/model-radar/')
  assert.deepEqual(searchParams.getAll('model'), names)
  assert.equal(searchParams.get('weight'), '0')
})
