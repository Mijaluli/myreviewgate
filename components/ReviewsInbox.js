'use client'

import { useState } from 'react'
import ReviewCard from '@/components/ReviewCard'

const STATUS = [
  { key: 'pending',  label: 'ממתינות למענה', test: r => !r.owner_reply },
  { key: 'answered', label: 'נענו',          test: r => !!r.owner_reply },
  { key: 'all',      label: 'הכל',           test: () => true },
]
// Each card holds a textarea; a big chain renders a page at a time.
const PAGE = 50
const STARS = [
  { key: 'all',  label: 'כל הדירוגים', test: () => true },
  { key: 'low',  label: '1–2 ★',       test: r => r.rating <= 2 },
  { key: 'mid',  label: '3 ★',         test: r => r.rating === 3 },
  { key: 'high', label: '4–5 ★',       test: r => r.rating >= 4 },
]

// Google reviews as an inbox: waiting-for-reply first, newest first.
export default function ReviewsInbox({ reviews, onReviewChange, exportName, profileHint }) {
  const [status, setStatus] = useState('pending')
  const [stars, setStars]   = useState('all')
  const [limit, setLimit]   = useState(PAGE)

  const byStars = reviews.filter(STARS.find(s => s.key === stars).test)
  const shown = byStars.filter(STATUS.find(s => s.key === status).test)
    .sort((a, b) => new Date(b.published_at || b.synced_at) - new Date(a.published_at || a.synced_at))

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden max-w-4xl">
      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1 bg-slate-100 rounded-xl p-1 overflow-x-auto">
            {STATUS.map(s => (
              <button key={s.key} onClick={() => { setStatus(s.key); setLimit(PAGE) }}
                className={`text-xs font-bold rounded-lg px-3 py-1.5 whitespace-nowrap transition ${status === s.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {s.label} <span className="text-slate-400 font-semibold">{byStars.filter(s.test).length}</span>
              </button>
            ))}
          </div>
          {shown.length > 0 && (
            <button onClick={() => downloadReviewsCSV(shown, exportName)}
              className="hidden sm:block text-xs font-bold text-slate-600 border border-slate-200 rounded-lg px-3 py-1.5 hover:bg-slate-50 transition flex-shrink-0">
              ייצוא ל-Excel
            </button>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {STARS.map(s => (
            <button key={s.key} onClick={() => { setStars(s.key); setLimit(PAGE) }}
              className={`text-xs font-semibold rounded-full px-3 py-1 border whitespace-nowrap transition ${stars === s.key ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {s.label}
            </button>
          ))}
        </div>
        {profileHint}
      </div>

      {shown.length === 0 ? (
        <div className="py-16 text-center text-slate-400 text-sm">
          {status === 'pending' && reviews.length ? 'אין ביקורות שממתינות למענה 🎉' : 'אין ביקורות להצגה'}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {shown.slice(0, limit).map(r => (
            <ReviewCard key={`${r.id}:${r.ai_draft_at ?? ""}`} review={r}
              onChange={fields => onReviewChange(r.id, fields)} />
          ))}
          {shown.length > limit && (
            <button onClick={() => setLimit(l => l + PAGE)}
              className="w-full py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 transition">
              הצג עוד ({shown.length - limit})
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/* ── CSV export (opens natively in Excel) ── */
function reviewsToCSV(rows) {
  const headers = ['תאריך', 'סניף', 'דירוג', 'שם', 'ביקורת', 'תגובת בעל העסק']
  const cell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`
  const lines = [headers.map(cell).join(',')]
  rows.forEach(r => {
    lines.push([
      new Date(r.published_at || r.synced_at).toLocaleDateString('he-IL'),
      r.location_title || '',
      r.rating ?? '',
      r.author_name || '',
      r.comment || '',
      r.owner_reply || '',
    ].map(cell).join(','))
  })
  // Leading BOM so Excel detects UTF-8 and renders Hebrew correctly.
  return '﻿' + lines.join('\r\n')
}

function downloadReviewsCSV(rows, filename) {
  const blob = new Blob([reviewsToCSV(rows)], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
