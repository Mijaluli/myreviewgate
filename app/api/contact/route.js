import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { sendContactAdminEmail } from '@/lib/email'
import { rateLimited } from '@/lib/ratelimit'

const svc = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  if (rateLimited(request, 'contact', 5, 3600_000)) {
    return NextResponse.json({ error: 'יותר מדי פניות, נסו שוב מאוחר יותר' }, { status: 429 })
  }
  const { name, email, phone, subject, branches, message } = await request.json()
  if (!name || !email || !phone || !message) {
    return NextResponse.json({ error: 'שדות חובה חסרים' }, { status: 400 })
  }
  const fullMessage = branches ? `מספר סניפים: ${branches}\n\n${message}` : message
  const { error } = await svc().from('contact_messages').insert({ name, email, phone, subject, message: fullMessage })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await sendContactAdminEmail({ name, email, phone, subject, message: fullMessage })

  return NextResponse.json({ ok: true })
}
