import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc, getValidToken, listAllLocations } from '@/lib/google'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).single()
  if (!store) return NextResponse.json({ error: 'Store not found' }, { status: 404 })

  const { data: tokenRow } = await svc().from('google_oauth_tokens').select('*').eq('store_id', store.id).single()
  if (!tokenRow) return NextResponse.json({ error: 'Not connected' }, { status: 400 })

  try {
    const token = await getValidToken(tokenRow)
    const locations = await listAllLocations(token)
    return NextResponse.json({ locations })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}

export async function POST(request) {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { location_path } = await request.json()
  if (!/^accounts\/[^/]+\/locations\/[^/]+$/.test(location_path ?? '')) return NextResponse.json({ error: 'location_path required' }, { status: 400 })

  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).single()
  if (!store) return NextResponse.json({ error: 'Store not found' }, { status: 404 })

  await svc().from('google_oauth_tokens').update({
    google_location_name: location_path,
    updated_at: new Date().toISOString(),
  }).eq('store_id', store.id)

  return NextResponse.json({ ok: true })
}
