// Fixed fixtures keep the same decisions reproducible on any day.
export const sample = [
  ['a1', 'QA Engineer', 'Mint Atlas', 'Amsterdam', 0, 'API, SQL, Playwright, Jira, TypeScript. Dutch is a plus.'],
  ['a2', 'Test Analyst', 'Signal Orchard', 'Utrecht', 35, 'SQL, Jira, API, Postman and exploratory testing.', 'unknown'],
  ['a3', 'Software Tester', 'Paper Kite Labs', 'Haarlem', 18, 'API, SQL, Jira, Postman. Fluent Dutch required.'],
  ['a4', 'QA Lead', 'Juniper Relay', 'Amsterdam', 0, 'Playwright, API, Jira and TypeScript.'],
  ['a5', 'Automation Engineer', 'Dune Circuit', 'Delft', 55, 'Playwright, TypeScript and API testing.'],
  ['a6', 'Integration Tester', 'Violet Beacon', 'Almere', 22, 'API, SQL, Jira and Java.'],
  ['a7', 'QA Engineer', 'Mint Atlas', 'Amsterdam', 0, 'API and Postman.', 'expired'],
  ['a8', 'QA Engineer', 'River Signal', 'Hilversum', 26, 'Postman, API, Jira, SQL and Python.'],
  ['a1', 'QA Engineer', 'Mint Atlas', 'Amsterdam', 0, 'API, SQL, Playwright, Jira, TypeScript. Dutch is a plus.']
].map(([id, title, company, city, km, description, route = 'verified']) =>
  ({ id, title, company, city, km, description, route }))

export const skills = ['API', 'SQL', 'Playwright', 'TypeScript', 'Postman', 'Jira']
const vocabulary = [...skills, 'Java', 'Python', 'Cypress']

export function assess(job, radius = 50) {
  const terms = new Set(job.description.toLowerCase().split(/[^a-z]+/))
  const required = vocabulary.filter(s => terms.has(s.toLowerCase()))
  const matched = required.filter(s => skills.includes(s))
  const fit = required.length ? 100 * matched.length / required.length : null
  const result = (status, reason) => ({ ...job, fit, status, reason })
  if (job.route === 'expired') return result('Skipped', 'The employer closed this vacancy.')
  if (job.km > radius) return result('Skipped', 'Outside the ' + radius + ' km search radius.')
  if (/fluent Dutch required|Dutch fluency is required/i.test(job.description))
    return result('Skipped', 'Dutch fluency is mandatory.')
  if (fit === null) return result('Skipped', 'No recognized skills to score.')
  if (fit <= 75) return result('Skipped', 'The match must exceed 75%.')
  if (job.route !== 'verified') return result('Verify', 'Application form still needs verification.')
  return result('Worth It', 'Skill match above 75% and application form verified.')
}

export function scan(jobs, history = {}, radius = 50) {
  const seen = new Set()
  const rows = []
  for (const job of jobs) {
    if (seen.has(job.id)) continue
    seen.add(job.id)
    const row = assess(job, radius)
    if (['Applied', 'Skipped'].includes(history[job.id])) {
      row.status = history[job.id]
      row.reason = 'You marked this role as ' + row.status + '.'
    }
    rows.push(row)
  }
  return rows.sort((a, b) => a.km - b.km)
}
