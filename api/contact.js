const inbox = 'aios.gruop@gmail.com'
const mailFrom = process.env.AIOS_MAIL_FROM || ''
const key = process.env.RESEND_API_KEY || ''
const automatic = validAddress(mailFrom) && /^[!-~]+$/.test(key)
const subject = 'AIOS pilot inquiry'

function validAddress(value) {
  if (typeof value !== 'string' || value.length > 254 || /[^!-~]/.test(value)) return false
  const [local, domain, ...extra] = value.split('@')
  if (extra.length || !domain || local.length > 64 || !/^[a-z0-9_+'-]+(?:\.[a-z0-9_+'-]+)*$/i.test(local))
    return false
  const labels = domain.split('.')
  return (
    labels.length > 1 &&
    /^[a-z]{2,63}$/i.test(labels.at(-1)) &&
    labels.every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))
  )
}

async function notify({ email, message }) {
  if (!automatic) return 'draft'
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: mailFrom,
        to: [inbox],
        reply_to: email,
        subject,
        text: 'Pilot inquiry from ' + email + '\n\n' + message,
      }),
    })
    if (response.ok) {
      const result = await response.json()
      if (typeof result?.id === 'string' && result.id) return 'accepted'
    } else if (response.status >= 400 && response.status < 500) {
      return 'rejected'
    }
  } catch {
    // A timeout may occur after acceptance. Never silently retry or claim delivery.
  }
  return 'unknown'
}

// Vercel provides parsed JSON. The local server supplies a Node request stream.
const maxBytes = 16_384
async function parse(req) {
  if (Number(req.headers['content-length']) > maxBytes) throw new RangeError()
  let body = req.body
  if (body === undefined) {
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > maxBytes) throw new RangeError()
      chunks.push(chunk)
    }
    body = Buffer.concat(chunks)
  }
  const raw = Buffer.isBuffer(body)
    ? body.toString('utf8')
    : typeof body === 'string'
      ? body
      : JSON.stringify(body)
  if (Buffer.byteLength(raw) > maxBytes) throw new RangeError()
  return JSON.parse(raw)
}

// Per-instance burst guard. Use Vercel Firewall for a shared limit across instances.
let windowStart = Date.now()
let attempts = 0
export default async function contact(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  const respond = (code, data = { mail: 'rejected' }) => res.writeHead(code).end(JSON.stringify(data))
  if (req.method === 'GET') return respond(200, { automatic })
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return respond(405)
  }
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
    return respond(415)
  if (req.headers['sec-fetch-site'] === 'cross-site') return respond(403)
  let input
  try {
    input = await parse(req)
  } catch (err) {
    return respond(err instanceof RangeError ? 413 : 400)
  }
  if (!validAddress(input?.email) || typeof input.message !== 'string' || Object.keys(input).length !== 2)
    return respond(400)
  const message = input.message.trim()
  if (!message || input.message.length > 3000 || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(input.message))
    return respond(400)
  if (!automatic) return respond(200, { mail: 'draft' })
  if (Date.now() - windowStart >= 60_000) {
    attempts = 0
    windowStart = Date.now()
  }
  if (attempts >= 25) return respond(429)
  attempts++
  const mail = await notify({ email: input.email, message })
  return respond(mail === 'accepted' ? 202 : 502, { mail })
}
