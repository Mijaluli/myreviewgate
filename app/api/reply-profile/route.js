import Anthropic from '@anthropic-ai/sdk'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc, getValidToken, listAllLocations } from '@/lib/google'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const FIELDS = ['signature', 'contact', 'tone', 'may_mention', 'avoid']
const text = { type: 'string' }
const PROFILE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [...FIELDS, 'sources'],
  properties: {
    signature: text, contact: text, may_mention: text, avoid: text,
    tone: { type: 'string', enum: ['formal', 'friendly'] },
    sources: { type: 'object', additionalProperties: false, required: FIELDS, properties: Object.fromEntries(FIELDS.map(f => [f, text])) },
  },
}

// POST /api/reply-profile → drafts the store's AI reply profile once, from Google and one web search. The owner approves it in settings.
export async function POST() {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: store } = await supabase.from('stores').select('id, name, type, reply_profile').eq('user_id', user.id).single()
  if (!store) return NextResponse.json({ error: 'Store not found' }, { status: 404 })
  if (store.reply_profile) return NextResponse.json({ profile: store.reply_profile })

  // Google first: the business's own phone and website.
  let website = null, phone = null
  const { data: tokenRow } = await svc().from('google_oauth_tokens').select('*').eq('store_id', store.id).maybeSingle()
  if (tokenRow) {
    try {
      const locations = await listAllLocations(await getValidToken(tokenRow))
      website = locations.find(l => l.website)?.website ?? null
      phone = locations.length === 1 ? locations[0].phone : null
    } catch (e) {
      console.warn('reply profile: Google locations failed', store.id, e.message)
    }
  }

  const facts = `Business: ${store.name}${store.type === 'chain' ? ' (a chain with several branches)' : ''}
Website from its Google profile: ${website ?? 'unknown'}
Phone from its Google profile: ${phone ?? 'unknown'}`

  try {
    const client = new Anthropic()
    // Step 1: research. Web search answers come back with citations, which can't be combined with a JSON format.
    const messages = [{ role: 'user', content: `${facts}

Find, on this business's own website first: its customer-service phone, WhatsApp or email; how it signs public replies or its usual brand name; its tone with customers; policies a reply may mention (returns, refunds, opening hours). Only facts about this exact business. Say plainly what you could not find.` }]
    let research
    for (let turn = 0; turn < 4; turn++) {
      research = await client.beta.messages.create({
        model: 'claude-sonnet-5-5', max_tokens: 4000,
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 5 }],
        messages,
      })
      if (research.stop_reason !== 'pause_turn') break
      messages.push({ role: 'assistant', content: research.content })
    }
    if (research.stop_reason === 'refusal') throw new Error('refused')
    const notes = research.content.filter(b => b.type === 'text').map(b => b.text).join('\n')

    // Step 2: turn the notes into the profile fields, in Hebrew, with where each came from.
    const res = await client.beta.messages.create({
      model: 'claude-sonnet-5-5', max_tokens: 2000, output_config: { effort: 'low', format: { type: 'json_schema', schema: PROFILE_SCHEMA } },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      messages: [{ role: 'user', content: `${facts}

Research notes:
${notes}

Fill a reply profile for this business's public replies to reviews, in Hebrew:
- signature: how replies are signed, e.g. "צוות ${store.name}".
- contact: one sentence telling an unhappy customer how to reach the business, using only contact details found above; empty if none.
- tone: formal or friendly.
- may_mention: policies a reply may mention, only ones found above; empty if none.
- avoid: what a reply must never say; default "לא להבטיח פיצוי, החזר או הנחה".
- sources: for each field, where it came from: "Google", the website address, or "הצעה" when it is a suggestion, not a found fact.` }],
    })
    if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') throw new Error(res.stop_reason)
    const profile = JSON.parse(res.content.find(b => b.type === 'text').text)

    await svc().from('stores').update({ reply_profile: profile, reply_profile_approved_at: null }).eq('id', store.id)
    return NextResponse.json({ profile })
  } catch (err) {
    console.error('reply profile failed', store.id, err)
    return NextResponse.json({ error: 'לא הצלחנו להכין פרופיל, אפשר למלא אותו ידנית' }, { status: 502 })
  }
}
