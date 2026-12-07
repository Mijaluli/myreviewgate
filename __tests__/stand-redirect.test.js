import { describe, it, expect, vi } from 'vitest'

const maybeSingle = vi.fn()
const redirect = vi.fn()
const eq = vi.fn(() => ({ maybeSingle }))

vi.mock('@/lib/google', () => ({
  svc: () => ({ from: () => ({ select: () => ({ eq }) }) }),
}))
vi.mock('next/navigation', () => ({ redirect, notFound: vi.fn() }))

describe('/s/<code>', () => {
  it('sends a stand to the current page of its branch or business, and nowhere when unassigned', async () => {
    const { default: StandPage, fetchCache } = await import('../app/s/[code]/page.js')
    // force-dynamic alone let Next cache the lookup, pinning a stand to its old answer.
    expect(fetchCache).toBe('force-no-store')
    const visit = async (stand) => {
      redirect.mockClear()
      maybeSingle.mockResolvedValue({ data: stand, error: null })
      await StandPage({ params: { code: '007' } })
    }

    await visit({ stores: null, locations: { slug: 'ampm-tlv' } })
    expect(eq).toHaveBeenCalledWith('code', '007')
    expect(redirect).toHaveBeenCalledWith('/ampm-tlv')

    await visit({ stores: { slug: 'sanuk' }, locations: null })
    expect(redirect).toHaveBeenCalledWith('/sanuk')

    await visit(null)
    expect(redirect).not.toHaveBeenCalled()
  })
})
