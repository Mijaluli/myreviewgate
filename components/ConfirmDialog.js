'use client'

// A small in-page confirm, used instead of the browser's confirm().
export default function ConfirmDialog({ ask, onClose }) {
  if (!ask) return null
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" dir="rtl" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
        <p className="text-sm font-bold text-slate-800">{ask.text}</p>
        <div className="flex gap-2 justify-start">
          <button autoFocus onClick={() => { onClose(); ask.action() }}
            className="text-sm font-bold px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-500 transition">
            {ask.confirmLabel}
          </button>
          <button onClick={onClose}
            className="text-sm font-bold px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition">
            ביטול
          </button>
        </div>
      </div>
    </div>
  )
}
