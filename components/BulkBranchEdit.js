'use client'

import { useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'

const DAYS = [
  ['SUNDAY', 'ראשון'], ['MONDAY', 'שני'], ['TUESDAY', 'שלישי'], ['WEDNESDAY', 'רביעי'],
  ['THURSDAY', 'חמישי'], ['FRIDAY', 'שישי'], ['SATURDAY', 'שבת'],
]
const WORKERS = 4

// Sets hours, holiday hours, phone or website on Google for many branches at once, with a result per branch.
export default function BulkBranchEdit({ locations, onClose, onPhoneSaved }) {
  const linked = locations.filter(l => l.google_location_name)
  const [picked, setPicked]   = useState(() => new Set(linked.map(l => l.id)))
  const [use, setUse]         = useState({ hours: false, special: false, phone: false, website: false })
  const [week, setWeek]       = useState(() => Object.fromEntries(DAYS.map(([d]) => [d, { open: d !== 'SATURDAY', from: '09:00', to: '18:00' }])))
  const [special, setSpecial] = useState([{ date: '', closed: true, from: '09:00', to: '14:00' }])
  const [phone, setPhone]     = useState('')
  const [website, setWebsite] = useState('')
  const [ask, setAsk]         = useState(null)
  const [results, setResults] = useState(null) // { [id]: { ok, error, warning } }
  const [running, setRunning] = useState(false)

  const input = {
    ...(use.hours && { hours: DAYS.filter(([d]) => week[d].open).map(([d]) => ({ day: d, open: week[d].from, close: week[d].to })) }),
    ...(use.special && { specialHours: special.filter(s => s.date).map(s => s.closed ? { date: s.date, closed: true } : { date: s.date, open: s.from, close: s.to }) }),
    ...(use.phone && { phone: phone.trim() }),
    ...(use.website && { website: website.trim() }),
  }
  // An empty week or an undated holiday row would wipe what Google has, so neither can be sent.
  const missing = (use.hours && !input.hours.length && 'סמנו לפחות יום פתוח אחד')
    || (use.special && (!special.length || special.some(x => !x.date)) && 'חסר תאריך בשעות המיוחדות')
  const ready = picked.size > 0 && Object.keys(input).length > 0 && !missing

  async function run() {
    const queue = linked.filter(l => picked.has(l.id))
    setResults({})
    setRunning(true)
    const worker = async () => {
      for (let loc = queue.shift(); loc; loc = queue.shift()) {
        let r
        try {
          const res = await fetch(`/api/locations/${loc.id}/google`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
          })
          const d = await res.json().catch(() => ({}))
          r = res.ok ? { ok: true, warning: d.warning } : { ok: false, error: d.error || `שגיאה ${res.status}` }
          if (res.ok && input.phone !== undefined) onPhoneSaved(loc.id, input.phone)
        } catch {
          r = { ok: false, error: 'אין חיבור לשרת' }
        }
        setResults(prev => ({ ...prev, [loc.id]: r }))
      }
    }
    await Promise.all(Array.from({ length: WORKERS }, worker))
    setRunning(false)
  }

  const toggle = id => setPicked(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })
  const done = results ? Object.values(results) : []
  const failed = done.filter(r => !r.ok).length

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col gap-5" dir="rtl">
      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
      <div className="flex items-center justify-between">
        <h3 className="font-black text-slate-800">עריכה מרוכזת ב-Google</h3>
        <button onClick={onClose} disabled={running} className="text-sm text-slate-400 hover:text-slate-600 disabled:opacity-40">סגור</button>
      </div>

      {/* Branches */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-bold text-slate-500">סניפים ({picked.size} נבחרו)</p>
          <button onClick={() => setPicked(picked.size === linked.length ? new Set() : new Set(linked.map(l => l.id)))}
            className="text-xs text-amber-600 font-bold hover:underline">
            {picked.size === linked.length ? 'נקה הכל' : 'בחר הכל'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {locations.map(l => {
            const r = results?.[l.id]
            return (
              <label key={l.id} title={l.google_location_name ? '' : 'לא מקושר למיקום ב-Google'}
                className={`text-xs rounded-full border px-3 py-1 flex items-center gap-1.5 ${l.google_location_name ? 'cursor-pointer border-slate-200' : 'opacity-40 border-dashed border-slate-300'}`}>
                <input type="checkbox" disabled={!l.google_location_name || running} checked={picked.has(l.id)} onChange={() => toggle(l.id)} />
                {l.name}
                {r && <span className={r.ok ? 'text-green-600' : 'text-red-600'}>{r.ok ? '✓' : '✕'}</span>}
              </label>
            )
          })}
        </div>
        {linked.length < locations.length && (
          <p className="text-[11px] text-slate-400 mt-1.5">{locations.length - linked.length} סניפים לא מקושרים למיקום ב-Google ולכן לא ניתנים לעדכון</p>
        )}
      </div>

      {/* Regular hours */}
      <Section on={use.hours} onToggle={v => setUse(u => ({ ...u, hours: v }))} title="שעות פתיחה" note="מחליף את כל שעות השבוע של הסניפים שנבחרו">
        <div className="flex flex-col gap-1.5">
          {DAYS.map(([d, label]) => (
            <div key={d} className="flex items-center gap-2 text-sm">
              <label className="w-20 flex items-center gap-1.5">
                <input type="checkbox" checked={week[d].open} onChange={e => setWeek(w => ({ ...w, [d]: { ...w[d], open: e.target.checked } }))} />
                {label}
              </label>
              {week[d].open ? (
                <>
                  <input type="time" value={week[d].from} onChange={e => setWeek(w => ({ ...w, [d]: { ...w[d], from: e.target.value } }))} className="border border-slate-200 rounded-lg px-2 py-1" />
                  <span className="text-slate-400">עד</span>
                  <input type="time" value={week[d].to} onChange={e => setWeek(w => ({ ...w, [d]: { ...w[d], to: e.target.value } }))} className="border border-slate-200 rounded-lg px-2 py-1" />
                </>
              ) : <span className="text-slate-400 text-xs">סגור</span>}
            </div>
          ))}
        </div>
      </Section>

      {/* Special hours */}
      <Section on={use.special} onToggle={v => setUse(u => ({ ...u, special: v }))} title="שעות מיוחדות (חגים)" note="מחליף את כל השעות המיוחדות של הסניפים שנבחרו">
        <div className="flex flex-col gap-1.5">
          {special.map((s, i) => {
            const set = f => setSpecial(list => list.map((x, j) => j === i ? { ...x, ...f } : x))
            return (
              <div key={i} className="flex items-center gap-2 text-sm flex-wrap">
                <input type="date" value={s.date} onChange={e => set({ date: e.target.value })} className="border border-slate-200 rounded-lg px-2 py-1" />
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={s.closed} onChange={e => set({ closed: e.target.checked })} /> סגור</label>
                {!s.closed && (
                  <>
                    <input type="time" value={s.from} onChange={e => set({ from: e.target.value })} className="border border-slate-200 rounded-lg px-2 py-1" />
                    <span className="text-slate-400">עד</span>
                    <input type="time" value={s.to} onChange={e => set({ to: e.target.value })} className="border border-slate-200 rounded-lg px-2 py-1" />
                  </>
                )}
                <button onClick={() => setSpecial(list => list.filter((_, j) => j !== i))} className="text-xs text-slate-400 hover:text-red-500">הסר</button>
              </div>
            )
          })}
          <button onClick={() => setSpecial(list => [...list, { date: '', closed: true, from: '09:00', to: '14:00' }])}
            className="self-start text-xs text-amber-600 font-bold hover:underline">+ תאריך</button>
        </div>
      </Section>

      <Section on={use.phone} onToggle={v => setUse(u => ({ ...u, phone: v }))} title="טלפון" note="אותו מספר לכל הסניפים שנבחרו">
        <input value={phone} onChange={e => setPhone(e.target.value)} dir="ltr" placeholder="03-1234567" className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm w-48" />
      </Section>

      <Section on={use.website} onToggle={v => setUse(u => ({ ...u, website: v }))} title="אתר">
        <input value={website} onChange={e => setWebsite(e.target.value)} dir="ltr" placeholder="https://" className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm w-72" />
      </Section>

      <div className="flex items-center gap-3 flex-wrap">
        <button disabled={!ready || running}
          onClick={() => setAsk({ text: `לעדכן ${picked.size} סניפים ב-Google? השינוי יופיע בפרופיל העסק של כל סניף.`, confirmLabel: 'עדכן', action: run })}
          className="bg-amber-500 hover:bg-amber-400 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition disabled:opacity-40">
          {running ? `מעדכן... ${done.length} / ${picked.size}` : `עדכן ${picked.size} סניפים ב-Google`}
        </button>
        {missing && <p className="text-xs text-red-600">{missing}</p>}
        {results && !running && (
          <p className={`text-sm font-bold ${failed ? 'text-red-600' : 'text-green-600'}`}>
            {failed ? `${done.length - failed} עודכנו, ${failed} נכשלו` : `כל ${done.length} הסניפים עודכנו`}
          </p>
        )}
      </div>

      {results && Object.entries(results).some(([, r]) => !r.ok || r.warning) && (
        <ul className="text-xs flex flex-col gap-1">
          {Object.entries(results).filter(([, r]) => !r.ok || r.warning).map(([id, r]) => (
            <li key={id} className={r.ok ? 'text-amber-700' : 'text-red-600'}>
              <b>{locations.find(l => l.id === id)?.name}:</b> {r.error || r.warning}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Section({ on, onToggle, title, note, children }) {
  return (
    <div className={`rounded-xl border p-3 ${on ? 'border-amber-300 bg-amber-50/40' : 'border-slate-100'}`}>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={on} onChange={e => onToggle(e.target.checked)} />
        <span className="text-sm font-bold text-slate-800">{title}</span>
        {note && <span className="text-[11px] text-slate-400">· {note}</span>}
      </label>
      {on && <div className="mt-3">{children}</div>}
    </div>
  )
}
