import { describe, it, expect, vi, beforeEach } from 'vitest'
import crypto from 'crypto'

const putReply = vi.fn()
const sendText = vi.fn()
let review, people, calls

// A query builder that records the calls made on it and answers by table.
const fakeDb = () => ({
  from: table => {
    const q = { table, ops: [] }
    calls.push(q)
    const chain = new Proxy(q, {
      get: (t, k) => k === 'then'
        ? res => res(answer(t))
        : (...args) => { t.ops.push([k, ...args]); return chain },
    })
    return chain
  },
})
function answer({ table, ops }) {
  if (table === 'google_reviews') return ops.some(o => o[0] === 'update') ? { error: null } : { data: review }
  if (table === 'stores') return { data: { user_id: 'owner', status: 'approved' } }
  if (table === 'profiles') return { data: people }
  if (table === 'google_oauth_tokens') return { data: { access_token: 't' } }
}

vi.mock('@/lib/google', () => ({ svc: () => fakeDb(), putReply: (...a) => putReply(...a) }))
vi.mock('@/lib/whatsapp', async importOriginal => ({ ...(await importOriginal()), sendText: (...a) => sendText(...a) }))

const { toWhatsAppNumber, alertPeople } = await import('../lib/whatsapp.js')
const { POST } = await import('../app/api/whatsapp/webhook/route.js')

const SECRET = 'test-secret'
const ID = '11111111-2222-3333-4444-555555555555'
const tap = (from, payload, sign = true) => {
  const raw = JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ from, type: 'button', button: { payload } }] } }] }] })
  const sig = sign ? `sha256=${crypto.createHmac('sha256', SECRET).update(raw).digest('hex')}` : 'sha256=bad'
  return POST({ text: async () => raw, headers: { get: () => sig } })
}

beforeEach(() => {
  vi.clearAllMocks()
  process.env.WHATSAPP_APP_SECRET = SECRET
  calls = []
  people = [{ id: 'owner', phone: '050-1234567' }]
  review = { id: ID, store_id: 's1', location_id: 'b1', google_review_id: 'g1', google_location_name: 'accounts/1/locations/9', ai_draft: 'תודה, נשמח לתקן', owner_reply: null }
  putReply.mockResolvedValue({ updateTime: '2026-12-06T10:00:00Z' })
})

describe('toWhatsAppNumber', () => {
  it('turns a local Israeli number into an international one and rejects junk', () => {
    expect(toWhatsAppNumber('050-1234567')).toBe('972501234567')
    expect(toWhatsAppNumber('+972 50 123 4567')).toBe('972501234567')
    expect(toWhatsAppNumber('00972501234567')).toBe('972501234567')
    expect(toWhatsAppNumber('12345')).toBeNull()
  })
})

describe('alertPeople', () => {
  it('asks for the owner and that branch’s managers, opted in, and drops unusable numbers', async () => {
    people = [{ id: 'owner', phone: '050-1234567' }, { id: 'm1', phone: 'none' }]
    expect(await alertPeople(fakeDb(), 'owner', 'b1')).toEqual([{ id: 'owner', number: '972501234567' }])
    expect(calls[0].ops).toContainEqual(['eq', 'whatsapp_alerts', true])
    expect(calls[0].ops).toContainEqual(['or', 'id.eq.owner,and(role.eq.branch_manager,location_id.eq.b1)'])
  })
})

describe('POST /api/whatsapp/webhook', () => {
  it('rejects a call not signed with the app secret, or any call when no secret is set', async () => {
    expect((await tap('972501234567', `publish:${ID}`, false)).status).toBe(401)
    delete process.env.WHATSAPP_APP_SECRET
    expect((await tap('972501234567', `publish:${ID}`)).status).toBe(401)
    expect(putReply).not.toHaveBeenCalled()
  })

  it('ignores a tap from a number that is not an opted-in owner or manager', async () => {
    await tap('972509999999', `publish:${ID}`)
    expect(putReply).not.toHaveBeenCalled()
    expect(sendText).not.toHaveBeenCalled()
  })

  it('publishes the AI draft on Google and records who published it', async () => {
    await tap('972501234567', `publish:${ID}`)
    expect(putReply).toHaveBeenCalledWith({ access_token: 't' }, 'accounts/1/locations/9', 'g1', 'תודה, נשמח לתקן')
    const update = calls.find(c => c.table === 'google_reviews' && c.ops.some(o => o[0] === 'update'))
    expect(update.ops[0][1]).toEqual({ owner_reply: 'תודה, נשמח לתקן', owner_reply_at: '2026-12-06T10:00:00Z', owner_reply_by: 'owner' })
    expect(sendText).toHaveBeenCalledWith('972501234567', 'התגובה פורסמה ב-Google ✓')
  })

  it('does not overwrite a reply that is already there', async () => {
    review.owner_reply = 'כבר ענינו'
    await tap('972501234567', `publish:${ID}`)
    expect(putReply).not.toHaveBeenCalled()
    expect(sendText).toHaveBeenCalledWith('972501234567', 'כבר יש תגובה לביקורת הזו')
  })

  it('publishes nothing when there is no draft', async () => {
    review.ai_draft = null
    await tap('972501234567', `publish:${ID}`)
    expect(putReply).not.toHaveBeenCalled()
    expect(sendText).toHaveBeenCalledWith('972501234567', expect.stringContaining('אין תגובה מוכנה'))
  })
})
