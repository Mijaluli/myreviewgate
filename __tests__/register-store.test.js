import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fakeDb } from './fakeDb'

let db, user
vi.mock('next/headers', () => ({ cookies: () => ({}) }))
vi.mock('@/lib/email', () => ({ sendNewStoreAdminEmail: vi.fn() }))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => db }))
vi.mock('@supabase/auth-helpers-nextjs', () => ({
  createRouteHandlerClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }),
}))

const { POST } = await import('../app/api/register/store/route.js')
const register = async body => { const r = await POST({ json: async () => body }); return { status: r.status, body: await r.json() } }
const base = { name: 'קפה הרצל', slug: '', googleUrl: 'https://g.page/r/abc/review', locationPath: 'accounts/1/locations/9' }

beforeEach(() => {
  user = { id: 'u1', email: 'owner@example.com' }
  db = fakeDb({ pending_google_tokens: [{ user_id: 'u1', access_token: 'at', refresh_token: 'rt' }] })
})

describe('POST /api/register/store', () => {
  it('creates an approved store with the chosen Google business, reply style and branch count', async () => {
    const r = await register({ ...base, branchCount: 3, replyProfile: { tone: 'warm', signature: 'צוות הרצל', contact: 'WhatsApp: 050' } })
    expect(r.status).toBe(200)
    const [store] = db.tables.stores
    expect(store).toMatchObject({ user_id: 'u1', status: 'approved', type: 'chain', max_locations: 3,
      reply_profile: { tone: 'warm', signature: 'צוות הרצל', contact: 'WhatsApp: 050' } })
    expect(store.location_slug_prefix).toBe(store.slug)
    expect(db.tables.google_oauth_tokens[0]).toMatchObject({ store_id: store.id, refresh_token: 'rt', google_location_name: 'accounts/1/locations/9' })
    expect(db.tables.pending_google_tokens).toEqual([])
  })

  it('gives two Hebrew-named businesses different addresses', async () => {
    await register(base)
    user = { id: 'u2', email: 'b@example.com' }
    const r = await register(base)
    expect(r.status).toBe(200)
    const [a, b] = db.tables.stores.map(s => s.slug)
    expect(a).toMatch(/^biz-[0-9a-f]{6}$/)
    expect(b).not.toBe(a)
  })

  it('adds a tail when an English address is taken', async () => {
    db.tables.stores = [{ id: 'x', slug: 'cafe-herzl', user_id: 'other' }]
    await register({ ...base, name: 'Cafe Herzl', slug: 'cafe-herzl' })
    expect(db.tables.stores[1].slug).toMatch(/^cafe-herzl-[0-9a-f]{6}$/)
  })

  it('makes a one-branch signup a single store', async () => {
    await register({ ...base, branchCount: 1 })
    expect(db.tables.stores[0]).toMatchObject({ type: 'single', max_locations: 1 })
  })

  it('refuses without a signed-in user, a second store, or a bad Google location', async () => {
    user = null
    expect((await register(base)).status).toBe(401)
    user = { id: 'u1', email: 'o@e.com' }
    expect((await register({ ...base, locationPath: 'evil/path' })).status).toBe(400)
    await register(base)
    expect((await register(base)).status).toBe(409)
  })

  it('drops an unknown tone instead of storing it', async () => {
    await register({ ...base, replyProfile: { tone: '<script>', signature: 'x' } })
    expect(db.tables.stores[0].reply_profile.tone).toBeNull()
  })
})
