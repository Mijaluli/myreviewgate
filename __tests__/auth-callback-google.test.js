import { describe, it, expect, vi, beforeEach } from 'vitest'

let session, store, tokenRow, googleLocations
const writes = []

vi.mock('next/headers', () => ({ cookies: () => ({}) }))

const table = (name, answer) => {
  const q = { name, ops: [] }
  const chain = new Proxy(q, {
    get: (t, k) => k === 'then'
      ? res => res(answer(t))
      : (...args) => { t.ops.push([k, ...args]); if (k === 'upsert') writes.push([name, args[0]]); return chain },
  })
  return chain
}

vi.mock('@supabase/auth-helpers-nextjs', () => ({
  createRouteHandlerClient: () => ({
    auth: {
      exchangeCodeForSession: async () => ({ data: { session } }),
      getUser: async () => ({ data: { user: { id: 'u1' } } }),
    },
    from: name => table(name, () => name === 'stores' ? { data: store } : { data: null }),
  }),
}))

vi.mock('@/lib/google', () => ({
  listAllLocations: async () => googleLocations,
  svc: () => ({ from: name => table(name, t => t.ops.some(o => o[0] === 'upsert') ? { error: null } : { data: tokenRow }) }),
}))

const call = async () => {
  const { GET } = await import('../app/auth/callback/route.js')
  const res = await GET(new Request('https://app.test/auth/callback?code=abc'))
  return new URL(res.headers.get('location')).pathname
}

describe('Google sign-in also connects Google Business', () => {
  beforeEach(() => { writes.length = 0; tokenRow = null; googleLocations = [{ path: 'locations/1' }] })

  it('saves the token for an owner whose store is not connected yet', async () => {
    session = { provider_token: 'at', provider_refresh_token: 'rt' }
    store = { id: 's1', type: 'single' }
    expect(await call()).toBe('/select-business')
    expect(writes).toEqual([['google_oauth_tokens', expect.objectContaining({ store_id: 's1', refresh_token: 'rt' })]])
  })

  it('never replaces the token of a store that is already connected', async () => {
    session = { provider_token: 'at', provider_refresh_token: 'other-account' }
    store = { id: 's1', type: 'single' }
    tokenRow = { google_location_name: 'locations/1' }
    expect(await call()).toBe('/dashboard')
    expect(writes).toEqual([])
  })

  it('does not connect a login account that has no business', async () => {
    session = { provider_token: 'at', provider_refresh_token: 'rt' }
    store = { id: 's1', type: 'single' }
    googleLocations = []
    expect(await call()).toBe('/dashboard')
    expect(writes).toEqual([])
  })

  it('asks Google once more when it sent no refresh token', async () => {
    session = { provider_token: 'at', provider_refresh_token: null }
    store = { id: 's1', type: 'single' }
    expect(await call()).toBe('/api/google/auth')
  })

  it('keeps a new signup\'s token until the store exists', async () => {
    session = { provider_token: 'at', provider_refresh_token: 'rt' }
    store = null
    expect(await call()).toBe('/register')
    expect(writes).toEqual([['pending_google_tokens', expect.objectContaining({ user_id: 'u1', refresh_token: 'rt' })]])
  })
})
