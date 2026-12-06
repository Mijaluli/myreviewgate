import Anthropic from '@anthropic-ai/sdk'
import { svc } from '@/lib/google'

// Far above a real chain's day; stops a stuck script or abuse from running up the AI bill.
const DAILY_DRAFTS_PER_STORE = 500
// The sync drafts only recent unanswered reviews, a few at a time; older ones draft when opened.
const SYNC_DRAFT_WINDOW_MS = 30 * 86_400_000
const SYNC_DRAFTS_PER_RUN = 50

const SYSTEM = `You write a short, personalised public reply from a business to a customer review. The business owner will read, edit and approve it before it is posted.

Rules:
- Reply in the same language the review is written in (Hebrew, Arabic, Russian, English...). If the review has no text, reply in Hebrew.
- 1 to 2 sentences only. Warm and human. No emojis, no hashtags.
- ALWAYS reference at least one specific detail the customer mentioned (dish, service, experience, name of staff, atmosphere, etc.). Never write a generic reply that could fit any review.
- Positive review: genuine thanks that echoes the specific thing they praised. Vary your openings — do not always start with "Thank you".
- Negative review: one apology, address the specific issue they raised, invite them to contact the branch directly. Never admit legal fault, promise compensation, or invent facts, policies or names.
- Star-only review (no text): one or two warm sentences without inventing details.
- Don't repeat the customer's full name; a first name is fine.
- If a reply profile is given: sign with its signature, use its contact line when inviting contact, match its tone, mention only what it allows and nothing it forbids. Past replies show style only; never copy facts from them.
- Output only the reply text. No quotes, no explanation.`

// Writes an AI reply for one Google review and saves it on the row → { draft } or { error, status }.
export async function draftReply(review, storeId, storeName) {
  const since = new Date(Date.now() - 86_400_000).toISOString()
  const { count: used, error: capErr } = await svc().from('ai_drafts').select('*', { count: 'exact', head: true })
    .eq('store_id', storeId).gte('created_at', since)
  const { error: logErr } = capErr ? {} : await svc().from('ai_drafts').insert({ store_id: storeId })
  // The cap fails closed: no count, no draft.
  if (capErr || logErr) {
    console.error('ai draft cap check failed', storeId, capErr ?? logErr)
    return { error: 'ה-AI לא זמין כרגע, נסו שוב', status: 503 }
  }
  if (used >= DAILY_DRAFTS_PER_STORE) {
    return { error: 'הגעתם למכסת הניסוחים היומית, נסו שוב מחר', status: 429 }
  }

  const text = (review.comment ?? '').slice(0, 4000)
  const name = (review.author_name ?? '').split(' ')[0]

  // The owner's reply profile, the branch phone, and the business's own recent Google replies as style examples.
  const [{ data: store }, { data: branch }, { data: past }] = await Promise.all([
    svc().from('stores').select('reply_profile').eq('id', storeId).single(),
    review.location_id ? svc().from('locations').select('phone').eq('id', review.location_id).maybeSingle() : Promise.resolve({ data: null }),
    svc().from('google_reviews').select('owner_reply').eq('store_id', storeId).not('owner_reply', 'is', null)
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

  let draft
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
        content: `Business: ${storeName}\n${review.location_title ? `Branch: ${review.location_title}\n` : ''}Reviewer first name: ${name || 'unknown'}\nRating: ${review.rating ?? 'none'} of 5\nReview:\n${text || '(no text)'}${profile}${examples}`,
      }],
    })
    if (msg.stop_reason === 'refusal') {
      // Stamped so the sync doesn't ask again for this review every run.
      await svc().from('google_reviews').update({ ai_draft_at: new Date().toISOString() }).eq('id', review.id)
      return { error: 'לא ניתן לנסח תגובה לביקורת הזו', status: 422 }
    }
    draft = msg.content.filter(b => b.type === 'text').map(b => b.text).join('').trim()
  } catch (err) {
    console.error('ai draft failed', review.id, err)
    return { error: 'ה-AI לא זמין כרגע, נסו שוב', status: err instanceof Anthropic.RateLimitError ? 429 : 502 }
  }

  // Kept on the row so the box opens with it next time; a failed save still returns the draft.
  const { error: saveErr } = await svc().from('google_reviews')
    .update({ ai_draft: draft, ai_draft_at: new Date().toISOString() }).eq('id', review.id)
  if (saveErr) console.error('ai draft save failed', review.id, saveErr)
  return { draft }
}

// After a sync: a draft for each recent unanswered review that has none, newest first.
export async function draftPendingReviews(storeId, storeName) {
  if (!process.env.ANTHROPIC_API_KEY) return { drafted: 0, failed: 0, skipped: 'no ANTHROPIC_API_KEY' }
  const { data: pending, error } = await svc().from('google_reviews').select('*')
    .eq('store_id', storeId).is('owner_reply', null).is('ai_draft_at', null)
    .gte('published_at', new Date(Date.now() - SYNC_DRAFT_WINDOW_MS).toISOString())
    .order('published_at', { ascending: false }).limit(SYNC_DRAFTS_PER_RUN)
  if (error) {
    console.error('pending drafts query failed', storeId, error)
    return { drafted: 0, failed: 0, skipped: error.message }
  }

  let drafted = 0, failed = 0, stop = false
  const queue = [...(pending ?? [])]
  await Promise.all(Array.from({ length: Math.min(8, queue.length) }, async () => {
    while (queue.length && !stop) {
      const r = await draftReply(queue.shift(), storeId, storeName)
      if (r.draft) { drafted++; continue }
      failed++
      // Out of daily quota: the rest would fail the same way.
      if (r.status === 429) stop = true
    }
  }))
  if (failed) console.error('ai drafts after sync failed', storeId, { failed, drafted })
  return { drafted, failed, notTried: queue.length }
}
