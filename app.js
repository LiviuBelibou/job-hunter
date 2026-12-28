import { candidate, presets, levels, nextStep, assess, sample, arrivals, scan, skills, vocabulary, stages, visible } from './screen.js'

const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const key = 'hunter-demo-v1'
const preferences = 'hunter-demo-settings-v2'
let history = {}, filter = 'All', selected, profile = candidate(), forms = [], runs = 1
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) history = saved
  const prefs = JSON.parse(localStorage.getItem(preferences))
  if (prefs?.profile) profile = candidate(prefs.profile)
  if (Array.isArray(prefs?.forms)) forms = prefs.forms
  if ([25, 50, 75].includes(prefs?.radius)) $('#radius').value = prefs.radius
  if (Number.isSafeInteger(prefs?.runs) && prefs.runs > 0) runs = prefs.runs
} catch { /* Storage is optional. */ }

function save() {
  if (tourState) return
  try {
    localStorage.setItem(key, JSON.stringify(history))
    localStorage.setItem(preferences, JSON.stringify({ profile, forms, runs, radius: Number($('#radius').value) }))
  } catch { /* In-memory mode. */ }
}

function node(tag, label, style) {
  const el = document.createElement(tag)
  el.textContent = label
  if (style) el.className = style
  return el
}

function show(row) {
  selected = row.id
  $('#jobTitle').textContent = row.title
  $('#employer').textContent = [row.company, row.city, row.km + ' km'].join(' · ')
  $('#description').textContent = row.description
  $('#points').replaceChildren(...row.points.map(point => {
    const line = node('div', '')
    line.append(node('span', point.label), meter(point.value, point.max),
      node('b', Number(point.value.toFixed(1)) + ' / ' + point.max))
    return line
  }))
  $('#targets').textContent = 'Role targets · ' + row.years + ' years in QA · ' + levels[row.automation]
  $('#skills').replaceChildren(...row.evidence.map(e =>
    node('span', e.skill + (e.mandatory ? ' (required)' : '') + ' · ' + e.basis, 'badge ' +
      (e.direct ? e.credit === 1 ? 'Worth' : 'Applied' : e.credit ? 'Verify' : 'Rejected'))))
  $('#sources').textContent = row.sources.join(' + ') + ' · Vacancy ' + row.id.toUpperCase() +
    (row.sources.length > 1 ? ' · Merged into one role' : '')
  $('#route').textContent = { verified: 'Sample form verified', unknown: 'Form not checked', expired: 'Vacancy closed' }[row.route]
  $('#outcome').textContent = row.status + ' · ' + (row.fit === null ? 'No score' : row.fit + '% fit')
  $('.outcome').dataset.status = row.status
  $('#reason').textContent = history[row.id] || !row.blockers.length ? row.reason : row.blockers.join(' ')
  $('#apply').hidden = row.status !== 'Worth It'
  $('#skip').hidden = !['Worth It', 'Verify'].includes(row.status)
  $('#undo').hidden = !history[row.id]
  $('#interview').hidden = row.status !== 'Applied'
  $('#reject').hidden = !['Applied', 'Interview'].includes(row.status)
  $('#check').hidden = row.status !== 'Verify' || row.route !== 'unknown' || row.fit <= 75
  const idea = !history[row.id] && nextStep(row, Number($('#radius').value), profile)
  $('#scenario').hidden = $('#add').hidden = !idea
  if (idea) {
    $('#projection').textContent = idea.label + ' → ' + idea.after.fit + '% fit · ' + idea.after.status
    $('#add').textContent = 'Try change · +' + (idea.after.fit - row.fit) + ' pts'
    $('#add').className = row.status === 'Verify' && row.fit <= 75 ? 'primary' : ''
    $('#add').onclick = () => { profile = idea.updated; update() }
  }
  if (!dialog.open) dialog.showModal()
}

function meter(value, max) {
  const track = node('span', '', 'track')
  track.setAttribute('aria-hidden', 'true')
  const fill = node('span', '')
  fill.style.width = 100 * value / max + '%'
  track.append(fill)
  return track
}

levels.forEach((level, i) => $('#automation').add(new Option(level, i)))
$('#preset').onchange = e => { profile = candidate(presets[e.target.value]); update() }
$('#years').oninput = e => { profile = { ...profile, years: Number(e.target.value) }; update() }
$('#automation').onchange = e => { profile = { ...profile, automation: Number(e.target.value) }; update() }

