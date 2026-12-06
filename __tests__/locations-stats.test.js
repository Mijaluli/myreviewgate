import { describe, it, expect, vi, beforeEach } from 'vitest'

const rpc = vi.fn()
const storeAccess = vi.fn()

vi.mock('next/headers', () => ({ cookies: () => ({}) }))
vi.mock('@supabase/auth-helpers-nextjs', () => ({
  createRouteHandlerClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) } }),
}))
vi.mock('@/lib/google', () => ({ svc: () => ({ rpc }) }))
vi.mock('@/lib/access', () => ({ storeAccess }))

const get = async (qs = '') => (await import('../app/api/locations/stats/route.js')).GET({ url: `http://x/api/locations/stats${qs}` })

describe('GET /api/locations/stats', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    rpc.mockResolvedValue({ data: [{ location_id: 'l1', review_count: 3 }], error: null })
  })

  it('keeps branch managers out of the chain-wide stats', async () => {
    storeAccess.mockResolvedValue({ storeId: 's1', locationId: 'l1' })
    expect((await get()).status).toBe(403)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('gives the owner every branch for the chosen period', async () => {
    storeAccess.mockResolvedValue({ storeId: 's1', locationId: null })
    const res = await get('?since=2026-11-01T00:00:00.000Z')
    expect(res.status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('branch_review_stats', { p_store_id: 's1', p_since: '2026-11-01T00:00:00.000Z' })
    expect((await res.json()).stats).toHaveLength(1)
  })
})
