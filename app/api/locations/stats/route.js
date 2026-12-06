import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc } from '@/lib/google'
import { storeAccess } from '@/lib/access'

export const dynamic = 'force-dynamic'

// GET /api/locations/stats?since=<ISO date> → per-branch review stats for the store owner; no since = all time.
export async function GET(request) {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const access = await storeAccess(supabase, user.id)
  if (!access || access.locationId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const sinceParam = new URL(request.url).searchParams.get('since')
  const since = sinceParam ? new Date(sinceParam) : null
  if (since && isNaN(since)) return NextResponse.json({ error: 'bad since' }, { status: 400 })

  const { data, error } = await svc().rpc('branch_review_stats', {
    p_store_id: access.storeId, p_since: since?.toISOString() ?? null,
  })
  if (error) {
    console.error('branch stats failed', access.storeId, error)
    return NextResponse.json({ error: 'stats failed' }, { status: 500 })
  }
  return NextResponse.json({ stats: data ?? [] }, { headers: { 'Cache-Control': 'no-store' } })
}
