'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

// Every branch's QR code on one printable page (A4, 6 per page).
export default function BranchQRPrint() {
  const [codes, setCodes] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/locations', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => Promise.all((d.locations ?? []).map(async loc => {
        const url = `https://myreviewgate.com/${loc.slug}`
        return { id: loc.id, name: loc.name, url, svg: await QRCode.toString(url, { errorCorrectionLevel: 'M', margin: 1, type: 'svg' }) }
      })))
      .then(setCodes)
      .catch(() => setError('לא הצלחנו לטעון את הסניפים'))
  }, [])

  if (error) return <p className="p-10 text-center text-red-600">{error}</p>
  if (!codes) return <p className="p-10 text-center text-slate-400">טוען...</p>

  return (
    <div dir="rtl" className="min-h-screen bg-slate-100 print:bg-white">
      <div className="print:hidden sticky top-0 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
        <a href="/dashboard" className="text-sm text-slate-500 hover:underline">חזרה לדשבורד</a>
        <button onClick={() => window.print()} disabled={!codes.length}
          className="bg-amber-500 hover:bg-amber-400 text-white text-sm font-bold px-4 py-2 rounded-xl transition disabled:opacity-40">
          הדפס {codes.length} קודים
        </button>
      </div>
      {codes.length === 0 ? (
        <p className="p-10 text-center text-slate-400">אין סניפים עדיין</p>
      ) : (
        <div className="max-w-[210mm] mx-auto grid grid-cols-2 gap-6 p-6 print:p-0 print:gap-0">
          {codes.map(c => (
            <div key={c.id} className="bg-white rounded-2xl print:rounded-none border border-slate-200 print:border-dashed p-6 flex flex-col items-center gap-3 break-inside-avoid print:h-[99mm]">
              <p className="text-lg font-black text-slate-900 text-center">{c.name}</p>
              <div className="w-48 h-48" dangerouslySetInnerHTML={{ __html: c.svg }} />
              <p className="text-[10px] text-slate-400 font-mono" dir="ltr">{c.url.replace('https://', '')}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
