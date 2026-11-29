import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc, putReply } from '@/lib/google'

export const dynamic = 'force-dynamic'

// POST /api/google/reviews/[id]/reply — publish the owner's approved reply on Google
export async function POST(request, { params }) {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { reply } = await request.json()
  const comment = reply?.trim()
  if (!comment) return NextResponse.json({ error: 'חסרה תגובה' }, { status: 400 })
  if (comment.length > 4000) return NextResponse.json({ error: 'התגובה ארוכה מדי' }, { status: 400 })

  const { data: store } = await supabase.from('stores').select('id').eq('user_id', user.id).single()
  if (!store) return NextResponse.json({ error: 'Store not found' }, { status: 404 })

  const db = svc()
  const { data: review } = await db.from('google_reviews')
    .select('id, store_id, google_review_id, google_location_name').eq('id', params.id).single()
  if (!review || review.store_id !== store.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (!review.google_location_name) {
    return NextResponse.json({ error: 'כדי לענות מכאן, חברו את חשבון Google Business בהגדרות' }, { status: 400 })
  }

  const { data: tokenRow } = await db.from('google_oauth_tokens').select('*').eq('store_id', store.id).single()
  if (!tokenRow) return NextResponse.json({ error: 'חשבון Google לא מחובר' }, { status: 400 })

  try {
    const res = await putReply(tokenRow, review.google_location_name, review.google_review_id, comment)
    const at = res.updateTime ?? new Date().toISOString()
    await db.from('google_reviews').update({ owner_reply: comment, owner_reply_at: at, owner_reply_by: user.id }).eq('id', review.id)
    return NextResponse.json({ ok: true, owner_reply_at: at })
  } catch (err) {
    console.error('google reply failed', review.id, err)
    return NextResponse.json({ error: 'הפרסום ב-Google נכשל, נסו שוב' }, { status: 502 })
  }
}
