import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const routes = new Map([
  ['/jh.svg', 'jh.svg'], ['/job-hunter.png', 'job-hunter.png'],
  ['/lab.js', 'lab.js'], ['/suite.js', 'suite.js'], ['/lab.css', 'lab.css'],
  ['/', 'index.html'], ['/index.html', 'index.html'],
  ['/app.js', 'app.js'], ['/screen.js', 'screen.js'], ['/style.css', 'style.css']
])
createServer(async (req, res) => {
  const file = routes.get(req.url.split('?')[0])
  if (!file) return res.writeHead(404).end()
  const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png' }[file.split('.').pop()]
  res.setHeader('Content-Type', mime)
  res.end(await readFile(new URL(file, import.meta.url)))
}).listen(4173, '127.0.0.1', () => console.log('Job Hunter running at http://127.0.0.1:4173'))
