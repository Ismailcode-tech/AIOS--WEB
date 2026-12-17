import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import contact from '../api/contact.js'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}
const root = new URL('../public/', import.meta.url)
const port = Number(process.env.PORT || 3000)
createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (path === '/api/contact' || path === '/contact') return contact(req, res)
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
  const file = path === '/' ? 'index.html' : path.slice(1)
  const type = types[extname(file)]
  if (!type || !/^(?:fonts\/|studies\/)?[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file))
    return res.writeHead(404).end()
  try {
    const data = await readFile(new URL(file, root))
    res.writeHead(200, { 'Content-Type': type }).end(data)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('Local AIOS site at http://127.0.0.1:' + port))
