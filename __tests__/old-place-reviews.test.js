import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fakeDb } from './fakeDb'

let db, googleFails
vi.mock('@/lib/email', () => ({ sendBadGoogleReviewEmail: vi.fn() }))
vi.mock('@/lib/draft', () => ({ draftPendingReviews: vi.fn(async () => ({})) }))
vi.mock('@/lib/whatsapp', () => ({ whatsappReady: () => false, alertPeople: vi.fn(async () => []), sendReviewAlert: vi.fn() }))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => db }))

const LOC = 'accounts/1/locations/7'
const json = d => ({ ok: true, json: async () => d })
globalThis.fetch = vi.fn(async url => {
  if (url.includes('/accounts?') || url.endsWith('/accounts')) return json({ accounts: [{ name: 'accounts/1' }] })
  if (url.includes('/locations?')) return json({ locations: [{ name: LOC, title: 'Sanuk' }] })
  if (url.includes('/reviews')) return googleFails ? json({ error: { message: 'down' } })
    : json({ reviews: [{ reviewId: 'gbp-1', starRating: 'FIVE', comment: 'מעולה', createTime: '2026-10-12T16:58:07Z',
        reviewer: { displayName: 'Miri Bar' }, reviewReply: { comment: 'תודה רבה', updateTime: '2026-10-13T00:00:00Z' } }] })
  return json({})
})

const { syncStoreReviews } = await import('../lib/google.js')
const token = { store_id: 's1', access_token: 'at', expires_at: '2099-01-01T00:00:00Z' }

beforeEach(() => {
  googleFails = false
  db = fakeDb({
    stores: [{ id: 's1', type: 'single', name: 'Sanuk', status: 'approved' }],
    google_reviews: [{ id: 'old', store_id: 's1', google_review_id: 'places/x/reviews/abc', google_location_name: null,
      author_name: 'Miri Bar', owner_reply: null, synced_at: new Date().toISOString() }],
  })
})

describe('reviews saved before connecting Google Business', () => {
  it('are replaced by the Google Business copy, so a review is never both answered and waiting', async () => {
    await syncStoreReviews('s1', token)
    expect(db.tables.google_reviews.map(r => [r.google_review_id, !!r.owner_reply])).toEqual([['gbp-1', true]])
  })

  it('stay when Google Business could not be read, so nothing disappears on an outage', async () => {
    googleFails = true
    await syncStoreReviews('s1', token)
    expect(db.tables.google_reviews.map(r => r.id)).toEqual(['old'])
  })
})
