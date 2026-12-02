// Unit checks for the API client's token handling. Run: node --test tests/api.unit.test.js
import assert from 'node:assert/strict'
import { test } from 'node:test'

// Minimal browser stand-ins for api.js.
const store = new Map()
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
globalThis.atob = (s) => Buffer.from(s, 'base64').toString('binary')

const jwt = (payload) => `x.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.y`
let calls = []
const reply = (status, body) => ({ status, ok: status < 400, json: async () => body })

const { api, tokens, tokenUser } = await import('../src/app/api.js')

test('tokenUser reads the public part of a login token', () => {
  assert.deepEqual(tokenUser(jwt({ _id: '1', role: 'Founder' })), { _id: '1', role: 'Founder' })
  assert.equal(tokenUser('garbage'), null)
})

test('a 401 refreshes the token once and retries', async () => {
  tokens.set({ accessToken: 'old', refreshToken: 'r1' })
  calls = []
  globalThis.fetch = async (url, opts) => {
    calls.push([url.replace(/^.*?(\/[a-z])/i, '$1'), opts.headers.Authorization])
    if (url.endsWith('/api/refreshToken')) return reply(200, { accessToken: 'new' })
    return opts.headers.Authorization === 'Bearer new' ? reply(200, { ok: 1 }) : reply(401, { message: 'expired' })
  }
  assert.deepEqual(await api('/posts/getPosts'), { ok: 1 })
  assert.equal(tokens.access, 'new')
  assert.equal(calls.length, 3)
})

test('a failed refresh logs out', async () => {
  tokens.set({ accessToken: 'old', refreshToken: 'bad' })
  globalThis.fetch = async (url) => reply(401, { message: url.endsWith('/refreshToken') ? 'Session expired' : 'expired' })
  await assert.rejects(api('/posts/getPosts'), /expired/)
  assert.equal(tokens.access, null)
})

test('network errors retry reads once but never writes', async () => {
  let n = 0
  globalThis.fetch = async () => { n++; throw new TypeError('network') }
  await assert.rejects(api('/posts/getPosts'), /reach Startsy/)
  assert.equal(n, 2)
  n = 0
  await assert.rejects(api('/posts/createPost/textBlog', { method: 'POST', body: {} }), /reach Startsy/)
  assert.equal(n, 1)
})
