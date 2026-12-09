import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fakeDb } from './fakeDb'

let db, user, store
vi.mock('next/headers', () => ({ cookies: () => ({}) }))
vi.mock('@/lib/email', () => ({ sendBadGoogleReviewEmail: vi.fn() }))
vi.mock('@/lib/draft', () => ({ draftPendingReviews: vi.fn(), draftReply: vi.fn(async () => ({ draft: 'תודה!' })) }))
vi.mock('@/lib/google', async importOriginal => ({ ...(await importOriginal()), svc: () => db, putReply: vi.fn(async () => ({})) }))
vi.mock('@supabase/auth-helpers-nextjs', () => ({
  createRouteHandlerClient: () => ({
    auth: { getUser: async () => ({ data: { user } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: store }) }) }) }),
  }),
}))

const UUID = '11111111-1111-1111-1111-111111111111'
const req = (body, ip = '1.1.1.1') => ({ json: async () => body, headers: { get: h => (h === 'x-forwarded-for' ? ip : null) } })

beforeEach(() => {
  user = { id: 'owner' }
  store = { id: 'store-1', name: 'קפה', status: 'approved' }
  db = fakeDb({
    stores: [{ id: UUID.replace(/1/g, '2'), status: 'approved' }],
    locations: [{ id: UUID, store_id: 'store-9' }],
    google_reviews: [{ id: 'r1', store_id: 'store-1', location_id: null, google_location_name: 'accounts/1/locations/1', google_review_id: 'g1' }],
    google_oauth_tokens: [{ store_id: 'store-1' }],
  })
})

describe('/api/track', () => {
  const track = async (body, ip) => (await import('../app/api/track/route.js')).POST(req(body, ip))

  it('records a branch event under its parent store and the branch', async () => {
    expect((await track({ id: UUID, kind: 'location', event: 'click_google' })).status).toBe(200)
    expect(db.tables.analytics_events[0]).toMatchObject({ store_id: 'store-9', location_id: UUID, event_type: 'click_google' })
  })

  it('refuses unknown events and unknown stores', async () => {
    expect((await track({ id: UUID, kind: 'location', event: 'hack' })).status).toBe(400)
    expect((await track({ id: UUID.replace(/1/g, '3'), kind: 'store', event: 'view' })).status).toBe(404)
    expect(db.tables.analytics_events ?? []).toEqual([])
  })

  it('stops recording after 60 events a minute from one address', async () => {
    for (let i = 0; i < 70; i++) await track({ id: UUID, kind: 'location', event: 'view' }, '9.9.9.9')
    expect(db.tables.analytics_events.length).toBe(60)
  })
})

describe('paid actions need an approved store', () => {
  const draft = async () => (await import('../app/api/reviews/draft/route.js')).POST(req({ id: 'r1' }))
  const reply = async () => (await import('../app/api/google/reviews/[id]/reply/route.js')).POST(req({ reply: 'תודה' }), { params: { id: 'r1' } })

  it('lets an approved store draft and publish', async () => {
    expect((await draft()).status).toBe(200)
    expect((await reply()).status).toBe(200)
  })

  for (const status of ['pending', 'suspended', 'rejected']) {
    it(`blocks a ${status} store`, async () => {
      store = { ...store, status }
      expect((await draft()).status).toBe(403)
      expect((await reply()).status).toBe(403)
    })
  }
})

describe('cron', () => {
  it('refuses everyone when CRON_SECRET is not set', async () => {
    const old = process.env.CRON_SECRET
    delete process.env.CRON_SECRET
    const { GET } = await import('../app/api/cron/sync-google-reviews/route.js')
    const r = await GET({ headers: { get: () => 'Bearer undefined' } })
    expect(r.status).toBe(500)
    process.env.CRON_SECRET = old
  })
})

describe('allRows', () => {
  it('reads past the 1000-row limit', async () => {
    const { allRows } = await import('../lib/allRows.js')
    const big = fakeDb({ e: Array.from({ length: 2500 }, (_, i) => ({ id: i })) })
    expect((await allRows(() => big.from('e').select('*'))).length).toBe(2500)
  })
})
