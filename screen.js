// Fixed fictional vacancies. A second source can point to the same requisition.
export const skills = ['API', 'SQL', 'Playwright', 'TypeScript', 'Postman', 'Jira']
export const vocabulary = [...skills, 'Java', 'Python', 'Cypress']
export const stages = ['Applied', 'Interview', 'Rejected']
export const levels = ['Manual testing', 'Run tests', 'Write tests', 'Build frameworks']
export const presets = {
  mixed: { years: 4, automation: 2, skills, projects: ['Playwright', 'TypeScript'] },
  manual: { years: 3, automation: 1, skills: ['SQL', 'API', 'Postman', 'Jira'], projects: ['API'] },
  senior: { years: 7, automation: 3, skills: [...skills, 'Java', 'Python'], projects: ['Python'] }
}

export function candidate(value = presets.mixed) {
  const data = Array.isArray(value) ? { skills: value } : value
  const list = vocabulary.filter(s => (Array.isArray(data?.skills) ? data.skills : skills).includes(s))
  return {
    years: Number.isInteger(data?.years) && data.years >= 0 && data.years <= 10 ? data.years : 4,
    automation: Number.isInteger(data?.automation) && levels[data.automation] ? data.automation : 2,
    skills: list,
    projects: list.filter(s => (Array.isArray(data?.projects) ? data.projects : presets.mixed.projects).includes(s))
  }
}

function job(id, title, company, city, km, years, automation, description, extra = {}) {
  return { id, title, company, city, km, years, automation, description, source: 'Employer',
    route: 'verified', flexible: [], mandatory: [], ...extra }
}

const mint = job('a1', 'QA Engineer', 'Mint Atlas', 'Amsterdam', 0, 4, 2,
  'Own checkout regression across web and API. Use SQL to trace defects, log them in Jira and extend our Playwright suite in TypeScript. Dutch is a plus.')
const canal = job('b1', 'API Test Engineer', 'Canal Works', 'Amsterdam', 0, 5, 2,
  'Build regression suites for payment services with API, SQL, Postman and Jira. Reconcile refunds after a failed transfer.')

export const sample = [
  mint,
  job('a2', 'Test Analyst', 'Signal Orchard', 'Utrecht', 35, 6, 1,
    'Investigate discrepancies in subscription renewals using SQL, Jira, API checks and Postman. Pair with support on exploratory testing.', { route: 'unknown', source: 'Job board' }),
  job('a3', 'Software Tester', 'Paper Kite Labs', 'Haarlem', 18, 5, 1,
    'Test a Dutch-language claims portal with API, SQL, Jira and Postman. Fluent Dutch required for customer interviews.'),
  job('a4', 'QA Lead', 'Juniper Relay', 'Amsterdam', 0, 7, 3,
    'Coach a team on release quality. Design a Playwright framework in TypeScript, review API tests and track release risks in Jira. At least seven years in QA required.',
    { source: 'Recruiter', minimumYears: true }),
  job('a5', 'Automation Engineer', 'Dune Circuit', 'Delft', 55, 8, 3,
    'Build test infrastructure in Python and Java. Migrate Cypress tests to Playwright and TypeScript. Python is mandatory for the framework team.', { mandatory: ['Python'] }),
  job('a6', 'Integration Tester', 'Violet Beacon', 'Almere', 22, 5, 3,
    'Trace warehouse events through our API and SQL database. Record failures in Jira and help build a test harness. Java is preferred. Related experience may qualify.',
    { source: 'Job board', flexible: ['Java'] }),
  job('a7', 'QA Engineer', 'Mint Atlas', 'Amsterdam', 0, 6, 3,
    'Check API compatibility across older clients with Postman. Build contract tests for the platform team.', { route: 'expired' }),
  job('a8', 'QA Engineer', 'River Signal', 'Hilversum', 26, 5, 2,
    'Use Postman to test API responses. Trace errors with SQL and Jira. Python is useful for data setup.', { source: 'Recruiter', flexible: ['Python'] }),
  { ...mint, source: 'Job board' }
]

export const arrivals = [
  canal,
  job('b2', 'Web QA Engineer', 'Cobalt Finch', 'Zaandam', 12, 6, 3,
    'Test our checkout using Playwright, TypeScript, Jira and Cypress. Experience with similar tools may replace Cypress.', { source: 'Recruiter', flexible: ['Cypress'] }),
  job('b3', 'Backend Tester', 'Hearth Lane', 'Leiden', 36, 4, 2,
    'Validate order reconciliation with API, SQL, Postman and Java. Java is mandatory.', { source: 'Job board', mandatory: ['Java'] }),
  { ...canal, source: 'Recruiter' }
]

const transfer = { Cypress: 'Playwright', Playwright: 'Cypress' }

