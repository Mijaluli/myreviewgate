import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { storeAccess } from '@/lib/access'
import { allRows } from '@/lib/allRows'

export const dynamic = 'force-dynamic'

const svc = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function GET() {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const access = await storeAccess(supabase, user.id)
  if (!access) return NextResponse.json({ reviews: [], connected: false })

  const [{ data: store }, { data: tokenRow }] = await Promise.all([
    svc().from('stores').select('google_rating, google_review_count').eq('id', access.storeId).single(),
    svc().from('google_oauth_tokens').select('store_id').eq('store_id', access.storeId).maybeSingle(),
  ])

  const reviews = await allRows(() => {
    let q = svc().from('google_reviews').select('*').eq('store_id', access.storeId)
      .order('published_at', { ascending: false }).order('id')
    return access.locationId ? q.eq('location_id', access.locationId) : q
  }).catch(e => { console.error('reviews load failed', access.storeId, e); return [] })

  const connected = !!tokenRow

  return NextResponse.json({
    connected,
    google_rating: store?.google_rating ?? null,
    google_review_count: store?.google_review_count ?? null,
    reviews: reviews ?? [],
  }, { headers: { 'Cache-Control': 'no-store' } })
}
