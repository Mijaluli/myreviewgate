import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc, googleLocationPatch, patchLocation } from '@/lib/google'

export const dynamic = 'force-dynamic'

// POST /api/locations/[id]/google { hours?, specialHours?, phone?, website?, validateOnly? } — changes the branch on Google Business Profile.
export async function POST(request, { params }) {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: store } = await supabase.from('stores').select('id, status').eq('user_id', user.id).single()
  if (!store) return NextResponse.json({ error: 'Store not found' }, { status: 404 })
  if (store.status !== 'approved') return NextResponse.json({ error: 'החשבון אינו פעיל' }, { status: 403 })

  const db = svc()
  const { data: loc } = await db.from('locations').select('store_id, google_location_name').eq('id', params.id).single()
  if (!loc || loc.store_id !== store.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (!loc.google_location_name) return NextResponse.json({ error: 'הסניף לא מקושר למיקום ב-Google' }, { status: 400 })

  const input = await request.json()
  let patch
  try { patch = googleLocationPatch(input) }
  catch (e) { return NextResponse.json({ error: e.message }, { status: 400 }) }

  const { data: tokenRow } = await db.from('google_oauth_tokens').select('*').eq('store_id', store.id).single()
  if (!tokenRow) return NextResponse.json({ error: 'חשבון Google לא מחובר' }, { status: 400 })

  try {
    await patchLocation(tokenRow, loc.google_location_name, patch, input.validateOnly === true)
  } catch (e) {
    console.error('google location update failed', params.id, e)
    return NextResponse.json({ error: e.reconnect ? 'צריך לחבר את Google מחדש' : e.message }, { status: 502 })
  }
  if (input.validateOnly === true) return NextResponse.json({ ok: true, validateOnly: true })
  // The AI signs replies with the branch phone; keep it the same as Google's.
  if (input.phone !== undefined) {
    const { error } = await db.from('locations').update({ phone: input.phone }).eq('id', params.id)
    if (error) {
      console.error('branch phone save failed after Google update', params.id, error)
      return NextResponse.json({ ok: true, warning: 'עודכן ב-Google, אבל הטלפון לא נשמר אצלנו' })
    }
  }
  return NextResponse.json({ ok: true })
}
