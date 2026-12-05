import { NextResponse } from 'next/server'
import { svc, syncStoreReviews } from '@/lib/google'

export const dynamic = 'force-dynamic'

// Daily: refresh every connected store, which also runs the 30-day purge Google's policy requires.
// shortcut: stores run one after another in one request; move to a queue when a run nears the function time limit.
export async function GET(request) {
  const auth = request.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: tokenRows, error } = await svc().from('google_oauth_tokens').select('*')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const results = []
  for (const tokenRow of tokenRows ?? []) {
    try {
      const r = await syncStoreReviews(tokenRow.store_id, tokenRow)
      if (r.failed.length) console.error('cron google sync: some locations failed', tokenRow.store_id, r.failed)
      results.push({ store_id: tokenRow.store_id, ...r })
    } catch (e) {
      console.error('cron google sync failed', tokenRow.store_id, e)
      results.push({ store_id: tokenRow.store_id, error: e.message, reconnect: !!e.reconnect })
    }
  }

  return NextResponse.json({ ok: true, stores: results.length, results, ran_at: new Date().toISOString() })
}
