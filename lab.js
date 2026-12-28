import { sample, arrivals, scan, assess, presets, levels } from './screen.js'
import { runSuite } from './suite.js'

const $ = selector => document.querySelector(selector)
function el(tag, label, style) {
  const item = document.createElement(tag)
  item.textContent = label
  if (style) item.className = style
  return item
}
function get(key) {
  try { return JSON.parse(localStorage.getItem('jh-' + key)) } catch { return null }
}
function set(key, data) {
  try { localStorage.setItem('jh-' + key, JSON.stringify(data)) } catch { /* Optional storage */ }
}
export function trace(container, row) {
  container.replaceChildren(...row.checks.map(({ name, state, detail }) => {
    const line = el('div', '', 'rule')
    const color = { Pass: 'Worth', Block: 'Rejected', Review: 'Verify' }[state] || state.split(' ')[0]
    line.append(el('b', name), el('span', state, 'badge ' + color), el('small', detail))
    return line
  }))
}

const runs = get('runs')
const log = Array.isArray(runs) ? runs.filter(r => r && Number.isFinite(r.time)).slice(0, 10) : []
let last
function metric(label, value) {
  const box = el('div', '', 'panel')
  box.append(el('small', label), el('strong', value))
  return box
}
function showResults() {
  const list = $('#results')
  list.replaceChildren()
  const sorted = [...last.results].sort((a,b) => Number(a.pass) - Number(b.pass))
  for (const test of sorted) {
    if ($('#failOnly').checked && test.pass) continue
    const row = el('div', '', 'case')
    row.append(el('span', test.pass ? 'PASS' : 'FAIL', 'badge ' + (test.pass ? 'Worth' : 'Rejected')),
      el('b', test.name), el('small', 'Expected ' + (test.expected ?? 'no score') + ' · Actual ' + (test.actual ?? 'no score')))
    list.append(row)
  }
  if (!list.childElementCount) list.append(el('p', 'No failures in this run.'))
}
function run(defect = false) {
  last = runSuite(defect)
  const { passed, results, elapsed, time } = last
  const total = results.length
  $('#mode').textContent = defect ? 'Lab only · Matching by title and employer loses a vacancy. Restore IDs to rerun.' :
    'Vacancy IDs separate jobs with identical titles. Simulate a defect to see the risk.'
  $('#simulate').textContent = defect ? 'Restore IDs & rerun' : 'Simulate defect'
  $('#simulate').setAttribute('aria-pressed', defect)
  $('#stats').replaceChildren(metric('Passed', passed + ' / ' + total), metric('Failed', total - passed),
    metric('Pass rate', (100 * passed / total).toFixed(1) + '%'), metric('Test time', elapsed < .01 ? '<0.01 ms' : elapsed.toFixed(2) + ' ms'))
  $('#stats').classList.toggle('failed', passed !== total)
  log.unshift({ passed, total, time, defect })
  log.length = Math.min(log.length, 10)
  set('runs', log)
  $('#history').replaceChildren(...log.map(r => {
    const line = el('div', '', 'historyRow')
    line.append(el('b', r.defect ? 'Simulation' : 'Vacancy IDs'),
      el('span', r.passed + '/' + r.total, 'badge ' + (r.passed === r.total ? 'Worth' : 'Rejected')),
      el('small', new Date(r.time).toLocaleString()))
    return line
  }))
  $('#failOnly').checked = false
  showResults()
}

const jobs = [...sample, ...arrivals]
const rows = scan(jobs)
const names = { mixed: 'Hybrid QA', manual: 'Manual tester', senior: 'Automation lead', current: 'Dashboard profile' }
function compare(current) {
  const job = jobs.find(r => r.id === $('#vacancy').value)
  function side(input, target) {
    const person = presets[$(input).value] || current
    const row = assess(job, 50, person)
    const checks = el('div', '')
    trace(checks, row)
    $(target).replaceChildren(el('p', person.years + ' years · ' + levels[person.automation]),
      el('h2', row.fit + '% · ' + row.status), el('p', row.reason), checks)
    return row
  }
  const a = side('#before', '#left')
  const b = side('#after', '#right')
  const delta = b.fit - a.fit
  $('#difference').textContent = (delta > 0 ? '+' : '') + delta + ' points · ' + a.status + ' → ' + b.status
}
const flow = [
  ['Discover', jobs.length + ' listings', 'Two batches supply fictional listings from employers, recruiters and boards. Each carries a source and vacancy ID.'],
  ['Merge', rows.length + ' vacancies', 'A1 appears on two sources. Its copies merge. A7 has the same employer and title but a different ID, so it stays separate.'],
  ['Extract', 'Skill evidence', 'The demo matches keywords in each description against a small vocabulary. For Integration Tester it finds ' + rows.find(r => r.id === 'a6').evidence.map(e => e.skill).join(', ') + '.'],
  ['Screen', rows.filter(r => r.status === 'Worth It').length + ' Worth It', 'The Hybrid QA profile earns up to 60 points for skills, 25 for experience and 15 for automation. Required Dutch can override a 95% score.'],
  ['Verify', rows.filter(r => r.status === 'Verify').length + ' to review', 'A negotiable gap at 70–75% or a missing form above 75% needs a check. Test Analyst moves to Worth It when the simulated form is verified.'],
  ['Track', 'Local history', 'Application stages are saved by vacancy ID in browser storage when available. They take priority on the next scan. No applications are sent.']
]
function explain(i) {
  Array.from($('#flow').children).forEach((button,j) => button.setAttribute('aria-pressed', i === j))
  const [name, value, description] = flow[i]
  $('#explain').replaceChildren(el('h2', name + ' · ' + value), el('p', description))
}

