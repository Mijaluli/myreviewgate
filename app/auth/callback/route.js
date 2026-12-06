import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { svc, listAllLocations } from '@/lib/google'

export const dynamic = 'force-dynamic'

// Supabase OAuth (e.g. "Sign in with Google") redirects here with a ?code=
// param after the provider approves the user; exchanging it sets the
// session cookie. From here we branch: existing store owners / admins /
// branch managers go straight to /dashboard, but a brand-new Google
// sign-up has no store row yet and needs to finish the business-details
// step of registration first.
export async function GET(request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const to = path => NextResponse.redirect(new URL(path, requestUrl.origin))

  if (code) {
    const supabase = createRouteHandlerClient({ cookies })
    const { data: exchanged } = await supabase.auth.exchangeCodeForSession(code)
    const session = exchanged?.session

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const [{ data: store }, { data: profile }] = await Promise.all([
        supabase.from('stores').select('id, type').eq('user_id', user.id).maybeSingle(),
        supabase.from('profiles').select('role, location_id').eq('id', user.id).maybeSingle(),
      ])
      const hasAccess = !!store || profile?.role === 'super_admin' || !!profile?.location_id
      // The Google sign-in also grants Business access; a new signup keeps the token until its store exists.
      if (!hasAccess) {
        if (session?.provider_refresh_token && await hasBusiness(session)) {
          await svc().from('pending_google_tokens').upsert({
            user_id: user.id, ...googleToken(session),
          }, { onConflict: 'user_id' })
        }
        return to('/register?google=1')
      }
      if (store && session?.provider_token) {
        const { data: connected } = await svc().from('google_oauth_tokens')
          .select('google_location_name').eq('store_id', store.id).maybeSingle()
        // A store already connected keeps its token: the login account may differ from the business account.
        if (!connected) {
          // Google sends a refresh token only on first consent; without one, ask once with consent forced.
          if (!session.provider_refresh_token) return to('/api/google/auth')
          // A login account with no business is not the business connection; the owner connects one from the dashboard.
          if (!await hasBusiness(session)) return to('/dashboard')
          const { error } = await svc().from('google_oauth_tokens').upsert({
            store_id: store.id, ...googleToken(session),
          }, { onConflict: 'store_id' })
          if (error) {
            console.error('google token save at sign-in failed', store.id, error)
            return to('/dashboard?google_error=1')
          }
          return to(store.type === 'chain' ? '/dashboard?google_connected=1&sync=1' : '/select-business')
        }
        if (store.type !== 'chain' && !connected.google_location_name) return to('/select-business')
      }
    }
  }

  return to('/dashboard')
}

async function hasBusiness(session) {
  try {
    return (await listAllLocations(session.provider_token)).length > 0
  } catch (e) {
    console.error('google locations check at sign-in failed', e)
    return false
  }
}

function googleToken(session) {
  return {
    access_token: session.provider_token,
    refresh_token: session.provider_refresh_token,
    // Google access tokens live one hour; getValidToken refreshes a minute early.
    expires_at: new Date(Date.now() + 3600_000).toISOString(),
    updated_at: new Date().toISOString(),
  }
}
