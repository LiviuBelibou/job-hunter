import { sample, arrivals, scan, skills, vocabulary, stages, visible } from './screen.js'

const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const key = 'hunter-demo-v1'
const preferences = 'hunter-demo-settings-v2'
let history = {}, filter = 'All', selected, profile = [...skills], forms = [], runs = 1
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) history = saved
  const prefs = JSON.parse(localStorage.getItem(preferences))
  if (Array.isArray(prefs?.profile)) profile = vocabulary.filter(s => prefs.profile.includes(s))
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
  $('#skills').textContent = 'Matched · ' + (row.matched.join(', ') || 'None')
  $('#gaps').textContent = 'Missing · ' + (row.missing.join(', ') || 'None')
  $('#sources').textContent = row.sources.join(' + ') + ' · Vacancy ' + row.id.toUpperCase() +
    (row.sources.length > 1 ? ' · Merged into one role' : '')
  $('#route').textContent = { verified: 'Sample form verified', unknown: 'Form not checked', expired: 'Vacancy closed' }[row.route]
  $('#outcome').textContent = row.status + ' · ' + (row.fit === null ? 'No score' : row.fit + '% fit')
  $('#reason').textContent = row.reason
  $('#apply').hidden = row.status !== 'Worth It'
  $('#skip').hidden = !['Worth It', 'Verify'].includes(row.status)
  $('#undo').hidden = !history[row.id]
  $('#interview').hidden = row.status !== 'Applied'
  $('#reject').hidden = !['Applied', 'Interview'].includes(row.status)
  $('#check').hidden = row.status !== 'Verify' || row.route !== 'unknown' || row.fit <= 75
  $('#add').hidden = row.status !== 'Verify' || row.fit > 75 || !row.missing.length
  $('#add').textContent = 'Add ' + row.missing.join(' and ') + ' to sample profile'
  $('#add').onclick = () => { profile.push(...row.missing); update() }
  if (!dialog.open) dialog.showModal()
}

const buttons = new Map()
for (const skill of vocabulary) {
  const chip = node('button', skill)
  chip.onclick = () => {
    profile = profile.includes(skill) ? profile.filter(s => s !== skill) : [...profile, skill]
    update()
  }
  buttons.set(skill, chip)
  $('#chips').append(chip)
}

function render() {
  const jobs = runs > 1 ? [...sample, ...arrivals] : sample
  const rows = scan(jobs, history, Number($('#radius').value), profile, forms)
  for (const [skill, chip] of buttons) chip.setAttribute('aria-pressed', profile.includes(skill))
  $('#skillCount').textContent = profile.length + ' of ' + vocabulary.length + ' selected'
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
    tr.append(role, node('td', row.city + ' · ' + row.km + ' km'),
      node('td', row.fit === null ? '—' : row.fit + '%', 'fit'), status, node('td', row.reason))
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
  profile = [...skills]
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
  ['#apply', 'Track a practice application', 'The match is now 100% and the sample form is verified. Select Mark applied. No application is sent.'],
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
  profile = index >= 3 ? [...skills, 'Java'] : [...skills]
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