const buttons = new Map()
for (const skill of vocabulary) {
  const chip = node('button', skill)
  chip.onclick = () => {
    const copy = candidate(profile)
    if (!copy.skills.includes(skill)) copy.skills.push(skill)
    else if (!copy.projects.includes(skill)) copy.projects.push(skill)
    else copy.skills = copy.skills.filter(s => s !== skill)
    profile = candidate(copy)
    update()
  }
  buttons.set(skill, chip)
  $('#chips').append(chip)
}

function render() {
  const jobs = runs > 1 ? [...sample, ...arrivals] : sample
  const rows = scan(jobs, history, Number($('#radius').value), profile, forms)
  $('#preset').value = Object.keys(presets).find(k =>
    JSON.stringify(candidate(presets[k])) === JSON.stringify(profile)) || 'custom'
  $('#years').value = profile.years
  $('#yearsLabel').textContent = profile.years + (profile.years === 1 ? ' year' : ' years')
  $('#automation').value = profile.automation
  for (const [skill, chip] of buttons) {
    const project = profile.projects.includes(skill)
    const has = profile.skills.includes(skill)
    chip.setAttribute('aria-pressed', project ? 'mixed' : String(has))
    chip.title = skill + ' · ' + (project ? 'Project' : has ? 'Work' : 'No experience')
    chip.setAttribute('aria-label', chip.title)
  }
  $('#skillCount').textContent = '✓ Work ' + (profile.skills.length - profile.projects.length) +
    '　◇ Project ' + profile.projects.length + '　+ None ' + (vocabulary.length - profile.skills.length) +
    ($('#preset').value === 'mixed' ? '' : '　·　Score changes vs Hybrid QA')
  $('#filters').replaceChildren()
  for (const status of ['All', 'Worth It', 'Verify', ...stages, 'Skipped']) {
    const button = node('button', status)
    button.dataset.status = status
    button.append(node('b', rows.filter(r => status === 'All' || r.status === status).length))
    button.setAttribute('aria-pressed', status === filter)
    button.onclick = () => { filter = status; render() }
    $('#filters').append(button)
  }
  const shown = visible(rows, filter, $('#search').value, $('#sort').value)
  $('#report').textContent = 'Scan ' + runs + ' · ' + jobs.length + ' listings · ' +
    (jobs.length - rows.length) + ' merged · ' + (runs === 1 ? '3 more roles to discover' : runs === 2 ? '3 new roles' : 'No new roles')
  $('#heading').textContent = (filter === 'All' ? 'All roles' : filter) + ' (' + shown.length + ')'
  $('#run').textContent = runs === 1 ? 'Scan for new jobs' : 'Rescan sample jobs'
  $('tbody').replaceChildren()
  for (const row of shown) {
    const tr = node('tr', '')
    const title = node('button', row.title, 'link')
    title.dataset.job = row.id
    title.onclick = () => show(row)
    const role = node('td', '')
    role.append(title)
    if (runs === 2 && row.id.startsWith('b')) role.append(node('span', 'New', 'new'))
    role.append(node('small', row.company + (row.sources.length > 1 ? ' · ' + row.sources.length + ' sources' : '')))
    const status = node('td', '')
    status.append(node('span', row.status, 'badge ' + row.status.split(' ')[0]))
    const score = node('td', row.fit === null ? '—' : row.fit + '%', 'fit')
    if (row.fit !== null) {
      const delta = row.fit - assess(row).fit
      if (delta) score.append(node('span', (delta > 0 ? ' +' : ' ') + delta, delta > 0 ? 'gain' : 'loss'))
      score.append(meter(row.fit, 100))
    }
    tr.append(role, node('td', row.city + ' · ' + row.km + ' km'),
      score, status, node('td', row.reason))
    $('tbody').append(tr)
  }
  if (!shown.length) {
    const cell = node('td', 'No matching roles. Clear the search or choose another status.')
    cell.colSpan = 5
    const tr = node('tr', '')
    tr.append(cell)
    $('tbody').append(tr)
  }
  if (dialog.open) show(rows.find(r => r.id === selected))
}

function update() { save(); render() }
function decide(status) {
  if (status) history[selected] = status
  else delete history[selected]
  if (filter !== 'All') filter = status || 'All'
  dialog.close()
  update()
}

$('#apply').onclick = () => decide('Applied')
$('#skip').onclick = () => decide('Skipped')
$('#interview').onclick = () => decide('Interview')
$('#reject').onclick = () => decide('Rejected')
$('#undo').onclick = () => decide(null)
$('#check').onclick = () => { forms.push(selected); update() }
$('#search').oninput = render
$('#sort').onchange = render
$('#radius').onchange = update
$('#run').onclick = () => {
  filter = 'All'
  $('#search').value = ''
  runs++
  update()
}
$('#reset').onclick = () => {
  history = {}
  filter = 'All'
  profile = candidate()
  forms = []
  runs = 1
  $('#search').value = ''
  $('#sort').value = 'near'
  $('#radius').value = '50'
  update()
}
render()

