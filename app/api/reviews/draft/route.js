import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc } from '@/lib/google'
import { storeAccess, canAct, isActive } from '@/lib/access'
import { draftReply } from '@/lib/draft'

export const dynamic = 'force-dynamic'

// POST /api/reviews/draft { id } → { draft }
export async function POST(request) {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await request.json()
  if (!id) return NextResponse.json({ error: 'bad request' }, { status: 400 })

  const access = await storeAccess(supabase, user.id)
  if (!access) return NextResponse.json({ error: 'Store not found' }, { status: 404 })
  if (!isActive(access)) return NextResponse.json({ error: 'החשבון אינו פעיל' }, { status: 403 })

  const { data: review } = await svc().from('google_reviews').select('*').eq('id', id).single()
  if (!canAct(access, review)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const r = await draftReply(review, access.storeId, access.storeName)
  return r.draft !== undefined
    ? NextResponse.json({ draft: r.draft })
    : NextResponse.json({ error: r.error }, { status: r.status })
}
