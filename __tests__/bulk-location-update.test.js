import { describe, it, expect, vi, beforeEach } from 'vitest'

const patchLocation = vi.fn()
const updates = []
let loc

vi.mock('next/headers', () => ({ cookies: () => ({}) }))
vi.mock('@/lib/email', () => ({ sendBadGoogleReviewEmail: vi.fn() }))
vi.mock('@/lib/draft', () => ({ draftPendingReviews: vi.fn() }))
vi.mock('@supabase/auth-helpers-nextjs', () => ({
  createRouteHandlerClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'owner' } } }) },
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { id: 'store-1', status: 'approved' } }) }) }) }),
  }),
}))
vi.mock('@/lib/google', async importOriginal => ({
  ...(await importOriginal()),
  patchLocation: (...a) => patchLocation(...a),
  svc: () => ({
    from: table => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: table === 'locations' ? loc : { store_id: 'store-1' } }) }) }),
      update: row => ({ eq: async (_, id) => { updates.push([table, id, row]); return { error: null } } }),
    }),
  }),
}))

const { googleLocationPatch } = await import('../lib/google.js')
const post = async body => (await import('../app/api/locations/[id]/google/route.js'))
  .POST({ json: async () => body }, { params: { id: 'b1' } })

describe('googleLocationPatch', () => {
  it('turns the week into Google periods; a close at or before the open runs into the next day', () => {
    const { body, mask } = googleLocationPatch({ hours: [
      { day: 'SUNDAY', open: '09:00', close: '18:00' },
      { day: 'SATURDAY', open: '20:00', close: '02:00' },
    ] })
    expect(mask).toBe('regularHours')
    expect(body.regularHours.periods).toEqual([
      { openDay: 'SUNDAY', openTime: { hours: 9, minutes: 0 }, closeDay: 'SUNDAY', closeTime: { hours: 18, minutes: 0 } },
      { openDay: 'SATURDAY', openTime: { hours: 20, minutes: 0 }, closeDay: 'SUNDAY', closeTime: { hours: 2, minutes: 0 } },
    ])
  })

  it('sends holiday hours, phone and website with their masks', () => {
    const { body, mask } = googleLocationPatch({
      specialHours: [{ date: '2026-12-25', closed: true }, { date: '2026-12-31', open: '08:00', close: '13:30' }],
      phone: '03-1234567', website: 'https://cafe.example',
    })
    expect(mask).toBe('specialHours,phoneNumbers,websiteUri')
    expect(body.specialHours.specialHourPeriods[1]).toEqual({
      startDate: { year: 2026, month: 12, day: 31 }, openTime: { hours: 8, minutes: 0 }, closeTime: { hours: 13, minutes: 30 },
    })
  })

  it('refuses an empty week or holiday list, which would wipe Google’s hours', () => {
    expect(() => googleLocationPatch({ hours: [] })).toThrow('יום פתוח')
    expect(() => googleLocationPatch({ specialHours: [] })).toThrow('חסר תאריך')
  })

  it('rejects a bad time instead of sending it to Google', () => {
    expect(() => googleLocationPatch({ hours: [{ day: 'MONDAY', open: '25:00', close: '18:00' }] })).toThrow('שעה לא תקינה')
  })
})

describe('POST /api/locations/[id]/google', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updates.length = 0
    loc = { store_id: 'store-1', google_location_name: 'accounts/1/locations/9' }
  })

  it('refuses a branch that is not linked to Google, without calling Google', async () => {
    loc.google_location_name = null
    expect((await post({ phone: '03-1234567' })).status).toBe(400)
    expect(patchLocation).not.toHaveBeenCalled()
  })

  it('refuses another store’s branch', async () => {
    loc.store_id = 'store-2'
    expect((await post({ phone: '03-1234567' })).status).toBe(404)
    expect(patchLocation).not.toHaveBeenCalled()
  })

  it('reports a Google failure and keeps our phone unchanged', async () => {
    patchLocation.mockRejectedValue(new Error('Google: PERMISSION_DENIED'))
    const res = await post({ phone: '03-1234567' })
    expect(res.status).toBe(502)
    expect((await res.json()).error).toBe('Google: PERMISSION_DENIED')
    expect(updates).toEqual([])
  })

  it('saves the new phone here too after Google accepts it', async () => {
    patchLocation.mockResolvedValue({})
    expect((await post({ phone: '03-1234567' })).status).toBe(200)
    expect(patchLocation).toHaveBeenCalledWith(expect.anything(), 'accounts/1/locations/9',
      { body: { phoneNumbers: { primaryPhone: '03-1234567' } }, mask: 'phoneNumbers' }, false)
    expect(updates).toEqual([['locations', 'b1', { phone: '03-1234567' }]])
  })

  it('check-only asks Google to validate and saves nothing here', async () => {
    patchLocation.mockResolvedValue({})
    const res = await post({ phone: '03-1234567', validateOnly: true })
    expect(await res.json()).toEqual({ ok: true, validateOnly: true })
    expect(patchLocation.mock.lastCall[3]).toBe(true)
    expect(updates).toEqual([])
  })
})

describe('patchLocation', () => {
  it('keeps the branch’s other phone numbers; check-only adds validateOnly to the PATCH', async () => {
    const { patchLocation: real } = await vi.importActual('../lib/google.js')
    const calls = []
    vi.stubGlobal('fetch', async (url, init) => {
      calls.push([url, init?.method ?? 'GET', init?.body && JSON.parse(init.body)])
      return { json: async () => (init?.method ? {} : { phoneNumbers: { primaryPhone: 'old', additionalPhones: ['02-5550000'] } }) }
    })
    await real({ access_token: 't', expires_at: new Date(Date.now() + 3600_000).toISOString() },
      'accounts/1/locations/9', { body: { phoneNumbers: { primaryPhone: '03-1234567' } }, mask: 'phoneNumbers' })
    await real({ access_token: 't', expires_at: new Date(Date.now() + 3600_000).toISOString() },
      'accounts/1/locations/9', { body: { websiteUri: 'https://cafe.example' }, mask: 'websiteUri' }, true)
    vi.unstubAllGlobals()
    expect(calls[0][0]).toContain('/v1/locations/9?readMask=phoneNumbers')
    expect(calls[1]).toEqual([
      'https://mybusinessbusinessinformation.googleapis.com/v1/locations/9?updateMask=phoneNumbers', 'PATCH',
      { phoneNumbers: { primaryPhone: '03-1234567', additionalPhones: ['02-5550000'] } },
    ])
    expect(calls[2][0]).toBe('https://mybusinessbusinessinformation.googleapis.com/v1/locations/9?updateMask=websiteUri&validateOnly=true')
  })
})
