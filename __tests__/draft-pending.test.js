import { describe, it, expect, vi, beforeEach } from 'vitest'

const create = vi.fn()
const updates = []
let pending = []

vi.mock('@anthropic-ai/sdk', () => {
  class RateLimitError extends Error {}
  class Anthropic { constructor() { this.beta = { messages: { create } } } }
  Anthropic.RateLimitError = RateLimitError
  return { default: Anthropic }
})

// A query builder that answers by table and by the calls made on it.
vi.mock('@/lib/google', () => ({
  svc: () => ({
    from: table => {
      const q = { table, ops: [] }
      const chain = new Proxy(q, {
        get: (t, k) => k === 'then'
          ? (res) => res(answer(t))
          : (...args) => { t.ops.push([k, ...args]); return chain },
      })
      return chain
    },
  }),
}))

function answer({ table, ops }) {
  const has = k => ops.some(o => o[0] === k)
  if (table === 'ai_drafts') return has('insert') ? { error: null } : { count: 0, error: null }
  if (table === 'stores') return { data: { reply_profile: null } }
  if (table === 'google_reviews' && has('update')) { updates.push(ops); return { error: null } }
  if (table === 'google_reviews' && ops.some(o => o[0] === 'is' && o[1] === 'ai_draft_at')) return { data: pending, error: null }
  return { data: [] }
}

const reply = text => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }] })

describe('draftPendingReviews', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updates.length = 0
    process.env.ANTHROPIC_API_KEY = 'test'
  })

  it('counts a failed draft and still drafts the rest', async () => {
    pending = [{ id: 'a', rating: 5 }, { id: 'b', rating: 2 }, { id: 'c', rating: 4 }]
    create.mockImplementation(async ({ messages }) => {
      if (messages[0].content.includes('Rating: 2')) throw new Error('boom')
      return reply('תודה רבה!')
    })
    const { draftPendingReviews } = await import('../lib/draft.js')
    const r = await draftPendingReviews('store-1', 'קפה')
    expect(r).toEqual({ drafted: 2, failed: 1, notTried: 0 })
    expect(updates).toHaveLength(2)
  })

  it('stops after the AI rate limit instead of failing every review', async () => {
    pending = Array.from({ length: 20 }, (_, i) => ({ id: `r${i}`, rating: 5 }))
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    create.mockRejectedValue(new Anthropic.RateLimitError('429'))
    const { draftPendingReviews } = await import('../lib/draft.js')
    const r = await draftPendingReviews('store-1', 'קפה')
    expect(r.drafted).toBe(0)
    expect(r.failed).toBeLessThanOrEqual(8)
    expect(r.notTried).toBe(20 - r.failed)
  })
})
