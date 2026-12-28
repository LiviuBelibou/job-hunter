// Fixed fixtures make the same decisions reproducible on any day.
export const skills = ['API', 'SQL', 'Playwright', 'TypeScript', 'Postman', 'Jira']
export const vocabulary = [...skills, 'Java', 'Python', 'Cypress']
export const stages = ['Applied', 'Interview', 'Rejected']

function listings(rows) {
  return rows.map(([id, title, company, city, km, description, route = 'verified', source = 'Employer', flexible = []]) =>
    ({ id, title, company, city, km, description, route, source, flexible }))
}

export const sample = listings([
  ['a1', 'QA Engineer', 'Mint Atlas', 'Amsterdam', 0, 'API, SQL, Playwright, Jira, TypeScript. Dutch is a plus.'],
  ['a2', 'Test Analyst', 'Signal Orchard', 'Utrecht', 35, 'SQL, Jira, API, Postman and exploratory testing.', 'unknown', 'Job board'],
  ['a3', 'Software Tester', 'Paper Kite Labs', 'Haarlem', 18, 'API, SQL, Jira, Postman. Fluent Dutch required.'],
  ['a4', 'QA Lead', 'Juniper Relay', 'Amsterdam', 0, 'Playwright, API, Jira and TypeScript.', 'verified', 'Recruiter'],
  ['a5', 'Automation Engineer', 'Dune Circuit', 'Delft', 55, 'Playwright, TypeScript and API testing.'],
  ['a6', 'Integration Tester', 'Violet Beacon', 'Almere', 22, 'Test our integrations with API, SQL and Jira. Java is preferred. Related experience may qualify.', 'verified', 'Job board', ['Java']],
  ['a7', 'QA Engineer', 'Mint Atlas', 'Amsterdam', 0, 'API and Postman.', 'expired'],
  ['a8', 'QA Engineer', 'River Signal', 'Hilversum', 26, 'Postman, API, Jira, SQL and Python.', 'verified', 'Recruiter'],
  ['a1', 'QA Engineer', 'Mint Atlas', 'Amsterdam', 0, 'API, SQL, Playwright, Jira, TypeScript. Dutch is a plus.', 'verified', 'Job board']
])

export const arrivals = listings([
  ['b1', 'API Test Engineer', 'Canal Works', 'Amsterdam', 0, 'Build regression suites for payment services with API, SQL, Postman and Jira.'],
  ['b2', 'Web QA Engineer', 'Cobalt Finch', 'Zaandam', 12, 'Test our checkout using Playwright, TypeScript, Jira and Cypress. Experience with similar tools may replace Cypress.', 'verified', 'Recruiter', ['Cypress']],
  ['b3', 'Backend Tester', 'Hearth Lane', 'Leiden', 36, 'Validate order reconciliation with API, SQL, Postman and Java. Java is mandatory.', 'verified', 'Job board'],
  ['b1', 'API Test Engineer', 'Canal Works', 'Amsterdam', 0, 'Build regression suites for payment services with API, SQL, Postman and Jira.', 'verified', 'Recruiter']
])

export function assess(job, radius = 50, profile = skills, formChecked = false) {
  const terms = new Set(job.description.toLowerCase().split(/[^a-z]+/))
  const required = vocabulary.filter(s => terms.has(s.toLowerCase()))
  const matched = required.filter(s => profile.includes(s))
  const missing = required.filter(s => !profile.includes(s))
  const fit = required.length ? Math.round(100 * matched.length / required.length) : null
  const route = formChecked && job.route === 'unknown' ? 'verified' : job.route
  const result = (status, reason) => ({ ...job, fit, matched, missing, route, status, reason })
  if (route === 'expired') return result('Skipped', 'The employer closed this vacancy.')
  if (job.km > radius) return result('Skipped', 'Outside the ' + radius + ' km search radius.')
  if (/fluent Dutch required|Dutch fluency is required/i.test(job.description))
    return result('Skipped', 'Dutch fluency is mandatory.')
  if (fit === null) return result('Skipped', 'No recognized skills to score.')
  const mandatory = missing.find(s => job.description.includes(s + ' is mandatory'))
  if (mandatory) return result('Skipped', mandatory + ' is mandatory.')
  if (fit >= 70 && fit <= 75 && missing.every(s => job.flexible?.includes(s)))
    return result('Verify', 'Will related experience count for ' + missing.join(', ') + '?')
  if (fit <= 75) return result('Skipped', fit < 70 ? 'Below the 70% review threshold.' : 'No flexible gap to review.')
  if (route !== 'verified') return result('Verify', 'Application form still needs verification.')
  return result('Worth It', 'Skill match above 75% and application form verified.')
}

export function scan(jobs, history = {}, radius = 50, profile = skills, forms = []) {
  const seen = new Map()
  for (const job of jobs) {
    const copy = seen.get(job.id)
    if (copy) {
      if (!copy.sources.includes(job.source)) copy.sources.push(job.source)
      continue
    }
    const row = assess(job, radius, profile, forms.includes(job.id))
    row.sources = [job.source]
    if ([...stages, 'Skipped'].includes(history[job.id])) {
      row.status = history[job.id]
      row.reason = 'You marked this role as ' + row.status + '.'
    }
    seen.set(job.id, row)
  }
  return [...seen.values()].sort((a, b) => a.km - b.km)
}

export function visible(rows, filter, query, sort) {
  const words = query.toLowerCase().trim().split(/\s+/)
  const list = rows.filter(r => (filter === 'All' || r.status === filter) &&
    words.every(w => [r.title, r.company, r.city, r.description, ...r.sources].join(' ').toLowerCase().includes(w)))
  if (sort === 'fit') list.sort((a, b) => (b.fit ?? -1) - (a.fit ?? -1))
  return list
}
