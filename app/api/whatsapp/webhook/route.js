import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { svc, putReply } from '@/lib/google'
import { sendText, alertPeople } from '@/lib/whatsapp'

export const dynamic = 'force-dynamic'

// Meta checks the webhook once with the verify token we gave it.
export async function GET(request) {
  const p = new URL(request.url).searchParams
  if (p.get('hub.mode') === 'subscribe' && process.env.WHATSAPP_VERIFY_TOKEN && p.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(p.get('hub.challenge') ?? '', { status: 200 })
  }
  return new Response('Forbidden', { status: 403 })
}

// Button taps on the review alert. Always 200 after the signature check, or Meta keeps resending.
export async function POST(request) {
  const raw = await request.text()
  if (!validSignature(raw, request.headers.get('x-hub-signature-256'))) return new Response('Bad signature', { status: 401 })

  const taps = (JSON.parse(raw).entry ?? []).flatMap(e => e.changes ?? [])
    .flatMap(c => c.value?.messages ?? []).filter(m => m.type === 'button')
  for (const m of taps) {
    try {
      const answer = await publishFromButton(m.from, m.button?.payload)
      if (answer) await sendText(m.from, answer)
    } catch (e) {
      console.error('whatsapp button failed', m.from, m.button?.payload, e)
    }
  }
  return NextResponse.json({ ok: true })
}

// "publish:<review id>" → the AI draft goes to Google, if the tapper is the owner or that branch's manager.
async function publishFromButton(from, payload) {
  const id = /^publish:([0-9a-f-]{36})$/.exec(payload ?? '')?.[1]
  if (!id) return null
  const db = svc()
  const { data: review } = await db.from('google_reviews')
    .select('id, store_id, location_id, google_review_id, google_location_name, ai_draft, owner_reply').eq('id', id).maybeSingle()
  if (!review) return 'הביקורת לא נמצאה, אפשר לענות מהדשבורד'

  const { data: store } = await db.from('stores').select('user_id, status').eq('id', review.store_id).single()
  if (store?.status !== 'approved') return 'החשבון אינו פעיל'
  const person = (await alertPeople(db, store.user_id, review.location_id)).find(p => p.number === from)
  if (!person) {
    console.error('whatsapp publish from an unknown number', from, id)
    return null
  }

  if (review.owner_reply) return 'כבר יש תגובה לביקורת הזו'
  if (!review.ai_draft) return 'אין תגובה מוכנה לביקורת הזו, אפשר לכתוב אחת בדשבורד'
  const { data: tokenRow } = await db.from('google_oauth_tokens').select('*').eq('store_id', review.store_id).single()
  if (!tokenRow) return 'חשבון Google לא מחובר, אפשר לחבר מהדשבורד'

  try {
    const res = await putReply(tokenRow, review.google_location_name, review.google_review_id, review.ai_draft)
    const { error } = await db.from('google_reviews').update({
      owner_reply: review.ai_draft, owner_reply_at: res.updateTime ?? new Date().toISOString(), owner_reply_by: person.id,
    }).eq('id', review.id)
    // Google has it; the next sync brings the reply here anyway.
    if (error) console.error('whatsapp publish saved on Google but not here', review.id, error)
    return 'התגובה פורסמה ב-Google ✓'
  } catch (e) {
    console.error('whatsapp publish failed', review.id, e)
    return 'הפרסום ב-Google נכשל, נסו מהדשבורד'
  }
}

// Meta signs each webhook call with the app secret.
function validSignature(rawBody, header) {
  if (!process.env.WHATSAPP_APP_SECRET || !header?.startsWith('sha256=')) return false
  const want = Buffer.from(crypto.createHmac('sha256', process.env.WHATSAPP_APP_SECRET).update(rawBody).digest('hex'))
  const got = Buffer.from(header.slice(7))
  return got.length === want.length && crypto.timingSafeEqual(got, want)
}
