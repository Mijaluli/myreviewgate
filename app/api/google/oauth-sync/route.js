import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc, syncStoreReviews } from '@/lib/google'

export const dynamic = 'force-dynamic'

export async function POST() {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).single()
  if (!store) return NextResponse.json({ error: 'Store not found' }, { status: 404 })

  const { data: tokenRow } = await svc().from('google_oauth_tokens').select('*').eq('store_id', store.id).single()
  if (!tokenRow) return NextResponse.json({ error: 'Not connected to Google' }, { status: 400 })

  try {
    const result = await syncStoreReviews(store.id, tokenRow)
    if (result.failed.length) console.error('google sync: some locations failed', store.id, result.failed)
    return NextResponse.json(result)
  } catch (err) {
    console.error('google sync failed', store.id, err)
    if (err.reconnect) return NextResponse.json({ error: 'החיבור ל-Google פג. התחברו מחדש', reconnect: true }, { status: 401 })
    return NextResponse.json({ error: 'הסנכרון עם Google נכשל' }, { status: 502 })
  }
}
