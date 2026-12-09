import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Random state checked in the callback, so nobody can attach their Instagram to someone else's store.
  const state = randomBytes(24).toString('hex')

  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID,
    redirect_uri: `${process.env.NEXT_PUBLIC_SITE_URL}/api/instagram/callback`,
    response_type: 'code',
    scope: [
      'instagram_basic',
      'instagram_manage_insights',
      'pages_show_list',
      'pages_read_engagement',
    ].join(','),
    state,
  })

  const res = NextResponse.redirect(`https://www.facebook.com/v21.0/dialog/oauth?${params}`)
  res.cookies.set('ig_oauth_state', state, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600, path: '/api/instagram' })
  return res
}
