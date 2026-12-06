'use client'

import { useEffect, useState } from 'react'
import { toWhatsAppNumber } from '@/lib/whatsapp'

// The signed-in person's own opt-in for 1-3★ review alerts on WhatsApp.
export default function WhatsAppAlerts({ userId, supabase }) {
  const [form, setForm]   = useState(null)
  const [saved, setSaved] = useState(null)
  const [busy, setBusy]   = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase.from('profiles').select('phone, whatsapp_alerts').eq('id', userId).single()
      .then(({ data }) => {
        const f = { phone: data?.phone ?? '', whatsapp_alerts: !!data?.whatsapp_alerts }
        setForm(f); setSaved(f)
      })
  }, [userId, supabase])

  if (!form) return null
  const badPhone = form.whatsapp_alerts && !toWhatsAppNumber(form.phone)

  async function save() {
    setBusy(true); setError(null)
    const { error: err } = await supabase.from('profiles').update(form).eq('id', userId)
    if (err) setError(err.message)
    else setSaved(form)
    setBusy(false)
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col gap-4">
      <h3 className="font-black text-slate-800">התראות בוואטסאפ</h3>
      <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700">
        <input type="checkbox" checked={form.whatsapp_alerts} onChange={e => setForm(f => ({ ...f, whatsapp_alerts: e.target.checked }))} />
        קבלו התראות בוואטסאפ על ביקורות של 1-3 כוכבים, עם תגובה מוכנה לפרסום
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-bold text-slate-600">מספר וואטסאפ</span>
        <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} dir="ltr" placeholder="050-1234567"
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm w-48" />
      </label>
      {badPhone && <p className="text-xs text-red-600">מספר הטלפון לא תקין</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button onClick={save} disabled={busy || badPhone || JSON.stringify(form) === JSON.stringify(saved)}
        className="self-start bg-amber-500 hover:bg-amber-400 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition disabled:opacity-40">
        {busy ? 'שומר...' : 'שמור'}
      </button>
    </div>
  )
}