// A tour uses the regular controls with a disposable copy of the demo state.
const coach = $('#coach')
const steps = [
  ['[data-status="Verify"]', 'Which roles need a closer look?', 'Select Verify to see roles with one open question. This practice run leaves your saved demo untouched.'],
  ['[data-job="a6"]', 'Inspect a 75% match', 'Open Integration Tester at Violet Beacon. Find the skill that separates it from Worth It.'],
  ['#add', 'Test a different profile', 'Java is preferred here. Add it to the sample profile and watch the score change.'],
  ['#apply', 'Track a practice application', 'The match is now 90% and the sample form is verified. Select Mark applied. No application is sent.'],
  [null, 'One application tracked', 'Integration Tester is now in Applied. A rescan preserves this decision. Finish to return to your original demo.']
]
let tourState = null
let currentStep = 0

function clearStep() {
  for (const el of document.querySelectorAll('[data-tour-inert]')) {
    el.inert = false
    delete el.dataset.tourInert
  }
  for (const el of document.querySelectorAll('.spotlight')) {
    el.classList.remove('spotlight')
    el.removeAttribute('aria-describedby')
  }
  $('#exit').removeAttribute('aria-describedby')
  coach.hidden = true
  document.body.append(coach)
}

function startStep(index) {
  clearStep()
  currentStep = index
  const [selector, title, hint] = steps[index]
  const last = index === steps.length - 1
  const target = last ? $('#exit') : $(selector)
  $('#lesson').textContent = title
  $('#hint').textContent = hint
  $('#step').textContent = (index + 1) + ' / ' + steps.length
  $('#progress').value = index + 1
  $('#back').hidden = !index
  $('#exit').textContent = last ? 'Finish tour' : 'Exit tour'
  const anchor = dialog.open ? dialog.querySelector('.bar') : index === 0 ? $('#filters') : $('.scroll')
  anchor.before(coach)
  coach.hidden = false
  for (const el of document.querySelectorAll('button, input, select, a')) {
    if (el !== target && !coach.contains(el) && !el.closest('dialog form')) {
      el.inert = true
      el.dataset.tourInert = ''
    }
  }
  if (!last) target.classList.add('spotlight')
  target.setAttribute('aria-describedby', 'lesson hint')
  target.focus({ preventScroll: true })
  coach.scrollIntoView({ block: 'center' })
  const bottom = (last ? $('[data-job="a6"]') : target).getBoundingClientRect().bottom
  if (bottom > innerHeight - 20) window.scrollBy(0, bottom - innerHeight + 20)
}

function restoreStep(index) {
  clearStep()
  if (dialog.open) dialog.close()
  history = {}
  profile = candidate(index >= 3 ? [...skills, 'Java'] : skills)
  forms = []
  runs = 1
  filter = index === 0 ? 'All' : 'Verify'
  $('#radius').value = '50'
  $('#sort').value = 'near'
  $('#search').value = ''
  render()
  if (index >= 2) show(scan(sample, history, 50, profile).find(r => r.id === 'a6'))
  startStep(index)
}

function exitTour() {
  if (!tourState) return
  clearStep()
  if (dialog.open) dialog.close()
  const original = tourState
  tourState = null
  history = original.history
  profile = original.profile
  forms = original.forms
  filter = original.filter
  runs = original.runs
  $('#radius').value = original.radius
  $('#search').value = original.query
  $('#sort').value = original.sort
  render()
  $('#tour').focus()
  window.scrollTo(0, original.scroll)
}

$('#tour').onclick = () => {
  tourState = { history, profile, forms, filter, runs, radius: $('#radius').value,
    query: $('#search').value, sort: $('#sort').value, scroll: scrollY }
  restoreStep(0)
}
$('#back').onclick = () => restoreStep(currentStep - 1)
$('#exit').onclick = exitTour
document.addEventListener('keydown', event => {
  if (tourState && event.key === 'Escape') {
    event.preventDefault()
    exitTour()
  }
})
dialog.querySelector('form').addEventListener('submit', event => {
  if (tourState) { event.preventDefault(); exitTour() }
})
dialog.addEventListener('cancel', event => {
  if (tourState) { event.preventDefault(); exitTour() }
})
document.addEventListener('click', event => {
  if (!tourState || !event.target.closest('.spotlight')) return
  const next = currentStep + 1
  // Let the real filter, modal, skill and tracking handlers run first.
  event.target.closest('.spotlight').addEventListener('click', () => {
    if (tourState) startStep(next)
  }, { once: true })
}, true)