const slides = [
  ['pipeline', 'One vacancy, several sources', 'I use vacancy IDs to merge duplicate listings while preserving different openings with the same title.'],
  ['comparison', 'Why a high score can still fail', 'Compare QA Lead across profiles. Four years misses the seven-year minimum even at 77% fit. The automation lead meets it.'],
  ['tests', 'Test the boundaries', 'These checks execute the demo code in your browser. They exercise distance limits, scoring thresholds and saved decisions.'],
  ['tests', 'Reproduce a defect', 'I switched the lab to match titles and employers. Two separate openings collapsed into one. See the failed assertion below.'],
  ['tests', 'Verify the fix', 'The lab restored vacancy IDs and reran the same suite. Compare the expected and actual counts, then try the simulation yourself.']
]

export function initLab(profile) {
  function theme(dark) {
    document.documentElement.classList.toggle('dark', dark)
    $('#theme').textContent = dark ? 'Light mode' : 'Dark mode'
  }
  theme(get('dark') === true)
  $('#theme').onclick = () => {
    const dark = !document.documentElement.classList.contains('dark')
    theme(dark)
    set('dark', dark)
  }
  for (const row of rows) $('#vacancy').add(new Option(row.title + ' · ' + row.company + ' · ' + row.id.toUpperCase(), row.id))
  $('#vacancy').value = 'a4'
  for (const id of ['#before','#after']) {
    for (const [key,label] of Object.entries(names)) $(id).add(new Option(label, key))
  }
  $('#after').value = 'senior'
  $('#comparison').onchange = () => compare(profile())
  flow.forEach(([label, value], i) => {
    const button = el('button', (i + 1) + ' · ' + label)
    button.append(el('small', value))
    button.onclick = () => explain(i)
    $('#flow').append(button)
  })
  explain(0)
  $('#execute').onclick = () => run(last?.defect)
  $('#simulate').onclick = () => run(!last?.defect)
  $('#failOnly').onchange = showResults

  let page = 'tests', index = 0, timer
  function display(view, guided = false) {
    if (!guided) page = view
    $('#lab').hidden = !view
    $('#home').hidden = !!view
    $('#labTab').setAttribute('aria-pressed', !!view)
    $('#dashboard').setAttribute('aria-pressed', !view)
    for (const button of $('#views').children) {
      const active = view === button.dataset.view
      button.setAttribute('aria-pressed', active)
      $('#' + button.dataset.view).hidden = !active
    }
    if (view === 'comparison') compare(profile())
    if (view === 'tests' && !last) run()
  }
  for (const button of $('#views').children) button.onclick = () => display(button.dataset.view)
  function pause() {
    clearInterval(timer)
    timer = null
    $('#play').textContent = 'Play'
  }
  function lockControls(locked) {
    for (const control of document.querySelectorAll('#lab section:not(#pitch) button, #lab input, #lab select'))
      control.disabled = locked
  }
  function finish() {
    pause()
    $('#views').hidden = false
    $('#pitch').hidden = true
    lockControls(false)
    if (last?.defect) run()
    display('tests')
    $('#execute').focus()
  }
  function leave() {
    if (!$('#pitch').hidden) finish()
  }
  $('#dashboard').onclick = () => { leave(); display(null) }
  $('#labTab').onclick = () => { leave(); display(page) }
  $('#tour').addEventListener('click', () => { leave(); display(null) }, true)
  function slide(i) {
    index = i
    const [view, title, body] = slides[i]
    $('#story').textContent = title
    $('#narration').textContent = body
    $('#stage').textContent = 'Recruiter tour · ' + (i + 1) + ' / ' + slides.length
    $('#previous').disabled = i === 0
    $('#forward').textContent = i === slides.length - 1 ? 'Explore QA Lab' : 'Next →'
    if (view === 'pipeline') explain(1)
    if (view === 'comparison') {
      $('#vacancy').value = 'a4'
      $('#before').value = 'mixed'
      $('#after').value = 'senior'
    }
    if (view === 'tests') run(i === 3)
    display(view, true)
    $('#pitch').dataset.step = i + 1
    $('#pitch').scrollIntoView({ block: 'start' })
  }
  function advance() {
    if (index + 1 === slides.length) finish()
    else slide(index + 1)
  }
  $('#recruit').onclick = () => {
    pause()
    $('#pitch').hidden = false
    $('#views').hidden = true
    lockControls(true)
    slide(0)
    $('#forward').focus({ preventScroll: true })
  }
  $('#play').onclick = () => {
    if (timer) return pause()
    $('#play').textContent = 'Pause'
    timer = setInterval(advance, 12000)
  }
  $('#forward').onclick = () => { pause(); advance() }
  $('#previous').onclick = () => { pause(); slide(index - 1) }
  $('#leave').onclick = finish
  function entry() {
    if (location.hash === '#recruiter') $('#recruit').click()
    if (location.hash === '#qa-lab') $('#labTab').click()
  }
  entry()
  window.addEventListener('hashchange', entry)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#pitch').hidden) finish()
  })
}
