import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const assets = new Map([['/', 'public/index.html']])
for (const name of [
  'style.css',
  'dm.woff2',
  'app.mjs',
  'reader.mjs',
  'pdf-envelope.mjs',
  'decision.mjs',
  'rows.mjs',
])
  assets.set('/' + name, 'public/' + name)
for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs'])
  assets.set('/' + name, 'node_modules/pdfjs-dist/legacy/build/' + name)
for (const pair of ['change', 'same', 'doubt'])
  for (const role of ['a', 'b']) {
    const path = '/demo/' + pair + '-' + role + '.pdf'
    assets.set(path, 'public' + path)
  }
export function createApp() {
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; worker-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    )
    if (req.headers.host !== '127.0.0.1:' + req.socket.localPort) return res.writeHead(403).end()
    if (req.method !== 'GET') return res.writeHead(405).end()
    const name = assets.get(req.url)
    if (!name) return res.writeHead(404).end()
    try {
      const bytes = await readFile(new URL(name, import.meta.url))
      const mime = {
        woff2: 'font/woff2',
        html: 'text/html',
        css: 'text/css',
        mjs: 'text/javascript',
        pdf: 'application/pdf',
      }
      res.writeHead(200, { 'Content-Type': mime[name.split('.').pop()] }).end(bytes)
    } catch {
      res.writeHead(404).end()
    }
  })
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  createApp().listen(4319, '127.0.0.1', () => console.log('http://127.0.0.1:4319'))
