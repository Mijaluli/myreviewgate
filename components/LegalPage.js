import { createClient } from '@supabase/supabase-js'
import PublicHeader from '@/components/PublicHeader'
import SiteFooter from '@/components/SiteFooter'

// Server-rendered so Google's reviewers and crawler see the full text without running JS.
async function savedText(key) {
  try {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
    const { data } = await db.from('site_settings').select('value').eq('key', key).single()
    return data?.value?.trim() || null
  } catch {
    return null
  }
}

export default async function LegalPage({ title, settingKey, fallbackHe, englishTitle, english }) {
  const he = (await savedText(settingKey)) ?? fallbackHe
  return (
    <div className="min-h-screen bg-[#f7f6f3] flex flex-col" dir="rtl">
      <PublicHeader />
      <main id="main-content" className="flex-1">
        <article className="max-w-3xl mx-auto px-5 py-12">
          <h1 className="text-3xl font-black text-slate-900 mb-2">{title}</h1>
          <p className="text-slate-400 text-sm mb-8">עדכון אחרון: 29.11.2026</p>
          <div className="card p-8 text-slate-700 text-sm leading-relaxed whitespace-pre-line">{he}</div>
          {english && (
            <section className="mt-10" dir="ltr" lang="en">
              <h2 className="text-xl font-black text-slate-900 mb-4">{englishTitle}</h2>
              <div className="card p-8 text-slate-700 text-sm leading-relaxed whitespace-pre-line text-left">{english}</div>
            </section>
          )}
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
