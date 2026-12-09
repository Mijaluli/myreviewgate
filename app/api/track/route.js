import { NextResponse } from 'next/server'
import { svc } from '@/lib/google'
import { rateLimited } from '@/lib/ratelimit'

const EVENTS = ['view', 'click_google', 'click_custom']

// POST /api/track { id, kind: 'store'|'location', event, label? } — the customer page's analytics, checked server-side.
export async function POST(request) {
  if (rateLimited(request, 'track', 60, 60_000)) return NextResponse.json({ ok: true })
  const { id, kind, event, label } = await request.json().catch(() => ({}))
  if (!EVENTS.includes(event) || !/^[0-9a-f-]{36}$/.test(id ?? '')) return NextResponse.json({ error: 'bad request' }, { status: 400 })

  const db = svc()
  let row
  if (kind === 'location') {
    const { data: loc } = await db.from('locations').select('id, store_id').eq('id', id).maybeSingle()
    if (!loc) return NextResponse.json({ error: 'not found' }, { status: 404 })
    row = { store_id: loc.store_id, location_id: loc.id }
  } else {
    const { data: store } = await db.from('stores').select('id').eq('id', id).maybeSingle()
    if (!store) return NextResponse.json({ error: 'not found' }, { status: 404 })
    row = { store_id: store.id }
  }

  const { error } = await db.from('analytics_events').insert({
    ...row, event_type: event, link_label: event === 'click_custom' ? String(label ?? '').slice(0, 100) : null,
  })
  if (error) console.error('track insert failed', row, error)
  return NextResponse.json({ ok: true })
}
