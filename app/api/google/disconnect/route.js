import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const svc = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST() {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).single()
  if (!store) return NextResponse.json({ error: 'Store not found' }, { status: 404 })

  // Revoke at Google too, so disconnecting really ends our access (Google API policy).
  const { data: tokenRow } = await svc().from('google_oauth_tokens').select('refresh_token, access_token').eq('store_id', store.id).single()
  const token = tokenRow?.refresh_token || tokenRow?.access_token
  if (token) {
    const r = await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: 'POST' }).catch(() => null)
    if (!r?.ok) console.error('google revoke failed', store.id, r?.status)
  }

  // Clear both connection methods — a store only ever uses one, but
  // disconnect should work regardless of which one they used.
  await Promise.all([
    svc().from('google_oauth_tokens').delete().eq('store_id', store.id),
    svc().from('google_reviews').delete().eq('store_id', store.id),
    svc().from('stores').update({ google_place_id: null }).eq('id', store.id),
  ])

  return NextResponse.json({ ok: true })
}
