import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc, listAllLocations } from '@/lib/google'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: pending } = await svc()
    .from('pending_google_tokens')
    .select('access_token')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!pending?.access_token) {
    return NextResponse.json({ error: 'no_token' }, { status: 400 })
  }

  try {
    const locations = await listAllLocations(pending.access_token)
    return NextResponse.json({ locations })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
