import test from 'node:test'
import assert from 'node:assert/strict'
import { scan, assess, sample, arrivals, skills, visible } from './screen.js'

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
test('75% needs a specific flexible gap and cannot enter Worth It', () => {
  assert.equal(assess(sample[5]).fit, 75)
  assert.equal(assess(sample[5]).status, 'Verify')
  assert.equal(assess({ ...sample[5], flexible: [] }).status, 'Skipped')
  assert.equal(assess(arrivals[2]).status, 'Skipped')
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
test('a second batch groups source links and keeps separate requisitions', () => {
  const rows = scan([...sample, ...arrivals])
  assert.equal(rows.length, 11)
  assert.deepEqual(rows.find(r => r.id === 'a1').sources, ['Employer', 'Job board'])
  assert.deepEqual(rows.find(r => r.id === 'b1').sources, ['Employer', 'Recruiter'])
})
test('skill changes rescore without overriding dealbreakers', () => {
  const expanded = [...skills, 'Java']
  assert.deepEqual(assess(sample[5]).missing, ['Java'])
  assert.equal(assess(sample[5], 50, expanded).status, 'Worth It')
  assert.equal(assess(sample[5], 50, ['API']).status, 'Skipped')
  assert.equal(assess(sample[2], 50, expanded).status, 'Skipped')
  assert.equal(assess(sample[5], 10, expanded).status, 'Skipped')
})
test('a form check clears only an unknown route', () => {
  assert.equal(assess(sample[1], 50, skills, true).status, 'Worth It')
  assert.equal(assess(sample[6], 50, skills, true).status, 'Skipped')
  assert.equal(assess(sample[5], 50, skills, true).status, 'Verify')
})
test('interview and rejection decisions survive rescans', () => {
  const rows = scan([...sample, ...arrivals], { a1: 'Interview', a2: 'Rejected' }, 25, [])
  assert.equal(rows.find(r => r.id === 'a1').status, 'Interview')
  assert.equal(rows.find(r => r.id === 'a2').status, 'Rejected')
})
test('search combines words, filters and ranking without changing the source order', () => {
  const rows = scan(sample)
  assert.deepEqual(visible(rows, 'Verify', 'violet JAVA', 'near').map(r => r.id), ['a6'])
  assert.equal(visible(rows, 'Applied', 'Java', 'fit').length, 0)
  assert.deepEqual(visible(rows, 'All', 'QA Engineer', 'fit').map(r => r.fit), [100, 100, 80])
  assert.equal(rows[0].id, 'a1')
})
