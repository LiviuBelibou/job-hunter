import test from 'node:test'
import assert from 'node:assert/strict'
import { runSuite } from './suite.js'
import { scan, sample, assess } from './screen.js'

test('browser suite detects exactly the injected ID collision and recovers', () => {
  assert.equal(runSuite().passed, 16)
  const broken = runSuite(true)
  assert.deepEqual(broken.results.filter(r => !r.pass).map(r => [r.name,r.expected,r.actual]),
    [['Keep distinct IDs with identical titles', 2, 1]])
  assert.equal(scan(sample).length, 8)
  assert.equal(runSuite().passed, 16)
})
test('inspector separates eligibility, screening and recorded stage', () => {
  const row = scan(sample, { a3: 'Applied' }).find(r => r.id === 'a3')
  assert.equal(row.checks.find(c => c.name === 'Language').state, 'Block')
  assert.equal(row.checks.at(-2).state, 'Skipped')
  assert.equal(row.checks.at(-1).state, 'Applied')
})
test('form verification clears the relevant check and keeps the original score', () => {
  const before = assess(sample[1])
  const after = assess(sample[1], 50, undefined, true)
  assert.equal(before.fit, after.fit)
  assert.equal(before.checks.at(-2).state, 'Review')
  assert.equal(after.checks.at(-2).state, 'Pass')
  assert.equal(after.checks.at(-1).state, 'Worth It')
})
