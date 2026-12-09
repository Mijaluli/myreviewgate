import { describe, it, expect, vi } from 'vitest'

const noRow = { from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: null }) }) }) }) }
const createClient = vi.fn(() => noRow)
vi.mock('@supabase/supabase-js', () => ({ createClient }))

describe('/<slug> review page', () => {
  // A cached read froze the scan counter and hid later changes to the store.
  it('reads the database without the Next.js cache', async () => {
    const { generateMetadata } = await import('../app/[slug]/page.js')
    await generateMetadata({ params: { slug: 'cafe' } })
    const dbFetch = createClient.mock.calls[0][2]?.global?.fetch
    expect(dbFetch).toBeTypeOf('function')

    const realFetch = vi.fn()
    vi.stubGlobal('fetch', realFetch)
    dbFetch('http://db/rest', { method: 'GET' })
    expect(realFetch).toHaveBeenCalledWith('http://db/rest', { method: 'GET', cache: 'no-store' })
    vi.unstubAllGlobals()
  })
})
