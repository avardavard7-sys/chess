import assert from 'node:assert/strict'
import { selectGoogle, googleReturn, completeGoogle } from './google.js'
import { createClient } from '@supabase/supabase-js'
const origin = 'https://chess-ashy-beta.vercel.app'
let target,
  clean,
  exchanges = 0
const mem = new Map()
globalThis.sessionStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => mem.set(k, v),
  removeItem: (k) => mem.delete(k),
}
globalThis.location = {
  origin,
  search: '?arena=abcdef123456',
  hash: '',
  assign: (x) => {
    target = new URL(x)
  },
}
globalThis.history = {
  replaceState: (a, b, x) => {
    clean = x
    location.search = new URL(x, origin).search
    location.hash = ''
  },
}
const db = () =>
  createClient('https://school.example.org', 'test', {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: false,
      storage: sessionStorage,
      autoRefreshToken: false,
    },
    global: {
      fetch: async (url, opts) => {
        assert.match(url.toString(), /token\?grant_type=pkce/)
        const params = JSON.parse(opts.body)
        assert.equal(params.auth_code, 'example-code')
        assert(params.code_verifier.length > 40)
        exchanges++
        return Response.json({
          access_token: 'test-only',
          refresh_token: 'test-only',
          expires_in: 3600,
          user: { id: 'example' },
        })
      },
    },
  })
const one = db()
await selectGoogle(one.auth, 4)
assert.equal(target.hostname, 'school.example.org')
for (const [k, v] of Object.entries({
  redirect_to: origin + '/palace.html',
  provider: 'google',
  prompt: 'select_account',
  code_challenge_method: 's256',
}))
  assert.equal(target.searchParams.get(k), v)
assert(target.searchParams.get('code_challenge'))
assert(!target.href.includes('abcdef123456'))
location.search = '?code=example-code'
let resume = googleReturn()
assert.equal(clean, '/palace?arena=abcdef123456')
assert.equal(resume.avatar, 4)
const two = db()
assert(await completeGoogle(two.auth, resume))
assert.equal(exchanges, 1)
assert.equal((await two.auth.getSession()).data.session.user.id, 'example')
assert.equal(await completeGoogle(two.auth, resume), false)
assert.equal(googleReturn(), null)
location.search = '?code=another'
await assert.rejects(() => completeGoogle(two.auth, googleReturn()), /ещё раз/)
await selectGoogle(one.auth, 2)
location.hash = '#error=access_denied&error_description=Cancelled'
await assert.rejects(() => completeGoogle(two.auth, googleReturn()), /отменён/)
assert.equal(exchanges, 1)
assert.equal(location.hash, '')
await assert.rejects(
  () => selectGoogle({ signInWithOAuth: async () => ({ error: true }) }, 0),
  /не открылся/,
)
assert(!mem.has('hk:google:pending:v1'))
console.log(
  'PASS real SDK + mocked auth server: Google choice, PKCE, invitation, avatar, cancel, retry, stale redirect, single exchange',
)
