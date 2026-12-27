import { sample, scan, skills } from './screen.js'

const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const key = 'hunter-demo-v1'
let history = {}, filter = 'All', selected, radius = 50, runs = 1
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved && typeof saved === 'object') history = saved
} catch { /* Storage is optional. */ }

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
  $('#skills').textContent = skills.join(', ')
  $('#outcome').textContent = row.status + ' · ' + (row.fit ?? 'No score') + (row.fit === null ? '' : '% fit')
  $('#reason').textContent = row.reason
  $('#apply').hidden = row.status !== 'Worth It'
  $('#skip').hidden = !['Worth It', 'Verify'].includes(row.status)
  $('#undo').hidden = !history[row.id]
  dialog.showModal()
}

function render() {
  const rows = scan(sample, history, radius)
  const subset = status => rows.filter(r => status === 'All' || r.status === status)
  $('#filters').replaceChildren()
  for (const status of ['All', 'Worth It', 'Verify', 'Applied', 'Skipped']) {
    const button = node('button', status)
    button.append(node('b', subset(status).length))
    button.setAttribute('aria-pressed', status === filter)
    button.onclick = () => { filter = status; render() }
    $('#filters').append(button)
  }
  $('#report').textContent = 'Scan ' + runs + ' · ' + sample.length + ' listings · ' +
    (sample.length - rows.length) + ' duplicate removed'
  $('#heading').textContent = filter === 'All' ? 'All roles' : filter
  $('tbody').replaceChildren()
  for (const row of subset(filter)) {
    const tr = node('tr', '')
    const title = node('button', row.title, 'link')
    title.onclick = () => show(row)
    const role = node('td', '')
    role.append(title, node('small', row.company))
    const status = node('td', '')
    status.append(node('span', row.status, 'badge ' + row.status.split(' ')[0]))
    tr.append(role, node('td', row.city + ' · ' + row.km + ' km'),
      node('td', row.fit === null ? '—' : row.fit + '%', 'fit'), status, node('td', row.reason))
    $('tbody').append(tr)
  }
  if (!subset(filter).length) {
    const cell = node('td', 'No roles in this group. Select All to see every vacancy.')
    cell.colSpan = 5
    const tr = node('tr', '')
    tr.append(cell)
    $('tbody').append(tr)
  }
}

function decide(status) {
  if (status) history[selected] = status
  else delete history[selected]
  try { localStorage.setItem(key, JSON.stringify(history)) } catch { /* Keep in memory. */ }
  dialog.close()
  render()
}

$('#apply').onclick = () => decide('Applied')
$('#skip').onclick = () => decide('Skipped')
$('#undo').onclick = () => decide(null)
$('#run').onclick = () => {
  radius = Number($('#radius').value)
  filter = 'All'
  runs++
  render()
}
$('#reset').onclick = () => {
  history = {}
  filter = 'All'
  radius = 50
  runs = 1
  $('#radius').value = '50'
  try { localStorage.removeItem(key) } catch { /* In-memory mode. */ }
  render()
}
render()
