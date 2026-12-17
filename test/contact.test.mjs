import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'

// All calls to the mail service are intercepted, even if the shell has real credentials.
delete process.env.RESEND_API_KEY
delete process.env.AIOS_MAIL_FROM
const draft = (await import('../api/contact.js?draft')).default
process.env.RESEND_API_KEY = 'mock-test-value'
process.env.AIOS_MAIL_FROM = 'pilot@example.org'
const send = (await import('../api/contact.js?send')).default
const inquiry = { email: 'operator+demo@example.org', message: 'Test request\nCc: nobody@example.org' }
async function run(handler, body, method = 'POST', headers = {}, stream = false) {
  const req = Readable.from(stream ? [Buffer.from(JSON.stringify(body))] : [])
  if (!stream) req.body = body
  req.headers = { 'content-type': 'application/json', ...headers }
  req.method = method
  const result = {}
  await handler(req, {
    setHeader(k, v) {
      if (k === 'Cache-Control') assert.equal(v, 'no-store')
    },
    writeHead(code) {
      result.code = code
      return this
    },
    end(json) {
      result.body = JSON.parse(json)
    },
  })
  return result
}

test('no provider when unconfigured, fixed recipient, no inquiry storage', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ id: 'test' }))
  assert.deepEqual(await run(draft, null, 'GET'), { code: 200, body: { automatic: false } })
  assert.deepEqual(await run(draft, inquiry), { code: 200, body: { mail: 'draft' } })
  assert.deepEqual(await run(send, null, 'GET'), { code: 200, body: { automatic: true } })
  assert.equal(mock.mock.callCount(), 0)
  assert.deepEqual(await run(send, inquiry, 'POST', {}, true), { code: 202, body: { mail: 'accepted' } })
  assert.equal(mock.mock.callCount(), 1)
  const [url, request] = mock.mock.calls[0].arguments
  assert.equal(url, 'https://api.resend.com/emails')
  assert.equal(request.headers.Authorization, 'Bearer mock-test-value')
  assert.equal(request.redirect, 'error')
  assert.deepEqual(JSON.parse(request.body), {
    to: ['aios.gruop@gmail.com'],
    from: 'pilot@example.org',
    reply_to: inquiry.email,
    subject: 'AIOS pilot inquiry',
    text: 'Pilot inquiry from ' + inquiry.email + '\n\n' + inquiry.message,
  })
})
test('validation runs before mail submission', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  for (const bad of [
    null,
    'invalid-json',
    { ...inquiry, to: 'other@example.com' },
    { ...inquiry, subject: 'Change' },
    { ...inquiry, email: 'test@a.org\r\nBcc:user@b.org' },
    { ...inquiry, email: 'x@example.org,y@example.net' },
    { ...inquiry, message: ' ' },
    { ...inquiry, message: 'a'.repeat(3001) },
  ])
    assert.equal((await run(send, bad)).code, 400)
  assert.equal((await run(send, inquiry, 'DELETE')).code, 405)
  for (const [key, value, status] of [
    ['content-type', 'text/plain', 415],
    ['content-length', '18000', 413],
    ['sec-fetch-site', 'cross-site', 403],
  ])
    assert.equal((await run(send, inquiry, 'POST', { [key]: value })).code, status)
  assert.equal(mock.mock.callCount(), 0)
})
test('rejection, provider errors and ambiguous replies never report acceptance', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 403 }))
  assert.deepEqual(await run(send, inquiry), { code: 502, body: { mail: 'rejected' } })
  for (const attempt of [
    async () => Response.json({}),
    async () => new Response(null, { status: 503 }),
    async () => {
      throw Error('timeout')
    },
  ]) {
    mock.mock.mockImplementation(attempt)
    assert.deepEqual(await run(send, inquiry), { code: 502, body: { mail: 'unknown' } })
  }
  assert.equal(mock.mock.callCount(), 4)
})
