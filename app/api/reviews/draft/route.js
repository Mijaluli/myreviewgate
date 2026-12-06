import Anthropic from '@anthropic-ai/sdk'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc } from '@/lib/google'
import { storeAccess, canAct } from '@/lib/access'

export const dynamic = 'force-dynamic'

// Far above a real chain's day; stops a stuck script or abuse from running up the AI bill.
const DAILY_DRAFTS_PER_STORE = 500

const SYSTEM = `You write a short, personalised public reply from a business to a customer review. The business owner will read, edit and approve it before it is posted.

Rules:
- Reply in the same language the review is written in (Hebrew, Arabic, Russian, English...). If the review has no text, reply in Hebrew.
- 2 to 3 sentences, warm and human. No emojis, no hashtags.
- ALWAYS reference at least one specific detail the customer mentioned (dish, service, experience, name of staff, atmosphere, etc.). Never write a generic reply that could fit any review.
- Positive review: genuine thanks that echoes the specific thing they praised. Vary your openings — do not always start with "Thank you".
- Negative review: one apology, address the specific issue they raised, invite them to contact the branch directly. Never admit legal fault, promise compensation, or invent facts, policies or names.
- Star-only review (no text): one or two warm sentences without inventing details.
- Don't repeat the customer's full name; a first name is fine.
- If a reply profile is given: sign with its signature, use its contact line when inviting contact, match its tone, mention only what it allows and nothing it forbids. Past replies show style only; never copy facts from them.
- Output only the reply text. No quotes, no explanation.`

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
  const { count: used, error: capErr } = await svc().from('ai_drafts').select('*', { count: 'exact', head: true })
    .eq('store_id', access.storeId).gte('created_at', since)
  const { error: logErr } = capErr ? {} : await svc().from('ai_drafts').insert({ store_id: access.storeId })
  // The cap fails closed: no count, no draft.
  if (capErr || logErr) {
    console.error('ai draft cap check failed', access.storeId, capErr ?? logErr)
    return NextResponse.json({ error: 'ה-AI לא זמין כרגע, נסו שוב' }, { status: 503 })
  }
  if (used >= DAILY_DRAFTS_PER_STORE) {
    return NextResponse.json({ error: 'הגעתם למכסת הניסוחים היומית, נסו שוב מחר' }, { status: 429 })
  }

  const text = (review.comment ?? '').slice(0, 4000)
  const name = (review.author_name ?? '').split(' ')[0]

  // The owner's reply profile, the branch phone, and the business's own recent Google replies as style examples.
  const [{ data: store }, { data: branch }, { data: past }] = await Promise.all([
    svc().from('stores').select('reply_profile').eq('id', access.storeId).single(),
    review.location_id ? svc().from('locations').select('phone').eq('id', review.location_id).maybeSingle() : Promise.resolve({ data: null }),
    svc().from('google_reviews').select('owner_reply').eq('store_id', access.storeId).not('owner_reply', 'is', null)
      .order('owner_reply_at', { ascending: false }).limit(5),
  ])
  const p = store?.reply_profile
  const profile = p ? `\n\nReply profile (written by the business):
Signature: ${p.signature || '-'}
Contact line: ${p.contact || '-'}${branch?.phone ? `\nBranch phone: ${branch.phone}` : ''}
Tone: ${p.tone || '-'}
May mention: ${p.may_mention || '-'}
Never say: ${p.avoid || '-'}` : ''
  const examples = past?.length ? `\n\nPast replies by this business (style only):\n${past.map(r => `- ${r.owner_reply.slice(0, 600)}`).join('\n')}` : ''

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
        content: `Business: ${access.storeName}\n${review.location_title ? `Branch: ${review.location_title}\n` : ''}Reviewer first name: ${name || 'unknown'}\nRating: ${review.rating ?? 'none'} of 5\nReview:\n${text || '(no text)'}${profile}${examples}`,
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
