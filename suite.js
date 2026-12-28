import { sample, arrivals, scan, assess, presets, nextStep } from './screen.js'

// Change the identity rule only for the current test invocation.
export function runSuite(defect = false) {
  const identity = defect ? job => job.company + '|' + job.title : undefined
  const read = (jobs, history) => scan(jobs, history, 50, presets.mixed, [], identity)
  const [mint, analyst, dutch, lead, , integration, closed] = sample
  const cases = [
    ['Merge the same vacancy across sources', 1, () => read([mint, sample[8]]).length],
    ['Keep distinct IDs with identical titles', 2, () => read([mint, closed]).length],
    ['Exclude mandatory Dutch at 95%', 'Skipped', () => assess(dutch).status],
    ['Allow optional Dutch', 'Worth It', () => assess(mint).status],
    ['Enforce minimum QA experience', 'Skipped', () => assess(lead).status],
    ['Accept the 50 km boundary', 'Worth It', () => assess({ ...mint, km: 50 }).status],
    ['Exclude 51 km', 'Skipped', () => assess({ ...mint, km: 51 }).status],
    ['Review a flexible gap at 70%', 'Verify', () => assess(arrivals[1]).status],
    ['Review a flexible gap at 75%', 'Verify', () => assess(integration).status],
    ['Require mandatory Java at 76%', 'Skipped', () => assess(arrivals[2]).status],
    ['Hold an unverified form', 'Verify', () => assess(analyst).status],
    ['Verify the sample form', 'Worth It', () => assess(analyst, 50, presets.mixed, true).status],
    ['Never reopen an expired vacancy', 'Skipped', () => assess(closed, 50, presets.mixed, true).status],
    ['Project the effect of Java', 90, () => nextStep(integration, 50, presets.mixed).after.fit],
    ['Preserve interview on rescan', 'Interview', () => read([mint], { a1: 'Interview' })[0].status],
    ['Handle an empty description', null, () => assess({ ...mint, description: '' }).fit]
  ]
  const start = performance.now()
  const results = cases.map(([name, expected, evaluate]) => {
    let actual
    try { actual = evaluate() } catch (error) { actual = 'Error · ' + error.message }
    return { name, expected, actual, pass: actual === expected }
  })
  const elapsed = performance.now() - start
  return { defect, results, elapsed, passed: results.filter(r => r.pass).length, time: Date.now() }
}
