'use client'

import QRCode from 'qrcode'

const OPTS = { errorCorrectionLevel: 'M', margin: 2 }

// Downloads the QR code of a review-page link, as PNG (print shops, Canva) or SVG (any size).
export default function QRDownload({ url, fileName, className = '' }) {
  async function download(type) {
    const href = type === 'png'
      ? await QRCode.toDataURL(url, { ...OPTS, width: 1024 })
      : URL.createObjectURL(new Blob([await QRCode.toString(url, { ...OPTS, type: 'svg' })], { type: 'image/svg+xml' }))
    const a = document.createElement('a')
    a.href = href
    a.download = `${fileName}.${type}`
    a.click()
    if (type === 'svg') URL.revokeObjectURL(href)
  }

  return (
    <span className={`flex items-center gap-1 flex-shrink-0 ${className}`}>
      <span className="text-[10px] font-bold">QR</span>
      {['png', 'svg'].map(t => (
        <button key={t} onClick={() => download(t)} title={`הורד QR כ-${t.toUpperCase()}`}
          className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border border-amber-300 hover:bg-white/60 transition">
          {t}
        </button>
      ))}
    </span>
  )
}
