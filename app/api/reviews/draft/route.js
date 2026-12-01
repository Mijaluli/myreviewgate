import Anthropic from '@anthropic-ai/sdk'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc } from '@/lib/google'
import { storeAccess, canAct } from '@/lib/access'

export const dynamic = 'force-dynamic'

// Far above a real chain's day; stops a stuck script or abuse from running up the AI bill.
const DAILY_DRAFTS_PER_STORE = 500

const SYSTEM = `You write a short public reply from a business to a customer review. The business owner will read, edit and approve it before it is posted.
Rules:
- Reply in the same language the review is written in (Hebrew, Arabic, Russian, English...). If the review has no text, reply in Hebrew.
- 2 to 4 sentences, warm and professional, no emojis, no hashtags.
- Thank the customer. For a complaint: apologise once, address the specific issue, and invite them to contact the branch. Never admit legal fault, promise compensation, or invent facts, policies or names.
- Don't repeat the customer's full name; a first name is fine.
- Output only the reply text.`

// POST /api/reviews/draft { source: 'google' | 'private', id } → { draft }
export async function POST(request) {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { source, id } = await request.json()
  const table = source === 'google' ? 'google_reviews' : source === 'private' ? 'feedback' : null
  if (!table || !id) return NextResponse.json({ error: 'bad request' }, { status: 400 })

  const access = await storeAccess(supabase, user.id)
  if (!access) return NextResponse.json({ error: 'Store not found' }, { status: 404 })

  const { data: review } = await svc().from(table).select('*').eq('id', id).single()
  if (!canAct(access, review)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const since = new Date(Date.now() - 86_400_000).toISOString()
  const { count: used } = await svc().from('ai_drafts').select('*', { count: 'exact', head: true })
    .eq('store_id', access.storeId).gte('created_at', since)
  if ((used ?? 0) >= DAILY_DRAFTS_PER_STORE) {
    return NextResponse.json({ error: 'הגעתם למכסת הניסוחים היומית, נסו שוב מחר' }, { status: 429 })
  }
  await svc().from('ai_drafts').insert({ store_id: access.storeId })

  const text = (review.comment ?? '').slice(0, 4000)
  const name = (review.author_name ?? '').split(' ')[0]

  try {
    const client = new Anthropic()
    const msg = await client.beta.messages.create({
      model: 'claude-sonnet-5-5',
      max_tokens: 1024,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: `Business: ${access.storeName}\n${review.location_title ? `Branch: ${review.location_title}\n` : ''}Reviewer first name: ${name || 'unknown'}\nRating: ${review.rating ?? 'none'} of 5\nReview:\n${text || '(no text)'}`,
      }],
    })
    if (msg.stop_reason === 'refusal') return NextResponse.json({ error: 'לא ניתן לנסח תגובה לביקורת הזו' }, { status: 422 })
    const draft = msg.content.filter(b => b.type === 'text').map(b => b.text).join('').trim()
    return NextResponse.json({ draft })
  } catch (err) {
    console.error('ai draft failed', id, err)
    const status = err instanceof Anthropic.RateLimitError ? 429 : 502
    return NextResponse.json({ error: 'ה-AI לא זמין כרגע, נסו שוב' }, { status })
  }
}
