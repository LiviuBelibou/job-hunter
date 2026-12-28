import { initLab, trace } from './lab.js'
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
  if (selected !== row.id || !dialog.open) $('#inspector').open = false
  trace($('#trace'), row)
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
const discover = '1 · Discover jobs'
const review = '2 · Check eligibility'
const improve = '3 · Explore fit'
const track = '4 · Track an application'
const steps = [
  [discover, null, 'Find a job and track it', 'Follow the green outline to practice with a fictional QA profile. Nothing is sent. Your own demo returns when you finish or exit.', 'Start practice →'],
  [discover, '#run', 'Start with eight roles', 'The sample tester has four years in QA and searches within 50 km of Amsterdam. Select Scan for new jobs.'],
  [discover, '[data-status="Skipped"]', 'Four listings added three jobs', 'Hunter merged two listings for the same vacancy. You now have 11 roles. Select Skipped to see what ruled some out.'],
  [review, '[data-job="a3"]', 'Why skip a 95% match?', 'Fit measures skills and experience. Open Software Tester at Paper Kite Labs to check its requirements.'],
  [review, null, 'A requirement overrides the score', 'The employer requires fluent Dutch. The sample tester cannot meet that requirement, so even a perfect score would leave this role in Skipped.', 'Explore Verify →'],
  [review, '[data-status="Verify"]', 'Find an open question', 'Verify holds roles with a question Hunter can resolve. Select Verify to compare two examples.'],
  [review, '[data-job="a2"]', 'Check the application route', 'Open Test Analyst at Signal Orchard. Its 92% score clears the threshold, but the form still needs checking.'],
  [review, '#check', 'Is there a working form?', 'Select Simulate form check. This checks a fictional application route without contacting an employer.'],
  [review, null, 'Test Analyst is now Worth It', 'The score stayed at 92%. Confirming the form cleared the last question. Now try a role with a skill gap.', 'Return to Verify →'],
  [improve, '[data-job="a6"]', 'Look at the 75% boundary', 'Open Integration Tester at Violet Beacon. A score of 70–75% can enter Verify when the missing skill is negotiable.'],
  [improve, null, 'Where did 75 points come from?', 'Three of four skills earn 45 points. Four years in QA add 20 and automation adds 10. Java is preferred, so you can test its impact.', 'Try a profile change →'],
  [improve, '#add', 'Change one skill', 'Select Try change to add Java work experience to the practice profile. All roles will be scored again.'],
  [improve, '#apply', 'Java added 15 points', '90% clears the 75% threshold and the form is verified. Select Mark applied to record a practice application. Nothing is sent.'],
  [track, '[data-job="a6"]', 'Find your application', 'The Applied list now contains Integration Tester. Open it again to record an interview.'],
  [track, '#interview', 'Record an interview', 'Select Mark interview to move the application to its next stage.'],
  [track, '#run', 'Will a rescan keep your progress?', 'Select Rescan sample jobs. Hunter checks the listings again and keeps the stages you recorded.'],
  [track, '[data-status="Interview"]', 'Check the saved stage', 'The rescan found no new jobs. Select Interview to find your application.'],
  [track, null, 'Your interview is still here', 'You screened a role, verified a form and tracked an application. Finish to restore your demo. Try switching the sample profile to Automation lead next.']
]
const snapshots = []
$('#progress').max = steps.length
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
  $('#lessonRow')?.remove()
  delete dialog.dataset.lesson
}

function startStep(index) {
  clearStep()
  currentStep = index
  const [chapter, selector, title, hint, action] = steps[index]
  const last = index === steps.length - 1
  const target = last ? $('#exit') : $(selector || '#next')
  snapshots[index] = { history: { ...history }, profile: candidate(profile), forms: [...forms],
    runs, filter, job: dialog.open ? selected : null }
  $('#chapter').textContent = chapter
  $('#next').hidden = !action
  $('#next').textContent = action || ''
  $('#lesson').textContent = title
  $('#hint').textContent = hint
  $('#step').textContent = (index + 1) + ' / ' + steps.length
  $('#progress').value = index + 1
  $('#back').hidden = !index
  $('#exit').textContent = last ? 'Finish tour' : 'Exit tour'
  if (dialog.open) {
    dialog.dataset.lesson = action && selected === 'a6' ? 'score' : selector === '#add' ? 'change' : 'decision'
    dialog.querySelector('.bar').before(coach)
  } else if (target.closest('tr')) {
    const row = node('tr', '')
    row.id = 'lessonRow'
    const cell = row.insertCell()
    cell.colSpan = 5
    cell.append(coach)
    target.closest('tr').before(row)
  } else {
    const anchor = last ? $('.scroll') : !index || target.id === 'run' ? $('.intro') : $('#filters')
    anchor.before(coach)
  }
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
  const container = dialog.open ? dialog : document.scrollingElement
  const top = dialog.open ? dialog.getBoundingClientRect().top : 0
  const end = Math.max(coach.getBoundingClientRect().bottom, target.getBoundingClientRect().bottom)
  const start = coach.getBoundingClientRect().top
  container.scrollTop += (start + end - container.clientHeight) / 2 - top
  target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function restoreStep(index) {
  clearStep()
  if (dialog.open) dialog.close()
  const saved = snapshots[index]
  history = { ...saved?.history }
  profile = candidate(saved?.profile)
  forms = [...(saved?.forms || [])]
  runs = saved?.runs || 1
  filter = saved?.filter || 'All'
  $('#radius').value = '50'
  $('#sort').value = 'near'
  $('#search').value = ''
  render()
  if (saved?.job) {
    const jobs = runs > 1 ? [...sample, ...arrivals] : sample
    show(scan(jobs, history, 50, profile, forms).find(r => r.id === saved.job))
  }
  startStep(index)
}

$('#next').onclick = () => {
  if (dialog.open && dialog.dataset.lesson !== 'score') dialog.close()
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
  snapshots.length = 0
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

initLab(() => profile)
