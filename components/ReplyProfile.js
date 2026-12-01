'use client'

import { useState } from 'react'

const FIELDS = [
  { key: 'signature',   label: 'חתימה',                 hint: 'למשל: צוות רמי לוי' },
  { key: 'contact',     label: 'איך לקוחות יוצרים קשר', hint: 'למשל: נשמח לשמוע ממך בשירות הלקוחות 1-700-...' },
  { key: 'may_mention', label: 'מה מותר להזכיר',        hint: 'למשל: מדיניות החזרה של 14 יום' },
  { key: 'avoid',       label: 'מה אסור לומר',          hint: 'למשל: לא להבטיח פיצוי או הנחה' },
]

// The AI reply profile: drafted from Google and the company's website, used by AI drafts only after the owner approves it.
export default function ReplyProfile({ store, supabase, onSaved }) {
  const [form, setForm]       = useState(store.reply_profile ?? { signature: '', contact: '', tone: 'friendly', may_mention: '', avoid: '' })
  const [busy, setBusy]       = useState(false)
  const [error, setError]     = useState(null)
  const sources = store.reply_profile?.sources ?? {}

  async function prepare() {
    setBusy(true); setError(null)
    const res = await fetch('/api/reply-profile', { method: 'POST' })
    const d = await res.json().catch(() => ({}))
    if (res.ok) { setForm(d.profile); onSaved({ reply_profile: d.profile, reply_profile_approved_at: null }) }
    else setError(d.error ?? 'שגיאה')
    setBusy(false)
  }

  async function approve() {
    setBusy(true); setError(null)
    const update = { reply_profile: { ...form, sources }, reply_profile_approved_at: new Date().toISOString() }
    const { error: err } = await supabase.from('stores').update(update).eq('id', store.id)
    if (err) setError(err.message)
    else onSaved(update)
    setBusy(false)
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-black text-slate-800">פרופיל תגובות AI</h3>
        <span className={`text-[11px] font-bold rounded-lg px-2 py-1 ${store.reply_profile_approved_at ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
          {store.reply_profile_approved_at ? 'מאושר' : 'ממתין לאישור'}
        </span>
      </div>
      <p className="text-xs text-slate-500">ה-AI משתמש רק במה שכתוב כאן, ורק אחרי שאישרתם.</p>

      {!store.reply_profile && (
        <button onClick={prepare} disabled={busy}
          className="text-sm font-bold rounded-xl border border-amber-300 text-amber-700 py-2.5 hover:bg-amber-50 disabled:opacity-50 transition">
          {busy ? 'מחפשים מידע על העסק... (עד דקה)' : 'הכינו לי פרופיל מ-Google ומהאתר'}
        </button>
      )}

      {FIELDS.map(f => (
        <label key={f.key} className="flex flex-col gap-1">
          <span className="text-xs font-bold text-slate-600 flex items-center gap-2">
            {f.label}
            {sources[f.key] && <span className="text-[10px] font-medium text-slate-400 bg-slate-50 rounded px-1.5 py-0.5">{sources[f.key]}</span>}
          </span>
          <textarea rows={2} value={form[f.key] ?? ''} placeholder={f.hint}
            onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
            className="text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none" />
        </label>
      ))}

      <label className="flex flex-col gap-1">
        <span className="text-xs font-bold text-slate-600">טון</span>
        <select value={form.tone ?? 'friendly'} onChange={e => setForm(p => ({ ...p, tone: e.target.value }))}
          className="text-sm px-3 py-2 rounded-xl border border-slate-200">
          <option value="friendly">חברי</option>
          <option value="formal">רשמי</option>
        </select>
      </label>

      {error && <p className="text-xs text-red-600">{error}</p>}
      <button onClick={approve} disabled={busy}
        className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition">
        {store.reply_profile_approved_at ? 'שמור שינויים' : 'אשר פרופיל'}
      </button>
    </div>
  )
}
