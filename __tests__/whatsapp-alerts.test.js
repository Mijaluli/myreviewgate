import { describe, it, expect, vi, beforeEach } from 'vitest'

const sendReviewAlert = vi.fn()
let ready, people, rows

vi.mock('@/lib/email', () => ({ sendBadGoogleReviewEmail: vi.fn() }))
vi.mock('@/lib/draft', () => ({ draftPendingReviews: vi.fn() }))
vi.mock('@/lib/whatsapp', () => ({
  whatsappReady: () => ready,
  alertPeople: async () => people,
  sendReviewAlert: (...a) => sendReviewAlert(...a),
}))

const { whatsappBadReviews } = await import('../lib/google.js')
const db = { from: () => ({ select: () => ({ eq: () => ({ in: async () => ({ data: rows }) }) }) }) }
const store = { user_id: 'owner' }
const due = [{ branchId: 'b1', title: 'דיזנגוף', reviews: [
  { google_review_id: 'g1', rating: 2, author_name: 'דנה', comment: 'איטי' },
  { google_review_id: 'g2', rating: 1, author_name: 'רון', comment: 'קר' },
] }]

beforeEach(() => {
  vi.clearAllMocks()
  ready = true
  people = [{ id: 'owner', number: '972501234567' }]
  rows = [{ id: 'r1', google_review_id: 'g1', ai_draft: 'מצטערים' }]
  sendReviewAlert.mockResolvedValue({})
})

describe('whatsappBadReviews', () => {
  it('sends nothing and reports how many waited when WhatsApp is not set up', async () => {
    ready = false
    expect(await whatsappBadReviews(db, 's1', store, due)).toEqual({ skipped: 'WhatsApp not configured', due: 2 })
    expect(sendReviewAlert).not.toHaveBeenCalled()
  })

  it('sends each review with its draft and counts a review it could not find as failed', async () => {
    expect(await whatsappBadReviews(db, 's1', store, due)).toEqual({ sent: 1, failed: 1 })
    expect(sendReviewAlert).toHaveBeenCalledWith('972501234567',
      { branch: 'דיזנגוף', rating: 2, author: 'דנה', comment: 'איטי', draft: 'מצטערים', reviewId: 'r1' })
  })
})
