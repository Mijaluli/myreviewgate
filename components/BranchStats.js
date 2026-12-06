'use client'

import { useEffect, useState } from 'react'

// Chain overview: every branch's Google rating and how its reviews get answered, weakest first.
// reloadOn: the dashboard's reviews list; a new list (after a sync) reloads the stats.
export default function BranchStats({ locations, since, reloadOn, onPick }) {
  const [stats, setStats] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    setFailed(false)
    const q = since ? `?since=${encodeURIComponent(since.toISOString())}` : ''
    fetch(`/api/locations/stats${q}`, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => { if (live) setStats(Object.fromEntries(d.stats.map(s => [s.location_id, s]))) })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [since?.getTime(), reloadOn]) // eslint-disable-line react-hooks/exhaustive-deps

  const rows = locations.map(loc => ({ loc, s: stats?.[loc.id] }))
    .sort((a, b) => (a.loc.google_rating ?? 6) - (b.loc.google_rating ?? 6) || replyRate(a.s) - replyRate(b.s))

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="font-black text-slate-800 text-sm">ביצועי סניפים</h3>
        <p className="text-[11px] text-slate-400 mt-0.5">החלשים למעלה · דירוג לפי Google, השאר לפי התקופה שנבחרה</p>
      </div>
      {failed ? (
        <p className="py-8 text-center text-sm text-red-600">לא הצלחנו לטעון את נתוני הסניפים</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="text-[11px] text-slate-400">
              <tr>
                <th className="font-semibold px-5 py-2">סניף</th>
                <th className="font-semibold px-3 py-2">דירוג Google</th>
                <th className="font-semibold px-3 py-2">ביקורות</th>
                <th className="font-semibold px-3 py-2">נענו</th>
                <th className="font-semibold px-3 py-2">זמן מענה</th>
                <th className="font-semibold px-5 py-2">לפי חודש</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {rows.map(({ loc, s }) => (
                <tr key={loc.id} onClick={() => onPick(loc)} className="cursor-pointer hover:bg-slate-50 transition">
                  <td className="px-5 py-2.5 font-semibold text-slate-800 whitespace-nowrap">{loc.name}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {loc.google_rating
                      ? <span className={`font-bold ${loc.google_rating < 4 ? 'text-red-600' : 'text-slate-800'}`}>★ {Number(loc.google_rating).toFixed(1)} <span className="text-[11px] font-normal text-slate-400">({(loc.google_review_count ?? 0).toLocaleString()})</span></span>
                      : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">{s ? s.review_count : '…'}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {s?.review_count ? <span className={replyRate(s) < 50 ? 'text-red-600 font-bold' : 'text-slate-700'}>{replyRate(s)}%</span> : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">{replyTime(s?.avg_reply_hours)}</td>
                  <td className="px-5 py-2.5"><MonthBars months={s?.months ?? []} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function replyRate(s) {
  return s?.review_count ? Math.round((s.answered_count / s.review_count) * 100) : 100
}

function replyTime(hours) {
  if (hours == null) return <span className="text-slate-300">—</span>
  const h = Number(hours)
  return h < 24 ? `${Math.max(1, Math.round(h))} שע׳` : `${Math.round(h / 24)} ימים`
}

// Reviews in each of the last 6 calendar months, empty months included, as small bars.
function MonthBars({ months }) {
  const byMonth = Object.fromEntries(months.map(m => [m.month, m.count]))
  const now = new Date()
  const last = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    return { month, count: byMonth[month] ?? 0 }
  })
  const max = Math.max(...last.map(m => m.count))
  if (!max) return <span className="text-slate-300">—</span>
  return (
    <div className="flex items-end gap-0.5 h-6" dir="ltr">
      {last.map(m => (
        <div key={m.month} title={`${m.month}: ${m.count}`} className="w-2 bg-amber-400 rounded-sm"
          style={{ height: `${m.count ? Math.max(12, (m.count / max) * 100) : 4}%` }} />
      ))}
    </div>
  )
}
