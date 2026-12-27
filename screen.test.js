import test from 'node:test'
import assert from 'node:assert/strict'
import { scan, assess, sample } from './screen.js'

const job = sample[0]
const status = changes => assess({ ...job, ...changes }).status
test('same ID is shown once, even on different boards', () => {
  assert.equal(scan(sample).length, 8)
  assert.equal(scan(sample).filter(r => r.id === 'a1').length, 1)
})
test('identical titles at the same employer can be distinct vacancies', () => {
  assert.equal(scan([job, sample[6]]).length, 2)
})
test('optional Dutch passes, mandatory Dutch excludes', () => {
  assert.equal(status({}), 'Worth It')
  assert.equal(status({ description: 'API, SQL. Fluent Dutch required.' }), 'Skipped')
})
test('the 75% cutoff is exclusive', () => {
  assert.equal(assess(sample[5]).fit, 75)
  assert.equal(assess(sample[5]).status, 'Skipped')
  assert.equal(assess(sample[7]).status, 'Worth It')
})
test('a missing form prevents promotion and an expired role is skipped', () => {
  assert.equal(status({ route: 'unknown' }), 'Verify')
  assert.equal(status({ route: 'expired' }), 'Skipped')
})
test('include the radius boundary, order closest first', () => {
  assert.equal(status({ km: 50 }), 'Worth It')
  assert.equal(status({ km: 51 }), 'Skipped')
  const rows = scan(sample)
  assert.ok(rows.every((r,i) => !i || r.km >= rows[i-1].km))
})
test('rescan preserves manual decisions, even outside a new radius', () => {
  const prior = { a8: 'Applied', a4: 'Skipped' }
  const rows = scan(sample, prior, 25)
  for (const [id, decision] of Object.entries(prior))
    assert.equal(rows.find(r => r.id === id).status, decision)
})
test('no recognized skill means no score', () => {
  assert.equal(assess({ ...job, description: '' }).fit, null)
  assert.equal(status({ description: '' }), 'Skipped')
})
