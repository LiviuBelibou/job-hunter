import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const routes = new Map([
  ['/', 'index.html'], ['/index.html', 'index.html'],
  ['/app.js', 'app.js'], ['/screen.js', 'screen.js'], ['/style.css', 'style.css']
])
createServer(async (req, res) => {
  const file = routes.get(req.url.split('?')[0])
  if (!file) return res.writeHead(404).end()
  const mime = file.endsWith('html') ? 'text/html' : file.endsWith('css') ? 'text/css' : 'text/javascript'
  res.setHeader('Content-Type', mime + '; charset=utf-8')
  res.end(await readFile(new URL(file, import.meta.url)))
}).listen(4173, '127.0.0.1', () => console.log('Job Hunter running at http://127.0.0.1:4173'))
