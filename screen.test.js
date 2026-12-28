import test from 'node:test'
import assert from 'node:assert/strict'
import { candidate, presets, nextStep, scan, assess, sample, arrivals, skills, visible } from './screen.js'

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
  assert.deepEqual(visible(rows, 'All', 'QA Engineer', 'fit').map(r => r.fit), [94, 87, 83])
  assert.equal(rows[0].id, 'a1')
})

test('default scores reflect distinct requirements and round only once', () => {
  const values = scan([...sample, ...arrivals]).map(r => r.fit)
  assert.equal(new Set(values).size, 10)
  assert.equal(Math.max(...values), 95)
  assert.equal(Math.min(...values), 42)
  assert.deepEqual(assess(sample[5]).points.map(p => p.value), [45, 20, 10])
  assert.equal(assess(arrivals[1]).status, 'Verify')
})
test('experience caps at the target and a required minimum overrides fit', () => {
  assert.equal(assess(sample[3]).status, 'Skipped')
  assert.equal(assess(sample[3], 50, presets.senior).fit, 100)
  assert.equal(assess(sample[3], 50, presets.senior).status, 'Worth It')
  assert.ok(assess(job, 50, presets.manual).fit < assess(job).fit)
})
test('projects, transferable skills and mandatory tools receive distinct credit', () => {
  const row = assess(arrivals[1])
  assert.equal(row.evidence.find(e => e.skill === 'Playwright').credit, .75)
  assert.equal(row.evidence.find(e => e.skill === 'Cypress').credit, .4)
  const required = assess({ ...arrivals[1], mandatory: ['Cypress'] })
  assert.equal(required.evidence.find(e => e.skill === 'Cypress').credit, 0)
  assert.equal(required.status, 'Skipped')
  assert.equal(assess(arrivals[2]).points[0].value, 36)
})
test('what-if matches the real rescan and leaves the original profile alone', () => {
  const profile = candidate()
  const idea = nextStep(sample[5], 50, profile)
  assert.equal(idea.label, 'Add Java')
  assert.equal(idea.after.fit, 90)
  assert.deepEqual(idea.after, assess(sample[5], 50, idea.updated))
  assert.equal(idea.after.status, 'Worth It')
  assert.equal(profile.skills.includes('Java'), false)
  assert.equal(nextStep(sample[6], 50, profile), null)
  assert.equal(nextStep(sample[2], 50, profile).after.status, 'Skipped')
})
test('older saved skill lists and invalid settings are normalized', () => {
  assert.deepEqual(candidate(skills), candidate())
  assert.deepEqual(candidate({ years: -2, automation: 99 }), candidate())
  assert.deepEqual(candidate(['Java','Java','bogus']).skills, ['Java'])
})
