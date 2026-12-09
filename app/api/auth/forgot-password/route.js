import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { sendPasswordResetEmail } from '@/lib/email'
import { rateLimited } from '@/lib/ratelimit'

export async function POST(request) {
  if (rateLimited(request, 'forgot', 5, 3600_000)) {
    return NextResponse.json({ error: 'יותר מדי בקשות, נסו שוב מאוחר יותר' }, { status: 429 })
  }
  const { email } = await request.json()
  if (!email) return NextResponse.json({ error: 'חסר מייל' }, { status: 400 })

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  // generateLink only creates the link; we send it ourselves. It errors for unknown emails, which we don't reveal.
  const { data, error } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/reset-password`,
    },
  })
  if (error) console.warn('password reset link failed', error.message)
  else await sendPasswordResetEmail({ email, resetLink: data.properties.action_link })

  // Always return OK — don't expose whether the email exists
  return NextResponse.json({ ok: true })
}