export function assess(job, radius = 50, profile = presets.mixed, formChecked = false) {
  const person = candidate(profile)
  const terms = new Set(job.description.toLowerCase().split(/[^a-z]+/))
  const evidence = vocabulary.filter(s => terms.has(s.toLowerCase())).map(skill => {
    const mandatory = job.mandatory?.includes(skill)
    const related = transfer[skill]
    const direct = person.skills.includes(skill)
    const project = person.projects.includes(skill)
    const transferable = !direct && !mandatory && person.skills.includes(related)
    const credit = project ? 0.75 : direct ? 1 : transferable ? 0.4 : 0
    const basis = project ? 'Project' : direct ? 'Work' : transferable ? 'Related · ' + related : 'Missing'
    return { skill, mandatory, credit, basis, weight: mandatory ? 2 : 1, direct }
  })
  const weight = evidence.reduce((sum, e) => sum + e.weight, 0)
  const total = evidence.reduce((sum, e) => sum + e.weight * e.credit, 0)
  const matched = evidence.filter(e => e.direct).map(e => e.skill)
  const missing = evidence.filter(e => !e.direct).map(e => e.skill)
  const points = [
    { label: 'Skills', value: weight ? 60 * total / weight : 0, max: 60 },
    { label: 'QA experience', value: 25 * Math.min(person.years / job.years, 1), max: 25 },
    { label: 'Automation', value: 15 * Math.min(person.automation / job.automation, 1), max: 15 }
  ]
  const fit = weight ? Math.round(points.reduce((sum, p) => sum + p.value, 0)) : null
  const route = formChecked && job.route === 'unknown' ? 'verified' : job.route
  const checks = []
  const blockers = []
  function gate(name, failed, failure, success) {
    if (failed) blockers.push(failure)
    checks.push({ name, state: failed ? 'Block' : 'Pass', detail: failed ? failure : success })
  }
  gate('Availability', route === 'expired', 'The employer closed this vacancy.', 'No closure recorded.')
  gate('Distance', job.km > radius, 'Outside the ' + radius + ' km search radius.', job.km + ' km within ' + radius + ' km.')
  gate('Language', /fluent Dutch required|Dutch fluency is required/i.test(job.description),
    'Dutch fluency is mandatory.', 'No mandatory Dutch detected.')
  gate('Experience', job.minimumYears && person.years < job.years,
    'Requires ' + job.years + ' years in QA. Profile has ' + person.years + '.',
    job.minimumYears ? 'Minimum met.' : 'No hard minimum.')
  for (const skill of job.mandatory || []) {
    gate(skill, !person.skills.includes(skill), skill + ' is mandatory.', 'Required skill present.')
  }
  const flexibleGap = fit >= 70 && fit <= 75 && missing.length && missing.every(s => job.flexible?.includes(s))
  checks.push({ name: 'Fit', state: fit > 75 ? 'Pass' : flexibleGap ? 'Review' : 'Block',
    detail: fit === null ? 'No score.' : fit + '% · ' + (fit > 75 ? 'Above 75%.' : flexibleGap ? 'Flexible gap in the 70–75% band.' : 'Below threshold without an eligible exception.') })
  checks.push({ name: 'Form', state: route === 'verified' ? 'Pass' : route === 'expired' ? 'Block' : 'Review',
    detail: { verified: 'Sample form verified.', expired: 'Vacancy closed.', unknown: 'Verification needed.' }[route] })
  const result = (status, reason) => ({ ...job, fit, matched, missing, points, evidence, blockers, route, status, reason,
    checks: [...checks, { name: 'Screening', state: status, detail: reason }] })
  if (blockers.length) return result('Skipped', blockers[0])
  if (fit === null) return result('Skipped', 'No recognized skills to score.')
  if (flexibleGap)
    return result('Verify', 'Will related experience count for ' + missing.join(', ') + '?')
  if (fit <= 75) return result('Skipped', fit < 70 ? 'Below the 70% review threshold.' : 'No flexible gap to review.')
  if (route !== 'verified') return result('Verify', 'Application form still needs verification.')
  return result('Worth It', missing.length ? missing.join(', ') + ' preferred. Other criteria clear the threshold.' : 'Strong skill match and a verified application form.')
}

// Project the best single change using the same scorer that runs the dashboard.
export function nextStep(job, radius, profile, checked = false) {
  const person = candidate(profile)
  const current = assess(job, radius, profile, checked)
  if (current.fit === null || current.route === 'expired') return null
  const options = []
  function tryChange(label, patch) {
    const updated = candidate({ ...person, ...patch })
    const after = assess(job, radius, updated, checked)
    if (after.fit > current.fit) options.push({ label, updated, after })
  }
  for (const item of current.evidence) {
    if (item.credit === 1) continue
    tryChange((item.direct ? 'Use work experience in ' : 'Add ') + item.skill, {
      skills: [...person.skills, item.skill], projects: person.projects.filter(s => s !== item.skill)
    })
  }
  if (person.years < job.years) tryChange('Set QA experience to ' + job.years + ' years', { years: job.years })
  if (person.automation < job.automation) tryChange('Set automation to “' + levels[job.automation] + '”', { automation: job.automation })
  return options.sort((a, b) => a.after.blockers.length - b.after.blockers.length || b.after.fit - a.after.fit)[0] || null
}

export function scan(jobs, history = {}, radius = 50, profile = presets.mixed, forms = [], identify = job => job.id) {
  const seen = new Map()
  for (const job of jobs) {
    const identity = identify(job)
    const copy = seen.get(identity)
    if (copy) {
      if (!copy.sources.includes(job.source)) copy.sources.push(job.source)
      continue
    }
    const row = assess(job, radius, profile, forms.includes(job.id))
    row.sources = [job.source]
    if ([...stages, 'Skipped'].includes(history[job.id])) {
      row.status = history[job.id]
      row.checks.push({ name: 'Saved decision', state: row.status, detail: 'Your saved stage takes priority.' })
      row.reason = 'You marked this role as ' + row.status + '.'
    }
    seen.set(identity, row)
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
