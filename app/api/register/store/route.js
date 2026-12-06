import { createClient } from '@supabase/supabase-js'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { sendNewStoreAdminEmail } from '@/lib/email'

// With email confirmation on, signUp returns no session, so a brand-new account may finish registration without one.
const NEW_ACCOUNT_MS = 60 * 60 * 1000

export async function POST(req) {
  const { userId, name, slug, googleUrl, ownerEmail, fullName, email } = await req.json()

  if (!userId || !name || !slug || !googleUrl) {
    return NextResponse.json({ error: 'חסרים פרטים' }, { status: 400 })
  }

  // Service role bypasses RLS — safe because this is server-side only
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  const { data: { user: sessionUser } } = await createRouteHandlerClient({ cookies }).auth.getUser()
  if (sessionUser && sessionUser.id !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!sessionUser) {
    const { data } = await admin.auth.admin.getUserById(userId)
    if (!data?.user || Date.now() - new Date(data.user.created_at).getTime() > NEW_ACCOUNT_MS) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const [{ data: existingStore }, { data: profile }] = await Promise.all([
    admin.from('stores').select('id').eq('user_id', userId).maybeSingle(),
    admin.from('profiles').select('role').eq('id', userId).maybeSingle(),
  ])
  if (existingStore) return NextResponse.json({ error: 'לחשבון הזה כבר יש עסק' }, { status: 409 })
  if (profile && !['customer', 'store_owner'].includes(profile.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Upsert profile
  await admin.from('profiles').upsert({
    id: userId,
    full_name: fullName,
    email,
    role: 'store_owner',
    pending_store_name: name,
    pending_slug: slug,
    pending_google_url: googleUrl,
    pending_owner_email: ownerEmail,
  })

  // Insert store as pending
  const { data: newStore, error } = await admin.from('stores').insert({
    user_id: userId,
    name,
    slug,
    google_review_url: googleUrl,
    owner_email: ownerEmail,
    status: 'pending',
  }).select('id').single()

  if (error) {
    const msg = error.message?.includes('unique')
      ? 'כתובת ה-URL הזו כבר תפוסה. בחר אחרת.'
      : error.message
    return NextResponse.json({ error: msg }, { status: 500 })
  }

  // A Google signup already granted Business access at sign-in; it becomes this store's connection.
  const { data: pending } = await admin.from('pending_google_tokens').select('*').eq('user_id', userId).maybeSingle()
  if (pending) {
    const { user_id, ...token } = pending
    const { error: moveErr } = await admin.from('google_oauth_tokens').upsert({ store_id: newStore.id, ...token }, { onConflict: 'store_id' })
    if (moveErr) console.error('google token move failed', newStore.id, moveErr)
    else await admin.from('pending_google_tokens').delete().eq('user_id', userId)
  }

  // Notify admin about new pending store
  await sendNewStoreAdminEmail({
    storeName: name,
    slug,
    ownerEmail,
    ownerName: fullName,
  })

  return NextResponse.json({ ok: true })
}
