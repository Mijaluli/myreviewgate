import { createClient } from '@supabase/supabase-js'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { sendNewStoreAdminEmail } from '@/lib/email'

const TONES = ['warm', 'professional', 'friendly', 'formal', 'casual']

// Hebrew names leave nothing after stripping, so every slug gets a short random tail when it's empty or taken.
function baseSlug(s) {
  return String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
}

async function freeSlug(admin, wanted) {
  const base = baseSlug(wanted)
  for (let i = 0; i < 6; i++) {
    const slug = base && i === 0 ? base : `${base || 'biz'}-${randomBytes(3).toString('hex')}`
    const [{ data: s }, { data: l }] = await Promise.all([
      admin.from('stores').select('id').eq('slug', slug).maybeSingle(),
      admin.from('locations').select('id').eq('slug', slug).maybeSingle(),
    ])
    if (!s && !l) return slug
  }
  return `biz-${randomBytes(6).toString('hex')}`
}

export async function POST(req) {
  const { name, slug: wantedSlug, googleUrl, ownerEmail, fullName, locationPath, branchCount, replyProfile } = await req.json()

  if (!name) return NextResponse.json({ error: 'חסרים פרטים' }, { status: 400 })
  if (locationPath && !/^accounts\/[^/]+\/locations\/[^/]+$/.test(locationPath)) {
    return NextResponse.json({ error: 'עסק לא תקין' }, { status: 400 })
  }
  if (googleUrl && !/^https:\/\/\S+$/.test(googleUrl)) {
    return NextResponse.json({ error: 'קישור ביקורת לא תקין' }, { status: 400 })
  }

  const { data: { user } } = await createRouteHandlerClient({ cookies }).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = user.id

  // Service role bypasses RLS — safe because this is server-side only
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  const [{ data: existingStore }, { data: profile }] = await Promise.all([
    admin.from('stores').select('id').eq('user_id', userId).maybeSingle(),
    admin.from('profiles').select('role').eq('id', userId).maybeSingle(),
  ])
  if (existingStore) return NextResponse.json({ error: 'לחשבון הזה כבר יש עסק' }, { status: 409 })
  if (profile && !['customer', 'store_owner'].includes(profile.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const branches = Math.min(Math.max(parseInt(branchCount, 10) || 1, 1), 50)
  const email = ownerEmail || user.email
  const slug = await freeSlug(admin, wantedSlug || name)
  const reply_profile = replyProfile ? {
    tone: TONES.includes(replyProfile.tone) ? replyProfile.tone : null,
    signature: String(replyProfile.signature ?? '').slice(0, 120) || null,
    contact: String(replyProfile.contact ?? '').slice(0, 200) || null,
  } : null

  await admin.from('profiles').upsert({
    id: userId,
    full_name: fullName ?? null,
    email: user.email,
    role: 'store_owner',
  })

  const { data: newStore, error } = await admin.from('stores').insert({
    user_id: userId,
    name: String(name).slice(0, 120),
    slug,
    google_review_url: googleUrl || null,
    owner_email: email,
    status: 'approved',
    type: branches > 1 ? 'chain' : 'single',
    max_locations: branches,
    location_slug_prefix: branches > 1 ? slug : null,
    reply_profile,
  }).select('id').single()

  if (error) {
    console.error('store create failed', userId, error)
    return NextResponse.json({ error: 'יצירת העסק נכשלה, נסו שוב' }, { status: 500 })
  }

  // A Google signup already granted Business access at sign-in; it becomes this store's connection.
  const { data: pending } = await admin.from('pending_google_tokens').select('*').eq('user_id', userId).maybeSingle()
  if (pending) {
    const { user_id, ...token } = pending
    const { error: moveErr } = await admin.from('google_oauth_tokens').upsert({
      store_id: newStore.id, ...token, google_location_name: locationPath || null,
    }, { onConflict: 'store_id' })
    if (moveErr) console.error('google token move failed', newStore.id, moveErr)
    else await admin.from('pending_google_tokens').delete().eq('user_id', userId)
  }

  await sendNewStoreAdminEmail({ storeName: name, slug, ownerEmail: email, ownerName: fullName })

  return NextResponse.json({ ok: true, slug })
}
