import SiteFooter from '@/components/SiteFooter'
import Logo from '@/components/Logo'
import { svc } from '@/lib/google'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'

// Never cached: a stand can move to another business at any time.
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // force-dynamic alone still caches the database lookup

// The link printed on a stand. It does not count the visit: the review page it leads to does.
export default async function StandPage({ params }) {
  if (!/^\d{3,6}$/.test(params.code)) notFound()

  const { data: stand, error } = await svc()
    .from('stands')
    .select('stores(slug), locations(slug)')
    .eq('code', params.code)
    .maybeSingle()
  // A failed lookup must not pass for an unassigned stand.
  if (error) throw error

  const slug = stand?.locations?.slug ?? stand?.stores?.slug
  if (slug) redirect(`/${encodeURIComponent(slug)}`)

  return (
    <div className="min-h-screen bg-[#f7f6f3] flex flex-col" dir="rtl">
      <header className="bg-white border-b-2 border-slate-900">
        <div className="max-w-3xl mx-auto px-5 py-4">
          <Link href="/"><Logo size="sm" /></Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-20">
        <div className="max-w-sm w-full text-center">
          <h1 className="text-2xl font-black text-slate-900 mb-3">המעמד עדיין לא מחובר לעסק</h1>
          <p className="text-slate-500 text-sm leading-relaxed">
            מעמד מספר <span dir="ltr" className="font-bold text-slate-700">{params.code}</span>.<br />
            ברגע שיחובר, הקישור הזה יוביל לדף הביקורות.
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
