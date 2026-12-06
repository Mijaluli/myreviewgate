'use client'

import { useState, useEffect } from 'react'

// One Google review: unanswered ones show the AI draft ready to approve or edit.
export default function ReviewCard({ review: r, onChange }) {
  const [draft, setDraft]       = useState(r.ai_draft ?? '')
  const [drafting, setDrafting] = useState(false)
  const [saving, setSaving]     = useState(false)
  const [note, setNote]         = useState(null)

  // Auto-generate draft on first render if none exists yet
  useEffect(() => {
    if (!r.owner_reply && !r.ai_draft) writeWithAI()
  }, [r.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function writeWithAI() {
    setDrafting(true)
    setNote(null)
    try {
      const res = await fetch('/api/reviews/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: r.id }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        setDraft(d.draft)
        onChange({ ai_draft: d.draft })
      } else {
        setNote(d.error || 'ה-AI לא זמין כרגע, אפשר לכתוב תגובה בעצמכם')
      }
    } catch {
      setNote('אין חיבור כרגע, נסו שוב בעוד רגע')
    } finally {
      setDrafting(false)
    }
  }

  async function publish() {
    const text = draft.trim()
    if (!text || saving) return
    setSaving(true)
    setNote(null)
    try {
      const res = await fetch(`/api/google/reviews/${r.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply: text }),
      })
      if (res.ok) onChange({ owner_reply: text, owner_reply_at: new Date().toISOString() })
      else setNote((await res.json().catch(() => ({}))).error || 'הפרסום ב-Google נכשל, נסו שוב')
    } catch {
      // The request may have reached Google before the connection dropped.
      setNote('החיבור נקטע. רעננו את הדף כדי לראות אם התגובה פורסמה')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-start gap-3 sm:gap-4 px-4 sm:px-5 py-4">
      <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 font-black text-sm overflow-hidden bg-blue-100 text-blue-600">
        {r.author_photo
          ? <img src={r.author_photo} alt="" className="w-full h-full object-cover" />
          : (r.author_name || 'א').charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap">
          <p className="font-semibold text-slate-800 text-sm">{r.author_name || 'אנונימי'}</p>
          <span className="text-xs tracking-tight" aria-label={`${r.rating} מתוך 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className={i < r.rating ? 'text-amber-400' : 'text-slate-200'}>★</span>
            ))}
          </span>
          <span className="text-[11px] text-slate-400">
            {new Date(r.published_at || r.synced_at).toLocaleDateString('he-IL')}
            {r.location_title && ` · ${r.location_title}`}
          </span>
        </div>
        {r.comment
          ? <p className="text-sm text-slate-600 mt-1 leading-relaxed">{r.comment}</p>
          : <p className="text-xs text-slate-400 mt-1">דירוג ללא טקסט</p>}

        {r.owner_reply ? (
          <div className="mt-3 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
            <p className="text-[11px] font-bold text-slate-400 mb-0.5">התגובה שלך</p>
            <p className="text-sm text-slate-600 leading-relaxed">{r.owner_reply}</p>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {drafting ? (
              <div className="w-full h-[84px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 flex flex-col gap-2 animate-pulse" aria-label="ה-AI כותב תגובה">
                <div className="h-2 rounded bg-slate-200 w-11/12" />
                <div className="h-2 rounded bg-slate-200 w-4/5" />
                <div className="h-2 rounded bg-slate-200 w-2/3" />
              </div>
            ) : (
              <textarea value={draft} onChange={e => setDraft(e.target.value)}
                rows={3} placeholder="כתבו תגובה ללקוח, או נסחו עם AI"
                className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 transition resize-y" />
            )}
            {note && <p className="text-xs text-red-600">{note}</p>}
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={publish} disabled={saving || drafting || !draft.trim()}
                className="text-sm font-bold px-4 py-2 rounded-xl bg-amber-500 text-white hover:bg-amber-400 disabled:opacity-50 transition">
                {saving ? 'מפרסם...' : 'אשר ופרסם ב-Google'}
              </button>
              <button onClick={writeWithAI} disabled={saving || drafting}
                className="text-sm font-bold px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition">
                {draft ? 'נסח מחדש' : 'נסח עם AI'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
