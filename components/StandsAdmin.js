'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import ConfirmDialog from '@/components/ConfirmDialog'

const field = 'border border-slate-200 rounded-lg px-2.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-400'

const destination = (stand) =>
  stand.locations ? `${stand.locations.stores?.name} · ${stand.locations.name}` : stand.stores?.name

// Connects printed stands (/s/<code>) to a business or a branch. RLS lets only the super admin write.
export default function StandsAdmin({ stores }) {
  const supabase = createClientComponentClient()
  const [stands,     setStands]     = useState(null) // null until loaded, so a move is never saved unasked
  const [code,       setCode]       = useState('')
  const [storeId,    setStoreId]    = useState('')
  const [branches,   setBranches]   = useState(null)
  const [locationId, setLocationId] = useState('')
  const [msg,        setMsg]        = useState(null)
  const [ask,        setAsk]        = useState(null)
  const isChain = stores.find(s => s.id === storeId)?.type === 'chain'
  const padded = code.padStart(3, '0')

  // shortcut: Supabase returns at most 1000 rows, page this list before there are that many stands.
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('stands')
      .select('code, stores(name), locations(name, stores(name))')
      .order('code')
    if (error) setMsg({ ok: false, text: error.message })
    else setStands(data)
  }, [supabase])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    setBranches(null); setLocationId('')
    if (!isChain) return
    let stale = false
    fetch(`/api/admin/chain-locations?store_id=${storeId}`)
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(d => { if (!stale) setBranches(d.locations) })
      .catch(() => { if (!stale) setMsg({ ok: false, text: 'טעינת הסניפים נכשלה' }) })
    return () => { stale = true }
  }, [storeId, isChain])

  async function done(error, text) {
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text })
    if (!error) await load()
  }

  async function save() {
    const { error } = await supabase.from('stands').upsert({
      code: padded,
      store_id: locationId ? null : storeId,
      location_id: locationId || null,
    })
    if (!error) setCode('')
    await done(error, `מעמד ${padded} חובר`)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const current = stands?.find(s => s.code === padded)
    const from = current && destination(current)
    if (from) setAsk({ text: `מעמד ${padded} מחובר כרגע ל־${from}. להעביר?`, confirmLabel: 'העבר', action: save })
    else save()
  }

  function disconnect(standCode) {
    setAsk({
      text: `לנתק את מעמד ${standCode}?`,
      confirmLabel: 'נתק',
      action: async () => {
        const { error } = await supabase.from('stands').delete().eq('code', standCode)
        await done(error, `מעמד ${standCode} נותק`)
      },
    })
  }

  return (
    <section className="animate-fadeIn flex flex-col gap-4">
      <h2 className="text-lg font-black text-slate-900">מעמדים</h2>

      <form onSubmit={handleSubmit} className="card p-5 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-bold text-slate-600">
          מספר מעמד
          <input value={code} required inputMode="numeric" maxLength={6} dir="ltr" placeholder="007"
            onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
            className={`${field} w-24 font-mono`} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-slate-600">
          עסק
          <select value={storeId} required onChange={e => { setStoreId(e.target.value); setMsg(null) }} className={field}>
            <option value="">בחרו עסק</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        {isChain && (
          <label className="flex flex-col gap-1 text-xs font-bold text-slate-600">
            סניף
            <select value={locationId} onChange={e => setLocationId(e.target.value)} className={field}>
              <option value="">דף הרשת הראשי</option>
              {branches?.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        )}
        <button type="submit" disabled={!stands || (isChain && !branches)} className="btn-primary text-sm px-4 py-2 disabled:opacity-50">
          חבר
        </button>
        {msg && <p role="status" className={`w-full text-xs font-bold ${msg.ok ? 'text-emerald-600' : 'text-red-500'}`}>{msg.text}</p>}
      </form>

      {!stands ? null : stands.length === 0 ? (
        <p className="card p-8 text-center text-sm text-slate-400">אין מעמדים מחוברים עדיין</p>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {stands.map(s => (
            <li key={s.code} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{destination(s) ?? 'לא מחובר'}</p>
                <p className="text-xs font-mono text-slate-400 text-right" dir="ltr">myreviewgate.com/s/{s.code}</p>
              </div>
              <button onClick={() => disconnect(s.code)}
                className="text-xs font-bold px-3 py-1.5 border border-slate-200 text-slate-500 rounded-lg hover:bg-red-50 hover:text-red-500 transition flex-shrink-0">
                נתק
              </button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
    </section>
  )
}
