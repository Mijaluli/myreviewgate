import { createClient } from '@supabase/supabase-js'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const svc = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL

  const { data: { user } } = await createRouteHandlerClient({ cookies }).auth.getUser()
  const userId = user?.id
  const expected = cookies().get('g_oauth_state')?.value

  if (error || !code || !userId || !state || state !== expected) {
    return NextResponse.redirect(`${siteUrl}/dashboard?google_error=1`)
  }

  try {
    // Exchange code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${siteUrl}/api/google/callback`,
        grant_type: 'authorization_code',
      }),
    })

    const tokens = await tokenRes.json()
    if (!tokens.access_token) {
      return NextResponse.redirect(`${siteUrl}/dashboard?google_error=2`)
    }

    const expiresAt = new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000).toISOString()

    // Get store_id for this user
    const { data: store } = await svc()
      .from('stores')
      .select('id, type')
      .eq('user_id', userId)
      .single()

    if (!store) {
      return NextResponse.redirect(`${siteUrl}/dashboard?google_error=3`)
    }

    // Save tokens
    await svc().from('google_oauth_tokens').upsert({
      store_id: store.id,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? null,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'store_id' })

    // A chain syncs every location in its account, so only a single business picks one.
    if (store.type === 'chain') return NextResponse.redirect(`${siteUrl}/dashboard?google_connected=1&sync=1`)
    return NextResponse.redirect(`${siteUrl}/select-business`)
  } catch (err) {
    return NextResponse.redirect(`${siteUrl}/dashboard?google_error=500`)
  }
}
