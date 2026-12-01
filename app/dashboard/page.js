'use client'

import { useEffect, useRef, useState, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import {
  LogOut, Edit2, Copy, Check, ExternalLink, RefreshCw, Store,
  Clock, Star, BarChart2, Settings, Home, ChevronRight, AlertCircle,
  MapPin, Plus, Trash2, X, Mail, Send,
} from 'lucide-react'
import StoreForm from '@/components/StoreForm'
import ReplyProfile from '@/components/ReplyProfile'
import Logo from '@/components/Logo'
import Image from 'next/image'

// Instagram connect UI is built but hidden until the Meta App is approved/configured (META_APP_ID/SECRET).
const INSTAGRAM_ENABLED = false

/* ── helpers ─────────────────────────────────────── */
const ev     = (arr, type) => arr.filter(e => e.event_type === type).length

function monthlyData(eventsArr, types, rangeDays = 30) {
  const days = Array.from({length:rangeDays}, (_,i) => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-(rangeDays-1)+i); return d })
  return days.map(day => {
    const next = new Date(day); next.setDate(next.getDate()+1)
    const counts = {}
    types.forEach(t => {
      counts[t] = eventsArr.filter(e => e.event_type===t && new Date(e.created_at)>=day && new Date(e.created_at)<next).length
    })
    return { label: day.toLocaleDateString('he-IL',{day:'numeric',month:'numeric'}), ...counts }
  })
}

function thisMonth(arr) {
  const d = new Date(); d.setDate(1); d.setHours(0,0,0,0)
  return arr.filter(f => new Date(f.created_at) >= d).length
}

/* ── CSV export (opens natively in Excel) ─────────── */
function reviewsToCSV(rows) {
  const headers = ['תאריך', 'מקור', 'דירוג', 'שם/אימייל', 'טלפון', 'הערה', 'תגובת בעל העסק']
  const cell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`
  const lines = [headers.map(cell).join(',')]
  rows.forEach(r => {
    lines.push([
      new Date(r.published_at || r.created_at).toLocaleDateString('he-IL'),
      r.source === 'google' ? 'Google' : 'פרטי',
      r.rating ?? '',
      r.author_name || r.customer_email || r.customer_name || '',
      r.customer_phone || '',
      r.comment || r.feedback || '',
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

/* ── Scan Outcome Chart (SVG stacked bars) ──────────
   Each bar = scans that day. Segments show what happened after the
   scan: routed to Google, sent private feedback, or no action taken.
   This reframes the panel around the funnel instead of 3 crossing
   lines that were hard to read together. ── */
const FUNNEL_COLORS = { google: '#4285F4', private: '#10b981', none: '#e2e8f0' }

function ReviewsOverviewChart({ data }) {
  const W = 500, H = 140, padL = 28, padR = 8, padT = 12, padB = 24
  const chartW = W - padL - padR
  const chartH = H - padT - padB
  // Total is at least scans, but never lets a click outnumber its own scan count
  // hide the click — some stores' scan tracking undercounts, and the clicks are the
  // ground truth for "something happened that day".
  const dayTotal = d => Math.max(d.view || 0, (d.click_google || 0) + (d.click_private || 0))
  const maxVal = Math.max(...data.map(dayTotal), 1)
  const n = data.length
  const slot = chartW / n
  const barW = Math.max(slot * 0.55, 1.5)

  const labelInterval = Math.ceil(n / 6)
  const gridLines = [0, 0.25, 0.5, 0.75, 1]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{overflow:'visible'}}>
      {/* Grid lines */}
      {gridLines.map(pct => {
        const y = padT + (1 - pct) * chartH
        return (
          <g key={pct}>
            <line x1={padL} x2={W - padR} y1={y} y2={y}
              stroke="#f1f5f9" strokeWidth="1"/>
            {pct > 0 && (
              <text x={padL - 4} y={y + 3.5} textAnchor="end"
                fontSize="7" fill="#94a3b8">
                {Math.round(pct * maxVal)}
              </text>
            )}
          </g>
        )
      })}

      {/* Stacked bars: google → private → no action, per day */}
      {data.map((d, i) => {
        const google  = d.click_google || 0
        const priv    = d.click_private || 0
        const total   = dayTotal(d)
        const none    = Math.max(total - google - priv, 0)
        const x = padL + i * slot + (slot - barW) / 2
        const scale = v => (v / maxVal) * chartH

        let yCursor = padT + chartH
        const segments = [
          { key:'google',  value: google, color: FUNNEL_COLORS.google },
          { key:'private', value: priv,   color: FUNNEL_COLORS.private },
          { key:'none',    value: none,   color: FUNNEL_COLORS.none },
        ].map(seg => {
          const h = scale(seg.value)
          yCursor -= h
          return { ...seg, y: yCursor, h }
        })

        return (
          <g key={i}>
            <title>{`${d.label} — ${total} סריקות · ${google} לגוגל · ${priv} פידבק פרטי`}</title>
            {segments.map(seg => seg.h > 0 && (
              <rect key={seg.key} x={x} y={seg.y} width={barW} height={seg.h}
                fill={seg.color} rx="1"/>
            ))}
          </g>
        )
      })}

      {/* X labels */}
      {data.map((d, i) => {
        if (i % labelInterval !== 0 && i !== n - 1) return null
        const x = padL + i * slot + slot / 2
        return (
          <text key={i} x={x} y={H - 4} textAnchor="middle"
            fontSize="7" fill="#94a3b8">
            {d.label}
          </text>
        )
      })}

      {/* Baseline */}
      <line x1={padL} x2={W - padR} y1={padT + chartH} y2={padT + chartH}
        stroke="#e2e8f0" strokeWidth="1"/>
    </svg>
  )
}

/* ── Donut Chart (SVG) ──────────────────────────── */
function DonutChart({ segments }) {
  const total = segments.reduce((s, g) => s + g.value, 0) || 1
  const R = 40, cx = 50, cy = 50, stroke = 16
  const circ = 2 * Math.PI * R
  let offset = 0
  return (
    <svg viewBox="0 0 100 100" className="w-28 h-28 mx-auto">
      {total === 0
        ? <circle cx={cx} cy={cy} r={R} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        : segments.map((seg, i) => {
            const pct = seg.value / total
            const dash = pct * circ
            const el = (
              <circle key={i} cx={cx} cy={cy} r={R} fill="none"
                stroke={seg.color} strokeWidth={stroke}
                strokeDasharray={`${dash} ${circ - dash}`}
                strokeDashoffset={-(offset * circ)}
                transform="rotate(-90 50 50)"
                strokeLinecap="butt"
              />
            )
            offset += pct
            return el
          })
      }
    </svg>
  )
}

/* ── Pending / Suspended screens ─────────────────── */
function PendingScreen({ store, onLogout }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-6 p-6" dir="rtl">
      <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center">
        <Clock size={36} className="text-amber-500" />
      </div>
      <h2 className="text-2xl font-black text-slate-900">ממתין לאישור</h2>
      <p className="text-slate-500 text-sm text-center">
        בקשת ההצטרפות של <strong>{store?.name}</strong> נמצאת בבדיקה.<br />בממוצע עד 24 שעות.
      </p>
      <button onClick={onLogout} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition">
        <LogOut size={14} /> התנתק
      </button>
    </div>
  )
}

/* ── Sidebar ─────────────────────────────────────── */
function Sidebar({ active, setActive, onLogout, isChain }) {
  const nav = [
    { id: 'overview',    label: 'דשבורד',      icon: Home },
    ...(isChain ? [{ id: 'locations', label: 'סניפים', icon: MapPin }] : []),
    { id: 'all_reviews', label: 'כל הביקורות', icon: Star },
    { id: 'support',     label: 'צור קשר',      icon: Mail },
    { id: 'settings',    label: 'הגדרות',       icon: Settings },
  ]
  return (
    <aside className="w-52 shrink-0 bg-slate-900 h-screen sticky top-0 flex flex-col py-6 px-3 gap-1 overflow-y-auto" dir="rtl">
      <div className="px-2 mb-6">
        <Logo size="sm" theme="dark" />
      </div>
      {nav.map(({ id, label, icon: Icon }) => (
        <button key={id} onClick={() => setActive(id)}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all w-full text-right ${
            active === id
              ? 'bg-amber-500 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-white/10'
          }`}>
          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${active === id ? 'bg-white' : 'bg-slate-600'}`} />
          {label}
        </button>
      ))}
      <div className="mt-auto">
        <button onClick={onLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-white hover:bg-white/10 transition-all w-full text-right">
          <LogOut size={15} /> התנתק
        </button>
      </div>
    </aside>
  )
}

/* ── Main Dashboard ──────────────────────────────── */
function DashboardPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClientComponentClient()

  const [user,             setUser]             = useState(null)
  const [store,            setStore]            = useState(null)
  const [feedback,         setFeedback]         = useState([])
  const [events,           setEvents]           = useState([])
  const [chartRangeDays,   setChartRangeDays]   = useState(30)
  const [googleReviews,    setGoogleReviews]    = useState([])
  const [googleConnected,  setGoogleConnected]  = useState(false)
  const [googleSyncing,    setGoogleSyncing]    = useState(false)
  const [googleRating,     setGoogleRating]     = useState(null)
  const [googleTotal,      setGoogleTotal]      = useState(null)
  const [googleSyncMsg,    setGoogleSyncMsg]    = useState(null)
  const [instagramConnected, setInstagramConnected] = useState(false)
  const [instagramUsername,  setInstagramUsername]  = useState(null)
  const [instagramFollowers, setInstagramFollowers] = useState(null)
  const [instagramSyncing,   setInstagramSyncing]   = useState(false)
  const [instagramBanner,    setInstagramBanner]    = useState(null) // 'connected' | 'error'
  const [showForm,         setShowForm]         = useState(false)
  const [loading,          setLoading]          = useState(true)
  const [activeTab,        setActiveTab]        = useState('overview')
  const [copied,           setCopied]           = useState(false)
  const [googleBanner,     setGoogleBanner]     = useState(null) // 'connected' | 'error'
  const [locations,        setLocations]        = useState([])
  const [chainInfo,        setChainInfo]        = useState(null)
  const [onlyUnanswered,   setOnlyUnanswered]   = useState(false)
  const [googleLocations,  setGoogleLocations]  = useState(null) // the Google account's locations, for linking branches
  const [selectedLocation, setSelectedLocation] = useState(null) // null = all chain
  const [showAddLocation,  setShowAddLocation]  = useState(false)
  const [locationForm,     setLocationForm]     = useState({ name: '', suffix: '', address: '', google_review_url: '' })
  const [locationSaving,   setLocationSaving]   = useState(false)
  const [locationMsg,      setLocationMsg]      = useState(null)
  const [replyOpenId,      setReplyOpenId]      = useState(null)
  const replyOpenRef = useRef(null)
  useEffect(() => { replyOpenRef.current = replyOpenId }, [replyOpenId])
  const [replyDraft,       setReplyDraft]       = useState('')
  const [replySaving,      setReplySaving]      = useState(false)
  const [supportForm,      setSupportForm]      = useState({ category: 'טכני', message: '' })
  const [supportSending,   setSupportSending]   = useState(false)
  const [supportSent,      setSupportSent]      = useState(false)
  const [supportError,     setSupportError]     = useState(null)
  useEffect(() => {
    if (searchParams.get('google_connected') === '1') {
      setGoogleBanner('connected')
      setTimeout(() => setGoogleBanner(null), 5000)
      window.history.replaceState({}, '', '/dashboard')
      const firstSync = searchParams.get('sync') === '1' ? fetch('/api/google/oauth-sync', { method: 'POST' }) : Promise.resolve()
      fetch('/api/reply-profile', { method: 'POST' }).then(r => r.ok ? r.json() : null)
        .then(d => d && setStore(s => s ? { ...s, reply_profile: d.profile } : s)).catch(() => {})
      firstSync.catch(() => {}).then(() => fetch('/api/google/reviews', { cache: 'no-store' })).then(r => r.json()).then(d => {
        setGoogleConnected(d.connected ?? false)
        setGoogleReviews(d.reviews ?? [])
        setGoogleRating(d.google_rating ?? null)
        setGoogleTotal(d.google_review_count ?? null)
      }).catch(() => {})
    }
    if (searchParams.get('google_error')) {
      setGoogleBanner('error')
      setTimeout(() => setGoogleBanner(null), 5000)
      window.history.replaceState({}, '', '/dashboard')
    }
    if (searchParams.get('instagram_connected') === '1') {
      setInstagramBanner('connected')
      setTimeout(() => setInstagramBanner(null), 5000)
      window.history.replaceState({}, '', '/dashboard')
      fetch('/api/instagram/sync', { method: 'POST' })
        .then(r => r.json())
        .then(() => fetch('/api/instagram/sync', { cache: 'no-store' }).then(r => r.json()))
        .then(d => {
          setInstagramConnected(d.connected ?? false)
          setInstagramUsername(d.username ?? null)
          setInstagramFollowers(d.followers_count ?? null)
        })
        .catch(() => {})
    }
    if (searchParams.get('instagram_error')) {
      setInstagramBanner('error')
      setTimeout(() => setInstagramBanner(null), 5000)
      window.history.replaceState({}, '', '/dashboard')
    }
  }, [searchParams])

  const [isBranchManager, setIsBranchManager] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return }
      const { data: profile } = await supabase.from('profiles').select('role, location_id').eq('id', session.user.id).single()
      if (profile?.role === 'super_admin') { router.replace('/admin'); return }
      if (profile?.role === 'branch_manager' && profile?.location_id) {
        setIsBranchManager(true)
      }
      setUser({ ...session.user, _location_id: profile?.location_id ?? null })
    })
  }, [router, supabase])

  const fetchData = useCallback(async () => {
    if (!user) return

    // Branch manager — load location data directly (no store)
    if (user._location_id) {
      const { createClient: createSvc } = await import('@supabase/supabase-js').catch(() => ({}))
      // Use public client — RLS will allow reading their own location
      const { data: loc } = await supabase
        .from('locations')
        .select('*, stores(id, name, logo_url, google_review_url, custom_links, status, type, slug)')
        .eq('id', user._location_id)
        .single()

      if (loc) {
        const parentStore = loc.stores
        // Build a synthetic store object so the rest of the UI works
        setStore({
          ...parentStore,
          _is_branch_manager: true,
        })
        setSelectedLocation(loc)
        setLocations([loc])

        const [{ data: fbData }, { data: evData }] = await Promise.all([
          supabase.from('feedback').select('*').eq('location_id', loc.id).order('created_at', { ascending: false }),
          supabase.from('analytics_events').select('*').eq('location_id', loc.id).order('created_at', { ascending: false }),
        ])
        setFeedback(fbData ?? [])
        setEvents(evData ?? [])
        const gr = await fetch('/api/google/reviews', { cache: 'no-store' }).then(r => r.json()).catch(() => ({}))
        setGoogleConnected(gr.connected ?? false)
        setGoogleReviews(gr.reviews ?? [])
      }
      return
    }

    const { data: storeData } = await supabase.from('stores').select('*').eq('user_id', user.id).single()
    setStore(storeData ?? null)
    if (storeData?.status === 'approved') {
      const [{ data: fbData }, { data: evData }] = await Promise.all([
        supabase.from('feedback').select('*').eq('store_id', storeData.id).order('created_at', { ascending: false }),
        supabase.from('analytics_events').select('*').eq('store_id', storeData.id).order('created_at', { ascending: false }),
      ])
      setFeedback(fbData ?? [])
      setEvents(evData ?? [])

      fetch('/api/google/reviews', { cache: 'no-store' })
        .then(r => r.json())
        .then(d => {
          setGoogleConnected(d.connected ?? false)
          setGoogleReviews(d.reviews ?? [])
          setGoogleRating(d.google_rating ?? null)
          setGoogleTotal(d.google_review_count ?? null)
        })
        .catch(() => {})

      fetch('/api/instagram/sync', { cache: 'no-store' })
        .then(r => r.json())
        .then(d => {
          setInstagramConnected(d.connected ?? false)
          setInstagramUsername(d.username ?? null)
          setInstagramFollowers(d.followers_count ?? null)
        })
        .catch(() => {})

      fetch('/api/locations', { cache: 'no-store' })
        .then(r => r.json())
        .then(d => { setLocations(d.locations ?? []); setChainInfo(d.chain ?? null) })
        .catch(() => {})

      if (storeData.type === 'chain') fetch('/api/google/locations', { cache: 'no-store' })
        .then(r => r.json())
        .then(d => setGoogleLocations(d.locations ?? null))
        .catch(() => {})
    }
  }, [user, supabase])

  useEffect(() => { if (user) fetchData().finally(() => setLoading(false)) }, [user, fetchData])

  async function handleSaveStore(form) {
    const { error } = await supabase.from('stores').update({ ...form }).eq('id', store.id)
    if (error) throw error
    setShowForm(false)
    await fetchData()
  }
  async function handleLogout() { await supabase.auth.signOut(); window.location.href = '/login' }

  async function handleSupportSubmit(e) {
    e.preventDefault()
    setSupportSending(true)
    setSupportError(null)
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(supportForm),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setSupportSent(true)
      setSupportForm({ category: 'טכני', message: '' })
    } catch (err) {
      setSupportError(err.message || 'שגיאה בשליחה, נסה שוב')
    } finally {
      setSupportSending(false)
    }
  }

  async function syncInstagram() {
    if (instagramSyncing) return
    setInstagramSyncing(true)
    try {
      const d = await fetch('/api/instagram/sync', { method: 'POST' }).then(r => r.json())
      if (d.followers_count !== undefined) {
        setInstagramFollowers(d.followers_count)
        setInstagramUsername(d.username ?? instagramUsername)
      }
    } finally {
      setInstagramSyncing(false)
    }
  }
  async function disconnectInstagram() {
    if (!confirm('להתנתק מ-Instagram?')) return
    await fetch('/api/instagram/disconnect', { method: 'POST' })
    setInstagramConnected(false)
    setInstagramUsername(null)
    setInstagramFollowers(null)
  }
  async function handleAddLocation(e) {
    e.preventDefault()
    setLocationSaving(true)
    setLocationMsg(null)
    try {
      const res = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(locationForm),  // suffix, name, address, google_review_url
      })
      const d = await res.json()
      if (!res.ok) { setLocationMsg({ ok: false, text: d.error ?? 'שגיאה' }); return }
      setLocations(prev => [...prev, d.location])
      setChainInfo(prev => prev ? { ...prev, used: prev.used + 1 } : prev)
      setShowAddLocation(false)
      setLocationForm({ name: '', suffix: '', address: '', google_review_url: '' })
    } finally {
      setLocationSaving(false)
    }
  }

  async function handleUpdateLocation(id, fields) {
    const res = await fetch(`/api/locations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    })
    if (res.ok) setLocations(prev => prev.map(l => l.id === id ? { ...l, ...fields } : l))
  }

  async function handleDeleteLocation(id) {
    if (!confirm('למחוק סניף זה?')) return
    await fetch(`/api/locations/${id}`, { method: 'DELETE' })
    setLocations(prev => prev.filter(l => l.id !== id))
  }

  async function handleSuggestReply(r, { keepTyped = false } = {}) {
    setReplySaving(true)
    try {
      const res = await fetch('/api/reviews/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: r.source, id: r.id }),
      })
      const d = await res.json()
      // The box may have moved to another review, or the user started typing, while the AI was writing.
      if (res.ok && replyOpenRef.current === r.id) setReplyDraft(prev => keepTyped && prev.trim() ? prev : d.draft)
      else alert(`שגיאה: ${d.error}`)
    } finally {
      setReplySaving(false)
    }
  }

  async function handleSendReply(r) {
    if (!replyDraft.trim() || replySaving) return
    setReplySaving(true)
    try {
      const url = r.source === 'google' ? `/api/google/reviews/${r.id}/reply` : `/api/feedback/${r.id}/reply`
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply: replyDraft.trim() }),
      })
      if (res.ok) {
        const patch = f => f.id === r.id
          ? { ...f, owner_reply: replyDraft.trim(), owner_reply_at: new Date().toISOString() }
          : f
        if (r.source === 'google') setGoogleReviews(prev => prev.map(patch))
        else setFeedback(prev => prev.map(patch))
        setReplyOpenId(null)
        setReplyDraft('')
      } else {
        const { error } = await res.json()
        alert(`שגיאה: ${error}`)
      }
    } finally {
      setReplySaving(false)
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(`https://myreviewgate.com/${store?.slug}`)
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <RefreshCw size={22} className="animate-spin text-amber-500" />
    </div>
  )
  if (!store || store.status === 'pending' || store.status === 'rejected') return <PendingScreen store={store} onLogout={handleLogout} />
  if (store.status === 'suspended') return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 p-6" dir="rtl">
      <div className="text-4xl">🚫</div>
      <h2 className="text-xl font-black text-slate-900">החשבון מושעה</h2>
      <p className="text-slate-500 text-sm text-center">{store.blocked_reason || 'צור קשר עם התמיכה.'}</p>
      <button onClick={handleLogout} className="text-sm text-slate-500 underline">התנתק</button>
    </div>
  )

  /* ── filter by date range ── */
  const rangeStart = (() => {
    if (chartRangeDays === 'all') return new Date(0)
    const d = new Date(); d.setHours(0,0,0,0)
    d.setDate(d.getDate() - (chartRangeDays - 1))
    return d
  })()
  const inRange = (item) => new Date(item.created_at) >= rangeStart

  /* ── filter by selected location (for chains) ── */
  const isChain = store?.type === 'chain'
  const displayFeedback = (isChain && selectedLocation
    ? feedback.filter(f => f.location_id === selectedLocation.id)
    : feedback).filter(inRange)
  const displayEvents = (isChain && selectedLocation
    ? events.filter(e => e.location_id === selectedLocation.id)
    : events).filter(inRange)
  const displayNfcScans = isChain && selectedLocation
    ? (selectedLocation.nfc_scans ?? 0)
    : (store?.nfc_scans ?? 0)
  // google_reviews rows carry their own location_id, so a selected branch can be
  // filtered client-side even though the store-wide googleTotal/googleRating
  // (from Google's API) can't be split per branch.
  const displayGoogleReviews = (isChain && selectedLocation
    ? googleReviews.filter(r => r.location_id === selectedLocation.id)
    : googleReviews).filter(r => new Date(r.published_at || r.synced_at) >= rangeStart)
  const displayGoogleTotal = isChain && selectedLocation
    ? displayGoogleReviews.length
    : (googleTotal ?? 0)
  const displayGoogleRating = isChain && selectedLocation
    ? (displayGoogleReviews.length
        ? displayGoogleReviews.reduce((s,r) => s + (r.rating||0), 0) / displayGoogleReviews.length
        : null)
    : (googleRating ? Number(googleRating) : null)

  /* ── computed data ── */
  const avgRating      = displayFeedback.length ? (displayFeedback.reduce((s,f) => s + (f.rating||0), 0) / displayFeedback.length).toFixed(1) : '—'
  const avgRatingNum   = displayFeedback.length ? displayFeedback.reduce((s,f) => s + (f.rating||0), 0) / displayFeedback.length : 0
  const totalScans     = ev(displayEvents, 'view')
  const googleClicks   = ev(displayEvents, 'click_google')
  const privateClicks  = ev(displayEvents, 'click_private')
  const customClicks   = ev(displayEvents, 'click_custom')
  const newThisMonth   = thisMonth(displayFeedback)
  const responseRate   = totalScans > 0 ? Math.round(((googleClicks + privateClicks + customClicks) / totalScans) * 100) : 0

  const chartData = monthlyData(displayEvents, ['view','click_google','click_private'], chartRangeDays === 'all' ? 180 : chartRangeDays)
  const chartLegend = [
    { key:'google',  color: FUNNEL_COLORS.google,  label:'הופנו לגוגל' },
    { key:'private', color: FUNNEL_COLORS.private, label:'פידבק פרטי' },
    { key:'none',    color: FUNNEL_COLORS.none,    label:'ללא פעולה' },
  ]
  const chartTotals = chartData.reduce((acc, d) => ({
    scans:   acc.scans   + (d.view || 0),
    google:  acc.google  + (d.click_google || 0),
    private: acc.private + (d.click_private || 0),
  }), { scans:0, google:0, private:0 })

  const donutData = [
    { label:'Google',   value: googleClicks,  color: FUNNEL_COLORS.google },
    { label:'פרטי',     value: privateClicks, color: FUNNEL_COLORS.private },
    { label:'קישורים',  value: customClicks,  color:'#6366f1' },
    { label:'WhatsApp', value: ev(displayEvents,'click_whatsapp'), color:'#25D366' },
  ].filter(s => s.value > 0)

  const today = new Date().toLocaleDateString('he-IL', { year:'numeric', month:'long', day:'numeric' })
  const dateRange = (() => {
    const now = new Date()
    if (chartRangeDays === 'all') return 'כל הזמן'
    if (chartRangeDays === 1) return now.toLocaleDateString('he-IL',{day:'numeric',month:'short',year:'numeric'})
    const start = new Date(now); start.setDate(start.getDate() - (chartRangeDays - 1))
    return `${start.toLocaleDateString('he-IL',{day:'numeric',month:'short'})} – ${now.toLocaleDateString('he-IL',{day:'numeric',month:'short',year:'numeric'})}`
  })()

  return (
    <div className="flex min-h-screen bg-slate-50" dir="ltr">

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top bar */}
        <header className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between" dir="rtl">
          <div>
            <h1 className="text-lg font-black text-slate-900">
              {activeTab === 'overview' ? 'דשבורד' : activeTab === 'locations' ? 'סניפים' : activeTab === 'all_reviews' ? 'כל הביקורות' : activeTab === 'support' ? 'צור קשר' : 'הגדרות'}
            </h1>
            <p className="text-xs text-slate-400">{today}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                {store.logo_url
                  ? <Image src={store.logo_url} alt="" width={24} height={24} className="object-cover w-full h-full" />
                  : <Store size={12} className="text-amber-500" />}
              </div>
              <span className="text-sm font-semibold text-slate-700">{store.name}</span>
            </div>
            <button onClick={() => setActiveTab('settings')}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-white text-sm font-semibold px-4 py-2 rounded-xl transition shadow-sm">
              <Edit2 size={13} /> ערוך עסק
            </button>
          </div>
        </header>

        {/* Branch selector — chains only, not for branch managers */}
        {isChain && locations.length > 0 && !isBranchManager && (
          <div className="bg-white border-b border-slate-100 px-6 py-2.5 flex items-center gap-2 overflow-x-auto" dir="rtl">
            <span className="text-[11px] font-bold text-slate-400 flex-shrink-0">סניף:</span>
            <button
              onClick={() => setSelectedLocation(null)}
              className={`flex-shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                !selectedLocation ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}>
              כל הרשת
            </button>
            {locations.map(loc => (
              <button key={loc.id}
                onClick={() => setSelectedLocation(loc)}
                className={`flex-shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl transition whitespace-nowrap ${
                  selectedLocation?.id === loc.id ? 'bg-amber-500 text-white' : 'text-slate-500 hover:bg-slate-100'
                }`}>
                {loc.name}
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6 pb-24 md:pb-6" dir="rtl">

          {/* Google connection banner */}
          {googleBanner === 'connected' && (
            <div className="mb-4 flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3.5 text-emerald-800 text-sm font-semibold">
              <Check size={16} className="text-emerald-600 flex-shrink-0" />
              חשבון Google Business חובר בהצלחה! הביקורות נמשכות...
            </div>
          )}
          {!isBranchManager && store?.reply_profile && !store.reply_profile_approved_at && (
            <button onClick={() => setActiveTab('settings')}
              className="mb-4 w-full text-right flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3.5 text-amber-800 text-sm font-semibold hover:bg-amber-100 transition">
              <AlertCircle size={16} className="text-amber-600 flex-shrink-0" />
              הכנו לכם פרופיל תגובות ל-AI, בדקו ואשרו (2 דקות)
            </button>
          )}
          {googleBanner === 'error' && (
            <div className="mb-4 flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl px-5 py-3.5 text-red-800 text-sm font-semibold">
              <AlertCircle size={16} className="text-red-600 flex-shrink-0" />
              אירעה שגיאה בחיבור Google. נסה שוב.
            </div>
          )}

          {/* Instagram connection banner */}
          {INSTAGRAM_ENABLED && instagramBanner === 'connected' && (
            <div className="mb-4 flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3.5 text-emerald-800 text-sm font-semibold">
              <Check size={16} className="text-emerald-600 flex-shrink-0" />
              חשבון Instagram חובר בהצלחה!
            </div>
          )}
          {INSTAGRAM_ENABLED && instagramBanner === 'error' && (
            <div className="mb-4 flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl px-5 py-3.5 text-red-800 text-sm font-semibold">
              <AlertCircle size={16} className="text-red-600 flex-shrink-0" />
              אירעה שגיאה בחיבור Instagram. ודא שיש לך חשבון Instagram Business מחובר לעמוד פייסבוק עסקי, ונסה שוב.
            </div>
          )}

          {/* ── OVERVIEW ── */}
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-5 max-w-5xl">

              {/* Google connect banner */}
              {!googleConnected && (
                <div className="bg-white border border-blue-100 rounded-2xl px-5 py-5">
                  <div className="flex items-center gap-3 mb-4">
                    <svg viewBox="0 0 24 24" width="22" height="22" className="flex-shrink-0">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <div>
                      <p className="text-sm font-bold text-slate-800">חבר את הביקורות שלך מ-Google</p>
                      <p className="text-xs text-slate-400">התחבר עם חשבון Google שלך כדי לראות את כל הביקורות</p>
                    </div>
                  </div>
                  <a href="/api/google/auth"
                    className="flex items-center justify-center gap-3 w-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-xl px-4 py-2.5 transition font-semibold text-sm text-slate-700 shadow-sm">
                    <svg viewBox="0 0 24 24" width="18" height="18" className="flex-shrink-0">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    המשך עם Google
                  </a>
                </div>
              )}
              {googleConnected && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <svg viewBox="0 0 24 24" width="18" height="18" className="flex-shrink-0">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <p className="text-sm font-semibold text-emerald-800 flex-1">Google Business מחובר ✓</p>
                    <span className="text-xs text-emerald-600 hidden sm:block">מתעדכן אוטומטית כל יום</span>
                    <button
                      onClick={async () => {
                        setGoogleSyncing(true)
                        setGoogleSyncMsg(null)
                        try {
                          const s = await fetch('/api/google/oauth-sync', { method: 'POST' })
                          if (!s.ok) setGoogleSyncMsg(await s.json().catch(() => ({})))
                          const d = await fetch('/api/google/reviews', { cache: 'no-store' }).then(r => r.json())
                          setGoogleReviews(d.reviews ?? [])
                          setGoogleRating(d.google_rating ?? null)
                          setGoogleTotal(d.google_review_count ?? null)
                        } finally {
                          setGoogleSyncing(false)
                        }
                      }}
                      disabled={googleSyncing}
                      className="text-xs text-emerald-600 hover:text-emerald-800 transition flex-shrink-0 font-semibold disabled:opacity-50">
                      {googleSyncing ? 'מסנכרן...' : 'סנכרן עכשיו'}
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm('להתנתק מ-Google Business?')) return
                        await fetch('/api/google/disconnect', { method: 'POST' })
                        setGoogleConnected(false)
                        setGoogleReviews([])
                        setGoogleRating(null)
                        setGoogleTotal(null)
                        setGoogleSyncMsg(null)
                      }}
                      className="text-xs text-slate-400 hover:text-red-500 transition flex-shrink-0 underline">
                      התנתק
                    </button>
                  </div>
                  {googleSyncMsg && (
                    <p className="text-xs mt-2 font-semibold text-red-500">
                      {googleSyncMsg.error ?? 'הסנכרון נכשל'}
                      {googleSyncMsg.reconnect && <> · <a href="/api/google/auth" className="underline">התחברו מחדש</a></>}
                    </p>
                  )}
                </div>
              )}

              {/* Instagram connect banner — hidden until Meta App is approved/configured */}
              {INSTAGRAM_ENABLED && !instagramConnected && (
                <div className="bg-white border border-pink-100 rounded-2xl px-5 py-4">
                  <div className="flex items-center gap-3 mb-3">
                    <svg viewBox="0 0 24 24" width="20" height="20" className="flex-shrink-0">
                      <defs>
                        <radialGradient id="ig-grad-dash" cx="30%" cy="107%" r="150%">
                          <stop offset="0%" stopColor="#fdf497"/>
                          <stop offset="5%" stopColor="#fdf497"/>
                          <stop offset="45%" stopColor="#fd5949"/>
                          <stop offset="60%" stopColor="#d6249f"/>
                          <stop offset="90%" stopColor="#285AEB"/>
                        </radialGradient>
                      </defs>
                      <path fill="url(#ig-grad-dash)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800">חבר את חשבון האינסטגרם העסקי שלך</p>
                      <p className="text-xs text-slate-400">מציג עוקבים וצמיחה בדשבורד. דורש חשבון Instagram Business מחובר לעמוד פייסבוק עסקי.</p>
                    </div>
                  </div>
                  <a href="/api/instagram/auth"
                    className="inline-block bg-gradient-to-l from-pink-500 to-amber-500 hover:opacity-90 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition">
                    התחבר עם Instagram
                  </a>
                </div>
              )}
              {INSTAGRAM_ENABLED && instagramConnected && (
                <div className="bg-pink-50 border border-pink-100 rounded-2xl px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <svg viewBox="0 0 24 24" width="18" height="18" className="flex-shrink-0">
                      <defs>
                        <radialGradient id="ig-grad-dash2" cx="30%" cy="107%" r="150%">
                          <stop offset="0%" stopColor="#fdf497"/>
                          <stop offset="5%" stopColor="#fdf497"/>
                          <stop offset="45%" stopColor="#fd5949"/>
                          <stop offset="60%" stopColor="#d6249f"/>
                          <stop offset="90%" stopColor="#285AEB"/>
                        </radialGradient>
                      </defs>
                      <path fill="url(#ig-grad-dash2)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                    <p className="text-sm font-semibold text-pink-800 flex-1">
                      Instagram מחובר ✓{instagramUsername && <span className="font-normal text-pink-600"> · @{instagramUsername}</span>}
                    </p>
                    {instagramFollowers !== null && (
                      <span className="text-xs text-pink-600 hidden sm:block">{instagramFollowers.toLocaleString()} עוקבים</span>
                    )}
                    <button onClick={syncInstagram} disabled={instagramSyncing}
                      className="text-xs text-pink-600 hover:text-pink-800 transition flex-shrink-0 font-semibold disabled:opacity-50">
                      {instagramSyncing ? 'מסנכרן...' : 'סנכרן עכשיו'}
                    </button>
                    <button onClick={disconnectInstagram}
                      className="text-xs text-slate-400 hover:text-red-500 transition flex-shrink-0 underline">
                      התנתק
                    </button>
                  </div>
                </div>
              )}

              {/* NFC link bar — hidden for chain with no branch selected */}
              {(!isChain || selectedLocation) && (() => {
                const nfcSlug = selectedLocation ? selectedLocation.slug : store.slug
                const nfcUrl  = `https://myreviewgate.com/${nfcSlug}`
                return (
                  <div className="bg-amber-50 border border-amber-100 rounded-2xl px-5 py-3.5 flex items-center gap-3">
                    <span className="text-xs font-bold text-amber-600 whitespace-nowrap">קישור NFC/QR:</span>
                    <span className="text-xs font-mono text-amber-800 flex-1 truncate" dir="ltr">{nfcUrl}</span>
                    <button onClick={async () => {
                      await navigator.clipboard.writeText(nfcUrl)
                      setCopied(true); setTimeout(() => setCopied(false), 2000)
                    }} className="flex items-center gap-1.5 bg-amber-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-amber-400 transition flex-shrink-0">
                      {copied ? <><Check size={12}/> הועתק!</> : <><Copy size={12}/> העתק</>}
                    </button>
                    <a href={`/${nfcSlug}`} target="_blank" rel="noreferrer"
                      className="p-1.5 text-amber-500 hover:text-amber-700 transition flex-shrink-0">
                      <ExternalLink size={14}/>
                    </a>
                  </div>
                )
              })()}

              {/* Stats — 4 cards */}
              {(() => {
                const totalGoogleReviews = displayGoogleTotal
                const totalPrivate = displayFeedback.length
                const combinedTotal = totalGoogleReviews + totalPrivate
                const googleAvg = displayGoogleRating || 0
                const privateAvg = avgRatingNum
                const combinedAvg = (googleAvg && privateAvg)
                  ? ((googleAvg * totalGoogleReviews + privateAvg * totalPrivate) / (combinedTotal || 1)).toFixed(1)
                  : (googleAvg || privateAvg || 0).toFixed(1)
                return (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { label:'סה"כ ביקורות', value: combinedTotal.toLocaleString(), sub: (
                        <span className="inline-flex items-center gap-1.5">
                          <bdi>Google {totalGoogleReviews}</bdi>
                          <span>·</span>
                          <bdi>פרטיות {totalPrivate}</bdi>
                        </span>
                      ) },
                      { label:'דירוג ממוצע', value: combinedAvg, stars: parseFloat(combinedAvg), sub: 'ממוצע כולל' },
                      { label:'חדשות החודש', value: newThisMonth.toString(), sub: 'ביקורות פרטיות' },
                      (() => {
                        if (googleReviews.length === 0) return { label:'ביקורות גוגל ליום', value:'—', sub:'אין ביקורות עדיין' }
                        const dates = googleReviews.map(r => new Date(r.published_at || r.synced_at)).filter(d => !isNaN(d))
                        const oldest = new Date(Math.min(...dates))
                        const daysSince = Math.max(1, Math.round((new Date() - oldest) / (1000 * 60 * 60 * 24)))
                        const avgPerDay = (googleReviews.length / daysSince).toFixed(1)
                        return { label:'ביקורות גוגל ליום', value: avgPerDay, sub: `${googleReviews.length} ביקורות · ${daysSince} ימים` }
                      })(),
                    ].map(s => (
                      <div key={s.label} className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                        <p className="text-[11px] text-slate-400 mb-1 font-medium">{s.label}</p>
                        <p className="text-2xl font-black text-slate-900 leading-none">{s.value}</p>
                        {s.stars > 0 && s.label === 'דירוג ממוצע' && (
                          <p className="text-amber-400 text-sm leading-tight mt-0.5">
                            {'★'.repeat(Math.round(s.stars))}{'☆'.repeat(5 - Math.round(s.stars))}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 mt-1">{s.sub}</p>
                      </div>
                    ))}
                  </div>
                )
              })()}

              {/* Date range selector */}
              <div className="flex items-center justify-between">
                <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-sm">
                  {[1, 7, 30, 90, 'all'].map(d => (
                    <button key={d} onClick={() => setChartRangeDays(d)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-lg transition ${chartRangeDays === d ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
                      {d === 'all' ? 'הכל' : d === 1 ? 'יום' : `${d} ימים`}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-400">{dateRange}</span>
              </div>

              {/* Scan activity chart */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <h3 className="font-black text-slate-800 text-sm">פעילות סריקות</h3>
                </div>
                {(chartTotals.scans === 0 && chartTotals.google === 0 && chartTotals.private === 0) ? (
                  <div className="flex items-center justify-center h-32 text-slate-300 text-sm">אין נתונים עדיין</div>
                ) : (
                  <>
                    <p className="text-[11px] text-slate-400 mb-2">
                      <span className="font-bold text-slate-700">{chartTotals.scans}</span> סריקות ·{' '}
                      <span className="font-bold text-slate-700">{chartTotals.google}</span> הופנו לגוגל ·{' '}
                      <span className="font-bold text-slate-700">{chartTotals.private}</span> פידבק פרטי
                    </p>
                    <ReviewsOverviewChart data={chartData}/>
                    <div className="flex items-center gap-4 mt-3">
                      {chartLegend.map(s => (
                        <div key={s.key} className="flex items-center gap-1.5">
                          <div className="w-2.5 h-2.5 rounded-full" style={{background:s.color}}/>
                          <span className="text-[10px] text-slate-500">{s.label}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Breakdown donuts */}
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Reviews by Platform */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                  <h3 className="font-black text-slate-800 text-sm mb-3">ביקורות לפי פלטפורמה</h3>
                  <p className="text-[11px] text-slate-400 -mt-2 mb-3">כמה ביקורות התקבלו בכל ערוץ</p>
                  {(() => {
                    const platformData = [
                      { label: 'Google', value: displayGoogleTotal, color: FUNNEL_COLORS.google },
                      { label: 'פרטיות', value: displayFeedback.length, color: FUNNEL_COLORS.private },
                    ].filter(s => s.value > 0)
                    return platformData.length > 0 ? (
                      <>
                        <DonutChart segments={platformData}/>
                        <div className="flex flex-col gap-1.5 mt-3">
                          {platformData.map(s => {
                            const total = platformData.reduce((a,b) => a+b.value, 0) || 1
                            return (
                              <div key={s.label} className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{background:s.color}}/>
                                  <span className="text-[10px] text-slate-500">{s.label}</span>
                                </div>
                                <span className="text-[10px] font-bold text-slate-600">{s.value.toLocaleString()} ({Math.round(s.value/total*100)}%)</span>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-center h-32 text-slate-300 text-sm">אין נתונים עדיין</div>
                    )
                  })()}
                </div>

                {/* Click breakdown */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                  <h3 className="font-black text-slate-800 text-sm mb-3">פילוח לחיצות</h3>
                  <p className="text-[11px] text-slate-400 -mt-2 mb-3">מה קרה אחרי שסרקו את הקוד</p>
                  <div className="flex flex-col gap-3">
                    {donutData.length === 0
                      ? <p className="text-slate-400 text-sm text-center py-4">אין נתונים עדיין</p>
                      : donutData.map(seg => {
                          const total = donutData.reduce((s,g) => s+g.value,0) || 1
                          const pct = Math.round((seg.value/total)*100)
                          return (
                            <div key={seg.label}>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="font-semibold text-slate-700">{seg.label}</span>
                                <span className="text-slate-400">{seg.value} · {pct}%</span>
                              </div>
                              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full rounded-full transition-all" style={{width:`${pct}%`, background:seg.color}}/>
                              </div>
                            </div>
                          )
                        })
                    }
                  </div>
                </div>
              </div>

              {/* Latest Reviews — unified */}
              {(() => {
                const baseGoogleReviews = isChain && selectedLocation
                  ? googleReviews.filter(r => r.location_id === selectedLocation.id)
                  : googleReviews
                const baseFeedback = isChain && selectedLocation
                  ? feedback.filter(f => f.location_id === selectedLocation.id)
                  : feedback
                const allLatest = [
                  ...baseGoogleReviews.map(r => ({ ...r, source: 'google' })),
                  ...baseFeedback.map(f => ({ ...f, source: 'private' })),
                ].sort((a,b) => new Date(b.published_at||b.created_at) - new Date(a.published_at||a.created_at)).slice(0,8)
                return (
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                      <h3 className="font-black text-slate-800 text-sm">ביקורות אחרונות</h3>
                      <button onClick={() => setActiveTab('all_reviews')}
                        className="text-[11px] text-amber-500 font-bold hover:underline flex items-center gap-1">
                        כל הביקורות <ChevronRight size={12}/>
                      </button>
                    </div>
                    {allLatest.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 text-sm">אין ביקורות עדיין</div>
                    ) : (
                      <div className="divide-y divide-slate-50">
                        {allLatest.map(r => (
                          <div key={r.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-black text-sm overflow-hidden ${r.source==='google' ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'}`}>
                              {r.author_photo
                                ? <img src={r.author_photo} alt="" className="w-full h-full object-cover"/>
                                : (r.author_name||r.customer_name||'א').charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="text-sm font-semibold text-slate-800">{r.author_name||r.customer_name||'אנונימי'}</p>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${r.source==='google' ? 'bg-blue-50 text-blue-500' : 'bg-emerald-50 text-emerald-600'}`}>
                                  {r.source==='google' ? 'Google' : 'פרטי'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 truncate">{r.comment||r.feedback||''}</p>
                            </div>
                            <div className="flex items-center gap-0.5 flex-shrink-0">
                              {Array.from({length:5}).map((_,i) => (
                                <span key={i} className={`text-xs ${i < r.rating ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                              ))}
                            </div>
                            <span className="text-[10px] text-slate-300 flex-shrink-0 whitespace-nowrap">
                              {new Date(r.published_at||r.created_at).toLocaleDateString('he-IL')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* Rating distribution — filtered by date range, includes Google + private */}
              {(() => {
                const allRated = [
                  ...displayGoogleReviews.filter(r => r.rating).map(r => ({ rating: r.rating })),
                  ...displayFeedback.filter(f => f.rating).map(f => ({ rating: f.rating })),
                ]
                const total = allRated.length
                return (
                  <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-black text-slate-800 text-sm">פילוח דירוגים</h3>
                      <span className="text-[10px] text-slate-400">{total} ביקורות עם דירוג</span>
                    </div>
                    {total === 0 ? (
                      <p className="text-slate-400 text-sm text-center py-4">אין ביקורות עדיין</p>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        {[5,4,3,2,1].map(star => {
                          const count = allRated.filter(r => Math.round(r.rating) === star).length
                          const pct = Math.round((count / total) * 100)
                          return (
                            <div key={star} className="flex items-center gap-3">
                              <span className="text-xs font-semibold text-slate-500 w-3 text-left">{star}</span>
                              <span className="text-amber-400 text-xs">★</span>
                              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-amber-400 rounded-full transition-all" style={{width:`${pct}%`}}/>
                              </div>
                              <span className="text-xs text-slate-400 w-8 text-left">{count}</span>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>
          )}

          {/* ── LOCATIONS ── */}
          {activeTab === 'locations' && (
            <div className="flex flex-col gap-5 max-w-5xl">

              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-slate-900">סניפים</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {chainInfo ? `${chainInfo.used} / ${chainInfo.max_locations} סניפים` : `${locations.length} סניפים פעילים`}
                  </p>
                </div>
                <button
                  onClick={() => { setShowAddLocation(true); setLocationMsg(null) }}
                  disabled={chainInfo && chainInfo.used >= chainInfo.max_locations}
                  className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition shadow-sm disabled:opacity-40 disabled:cursor-not-allowed">
                  <Plus size={15}/> הוסף סניף
                </button>
              </div>

              {/* Limit banner */}
              {chainInfo && chainInfo.used >= chainInfo.max_locations && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3.5 text-amber-800 text-sm font-semibold">
                  הגעת למגבלה של {chainInfo.max_locations} סניפים. לשדרוג — צור קשר איתנו.
                </div>
              )}

              {/* Add location form */}
              {showAddLocation && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-black text-slate-800">סניף חדש</h3>
                    <button onClick={() => setShowAddLocation(false)} className="text-slate-300 hover:text-slate-500">
                      <X size={18}/>
                    </button>
                  </div>
                  <form onSubmit={handleAddLocation} className="flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">שם הסניף *</label>
                        <input
                          value={locationForm.name}
                          onChange={e => setLocationForm(p => ({ ...p, name: e.target.value }))}
                          placeholder="סניף תל אביב"
                          required
                          className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">מזהה סניף *</label>
                        <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-amber-400">
                          <span className="bg-slate-50 px-2.5 py-2.5 text-xs font-mono text-slate-500 border-r border-slate-200 whitespace-nowrap">
                            {chainInfo?.prefix || store?.slug || 'brand'}-
                          </span>
                          <input
                            value={locationForm.suffix}
                            onChange={e => setLocationForm(p => ({ ...p, suffix: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') }))}
                            placeholder="tlv"
                            required
                            dir="ltr"
                            className="flex-1 px-2.5 py-2.5 text-sm focus:outline-none bg-white"
                          />
                        </div>
                        {locationForm.suffix && (
                          <p className="text-[10px] text-slate-400 mt-1" dir="ltr">
                            myreviewgate.com/{chainInfo?.prefix || store?.slug || 'brand'}-{locationForm.suffix}
                          </p>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">כתובת הסניף</label>
                      <input
                        value={locationForm.address}
                        onChange={e => setLocationForm(p => ({ ...p, address: e.target.value }))}
                        placeholder="רחוב דיזנגוף 1, תל אביב"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">קישור Google ביקורות</label>
                      <input
                        value={locationForm.google_review_url}
                        onChange={e => setLocationForm(p => ({ ...p, google_review_url: e.target.value }))}
                        placeholder="https://g.page/r/..."
                        dir="ltr"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                    {locationMsg && (
                      <p className={`text-sm font-semibold ${locationMsg.ok ? 'text-emerald-600' : 'text-red-500'}`}>{locationMsg.text}</p>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button type="submit" disabled={locationSaving}
                        className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-bold py-2.5 rounded-xl transition disabled:opacity-50">
                        {locationSaving ? 'שומר...' : 'צור סניף'}
                      </button>
                      <button type="button" onClick={() => setShowAddLocation(false)}
                        className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50 transition">
                        ביטול
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Locations grid */}
              {locations.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-200 py-16 flex flex-col items-center gap-3">
                  <MapPin size={32} className="text-slate-200"/>
                  <p className="text-slate-400 text-sm font-semibold">אין סניפים עדיין</p>
                  <button onClick={() => setShowAddLocation(true)}
                    className="text-amber-500 text-sm font-bold hover:underline">+ הוסף את הסניף הראשון</button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Weakest Google rating first; branches without one last. */}
                  {[...locations].sort((a, b) => (a.google_rating ?? 6) - (b.google_rating ?? 6)).map(loc => (
                    <div key={loc.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col gap-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-black text-slate-900 text-sm">{loc.name}</p>
                          {loc.address && <p className="text-[11px] text-slate-400 mt-0.5">{loc.address}</p>}
                          <input defaultValue={loc.phone ?? ''} placeholder="טלפון הסניף" dir="ltr"
                            onBlur={e => e.target.value !== (loc.phone ?? '') && handleUpdateLocation(loc.id, { phone: e.target.value || null })}
                            className="text-[11px] text-slate-500 mt-1 px-2 py-1 rounded-lg border border-slate-100 w-36 focus:outline-none focus:ring-1 focus:ring-amber-400" />
                          {loc.google_rating != null && (
                            <p className="text-[11px] font-bold text-amber-600 mt-0.5">★ {loc.google_rating} ({(loc.google_review_count ?? 0).toLocaleString()} ב-Google)</p>
                          )}
                        </div>
                        <button onClick={() => handleDeleteLocation(loc.id)}
                          className="text-slate-200 hover:text-red-400 transition flex-shrink-0">
                          <Trash2 size={14}/>
                        </button>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-slate-50 rounded-xl p-2.5 text-center">
                          <p className="text-base font-black text-slate-900">{(loc.nfc_scans ?? 0).toLocaleString()}</p>
                          <p className="text-[9px] text-slate-400 font-medium">סריקות</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2.5 text-center">
                          <p className="text-base font-black text-slate-900">{(loc.private_review_count ?? 0).toLocaleString()}</p>
                          <p className="text-[9px] text-slate-400 font-medium">פרטיות</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2.5 text-center">
                          <p className="text-base font-black text-slate-900">{(loc.google_review_count_local ?? 0).toLocaleString()}</p>
                          <p className="text-[9px] text-slate-400 font-medium">Google</p>
                        </div>
                      </div>

                      {/* Which Google location this branch is; empty = not found in the connected account */}
                      {googleLocations && (
                        <select value={loc.google_location_name ?? ''} onChange={e => handleUpdateLocation(loc.id, { google_location_name: e.target.value || null })}
                          className={`text-[11px] rounded-xl border px-2 py-1.5 ${loc.google_location_name ? 'border-slate-200 text-slate-600' : 'border-red-200 bg-red-50 text-red-600'}`}>
                          <option value="">לא נמצא בחשבון Google — בחרו ידנית</option>
                          {googleLocations
                            .filter(g => g.path === loc.google_location_name || !locations.some(l => l.google_location_name === g.path))
                            .map(g => <option key={g.path} value={g.path}>{[g.title, g.street, g.city].filter(Boolean).join(' · ')}</option>)}
                        </select>
                      )}

                      {/* NFC link */}
                      <div className="flex items-center gap-2 bg-amber-50 rounded-xl px-3 py-2">
                        <span className="text-[10px] font-mono text-amber-700 flex-1 truncate" dir="ltr">/{loc.slug}</span>
                        <button onClick={async () => {
                          await navigator.clipboard.writeText(`https://myreviewgate.com/${loc.slug}`)
                        }} className="text-amber-500 hover:text-amber-700 transition flex-shrink-0">
                          <Copy size={12}/>
                        </button>
                        <a href={`/${loc.slug}`} target="_blank" rel="noreferrer"
                          className="text-amber-500 hover:text-amber-700 transition flex-shrink-0">
                          <ExternalLink size={12}/>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── ALL REVIEWS ── */}
          {activeTab === 'all_reviews' && (() => {
            const baseGR = isChain && selectedLocation ? googleReviews.filter(r => r.location_id === selectedLocation.id) : googleReviews
            const baseFB = isChain && selectedLocation ? feedback.filter(f => f.location_id === selectedLocation.id) : feedback
            const allReviews = [
              ...baseGR.map(r => ({ ...r, source: 'google' })),
              ...baseFB.map(f => ({ ...f, source: 'private' })),
            ].filter(r => !onlyUnanswered || !r.owner_reply)
              .sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at))

            return (
              <div className="flex flex-col gap-4 max-w-5xl">
                {/* Stats row */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
                    <p className="text-[11px] text-slate-400 mb-1">סה"כ ביקורות Google</p>
                    <p className="text-2xl font-black text-slate-900">{displayGoogleTotal.toLocaleString()}</p>
                    {displayGoogleRating && <p className="text-xs text-amber-500 font-bold mt-0.5">{displayGoogleRating.toFixed(1)} ★</p>}
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
                    <p className="text-[11px] text-slate-400 mb-1">ביקורות פרטיות</p>
                    <p className="text-2xl font-black text-slate-900">{displayFeedback.length}</p>
                    {displayFeedback.length > 0 && <p className="text-xs text-amber-500 font-bold mt-0.5">{avgRating} ★</p>}
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
                    <p className="text-[11px] text-slate-400 mb-1">מוצגות כאן</p>
                    <p className="text-2xl font-black text-slate-900">{allReviews.length}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{displayGoogleReviews.length} Google + {displayFeedback.length} פרטיות</p>
                  </div>
                </div>

                {/* Unified list */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <h3 className="font-black text-slate-800">כל הביקורות</h3>
                      <button onClick={() => setOnlyUnanswered(v => !v)}
                        className={`text-xs font-bold rounded-lg px-3 py-1.5 border transition ${onlyUnanswered ? 'bg-amber-500 border-amber-500 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                        ללא מענה בלבד
                      </button>
                    </div>
                    {allReviews.length > 0 && (
                      <button
                        onClick={() => downloadReviewsCSV(allReviews, `ביקורות-${store.slug}-${new Date().toISOString().slice(0,10)}.csv`)}
                        className="text-xs font-bold text-slate-600 border border-slate-200 rounded-lg px-3 py-1.5 hover:bg-slate-50 hover:border-slate-300 transition">
                        ייצוא ל-Excel
                      </button>
                    )}
                  </div>
                  {allReviews.length === 0 ? (
                    <div className="py-16 text-center text-slate-400 text-sm">אין ביקורות עדיין</div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {allReviews.map(r => (
                        <div key={r.id} className="flex items-start gap-4 px-5 py-4 hover:bg-slate-50 transition">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 font-black text-sm overflow-hidden ${r.source === 'google' ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'}`}>
                            {r.author_photo
                              ? <img src={r.author_photo} alt="" className="w-full h-full object-cover" />
                              : (r.author_name || r.customer_name || 'א').charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-slate-800 text-sm">{r.author_name || r.customer_name || 'אנונימי'}</p>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${r.source === 'google' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                {r.source === 'google' ? 'Google' : 'פרטי'}
                              </span>
                              <div className="flex items-center gap-0.5">
                                {Array.from({length:5}).map((_,i) => (
                                  <span key={i} className={`text-xs ${i < r.rating ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                                ))}
                              </div>
                              <span className="text-[10px] text-slate-400">
                                {new Date(r.published_at || r.created_at).toLocaleDateString('he-IL')}
                              </span>
                            </div>
                            {(r.comment || r.feedback) && (
                              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{r.comment || r.feedback}</p>
                            )}
                            {(r.customer_email || r.customer_phone) && (
                              <p className="text-[11px] text-slate-400 mt-1" dir="ltr">
                                {[r.customer_email, r.customer_phone].filter(Boolean).join(' · ')}
                              </p>
                            )}

                            {r.owner_reply ? (
                                <div className="mt-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                                  <p className="text-[10px] font-bold text-slate-400 mb-0.5">התגובה שלך</p>
                                  <p className="text-xs text-slate-600 leading-relaxed">{r.owner_reply}</p>
                                </div>
                              ) : replyOpenId === r.id ? (
                                <div className="mt-2 flex flex-col gap-2">
                                  <textarea value={replyDraft} onChange={e => setReplyDraft(e.target.value)}
                                    rows={2} placeholder="כתוב תגובה ללקוח..."
                                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 transition resize-none" />
                                  <div className="flex gap-2">
                                    <button onClick={() => handleSendReply(r)} disabled={replySaving || !replyDraft.trim()}
                                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-500 text-white hover:bg-amber-400 disabled:opacity-50 transition">
                                      {replySaving ? 'רגע...' : r.source === 'google' ? 'אשר ופרסם ב-Google' : 'שלח תגובה'}
                                    </button>
                                    <button onClick={() => handleSuggestReply(r)} disabled={replySaving}
                                      className="text-xs font-bold px-3 py-1.5 rounded-lg border border-amber-300 text-amber-700 hover:bg-amber-50 disabled:opacity-50 transition">
                                      הצע תגובה עם AI
                                    </button>
                                    <button onClick={() => { setReplyOpenId(null); setReplyDraft('') }}
                                      className="text-xs text-slate-400 hover:text-slate-600 transition">
                                      ביטול
                                    </button>
                                  </div>
                                  {!isBranchManager && (store?.reply_profile_approved_at ? (
                                    <button onClick={() => setActiveTab('settings')} className="text-[11px] text-slate-400 hover:underline text-right">
                                      נכתב לפי פרופיל התגובות שלכם · עריכה
                                    </button>
                                  ) : (
                                    <button onClick={() => setActiveTab('settings')} className="text-[11px] text-amber-600 hover:underline text-right">
                                      השלימו פרופיל תגובות כדי שה-AI ידע טלפון וחתימה
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <button onClick={() => { setReplyOpenId(r.id); replyOpenRef.current = r.id; setReplyDraft(''); handleSuggestReply(r, { keepTyped: true }) }}
                                  className="text-[11px] text-amber-600 font-bold hover:underline mt-1.5">
                                  {r.source === 'google' ? 'הגב ב-Google' : 'הגב ללקוח'}
                                </button>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })()}


          {/* ── SUPPORT ── */}
          {activeTab === 'support' && (
            <div className="max-w-lg">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                {supportSent ? (
                  <div className="flex flex-col items-center gap-4 py-8 text-center">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                      <Check size={32} className="text-emerald-500" />
                    </div>
                    <h2 className="font-black text-slate-900 text-xl">ההודעה נשלחה!</h2>
                    <p className="text-slate-500 text-sm">נחזור אליך בהקדם.</p>
                    <button onClick={() => setSupportSent(false)}
                      className="text-sm text-amber-600 font-semibold hover:underline mt-1">
                      שלח פנייה נוספת
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSupportSubmit} className="flex flex-col gap-4">
                    <div>
                      <h3 className="font-black text-slate-800">צור קשר עם התמיכה</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        פונה בשם <span className="font-semibold">{store.name}</span> — נחזור אליך למייל שאיתו נרשמת.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">סוג הפנייה</label>
                      <select value={supportForm.category}
                        onChange={(e) => setSupportForm((f) => ({ ...f, category: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition">
                        <option value="טכני">בעיה טכנית</option>
                        <option value="חיוב">שאלה בנושא חיוב</option>
                        <option value="כללי">שאלה כללית</option>
                        <option value="אחר">אחר</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">הודעה <span className="text-red-500">*</span></label>
                      <textarea required rows={5} value={supportForm.message}
                        onChange={(e) => setSupportForm((f) => ({ ...f, message: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition resize-none" />
                    </div>

                    {supportError && (
                      <p className="text-sm text-red-600 bg-red-50 px-3 py-2.5 rounded-xl border border-red-100 text-center">{supportError}</p>
                    )}

                    <button type="submit" disabled={supportSending}
                      className="btn-primary flex items-center justify-center gap-2">
                      {supportSending ? 'שולח...' : <><Send size={15} aria-hidden="true" /> שלח פנייה</>}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* ── SETTINGS ── */}
          {activeTab === 'settings' && (
            <div className="max-w-lg flex flex-col gap-4">
              {(() => {
                const nfcSlug = selectedLocation ? selectedLocation.slug : store.slug
                const nfcUrl  = `https://myreviewgate.com/${nfcSlug}`
                return (
                  <div className="bg-amber-50 border border-amber-100 rounded-2xl px-5 py-3.5 flex items-center gap-3">
                    <span className="text-xs font-bold text-amber-600 whitespace-nowrap">קישור NFC/QR:</span>
                    <span className="text-xs font-mono text-amber-800 flex-1 truncate" dir="ltr">{nfcUrl}</span>
                    <button onClick={async () => {
                      await navigator.clipboard.writeText(nfcUrl)
                      setCopied(true); setTimeout(() => setCopied(false), 2000)
                    }} className="flex items-center gap-1.5 bg-amber-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-amber-400 transition flex-shrink-0">
                      {copied ? <><Check size={12}/> הועתק!</> : <><Copy size={12}/> העתק</>}
                    </button>
                    <a href={`/${nfcSlug}`} target="_blank" rel="noreferrer"
                      className="p-1.5 text-amber-500 hover:text-amber-700 transition flex-shrink-0">
                      <ExternalLink size={14}/>
                    </a>
                  </div>
                )
              })()}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col gap-5">
                <h3 className="font-black text-slate-800">פרטי העסק</h3>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {store.logo_url
                      ? <Image src={store.logo_url} alt="" width={64} height={64} className="object-cover w-full h-full"/>
                      : <Store size={24} className="text-slate-300"/>}
                  </div>
                  <div>
                    <p className="font-black text-slate-900 text-lg">{store.name}</p>
                    <p className="text-xs text-slate-400" dir="ltr">myreviewgate.com/{store.slug}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2 text-sm text-slate-600">
                  <div className="flex justify-between py-2 border-b border-slate-50">
                    <span className="text-slate-400">מייל התראות</span>
                    <span dir="ltr">{store.owner_email}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-50">
                    <span className="text-slate-400">קישור גוגל</span>
                    <a href={store.google_review_url} target="_blank" rel="noreferrer"
                      className="text-amber-500 hover:underline flex items-center gap-1">
                      פתח <ExternalLink size={11}/>
                    </a>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-400">קישורים מותאמים</span>
                    <span>{store.custom_links?.filter(l=>l.url&&l.label).length || 0} קישורים</span>
                  </div>
                </div>
                <button onClick={() => setShowForm(true)}
                  className="flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-white font-bold py-3 rounded-xl transition">
                  <Edit2 size={14}/> ערוך פרטים
                </button>
              </div>
              {!isBranchManager && (
                <ReplyProfile key={store.reply_profile ? 'filled' : 'empty'} store={store} supabase={supabase}
                  onSaved={u => setStore(s => ({ ...s, ...u }))} />
              )}
            </div>
          )}

          {/* Legal/support links — persistent footer across every dashboard tab */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-8 pt-5 border-t border-slate-100 px-1 text-xs text-slate-400">
            <a href="/privacy" target="_blank" rel="noreferrer" className="hover:text-slate-600 hover:underline transition">מדיניות פרטיות</a>
            <a href="/terms" target="_blank" rel="noreferrer" className="hover:text-slate-600 hover:underline transition">תקנון שימוש</a>
            <a href="/accessibility" target="_blank" rel="noreferrer" className="hover:text-slate-600 hover:underline transition">הצהרת נגישות</a>
            <button onClick={() => setActiveTab('support')} className="hover:text-slate-600 hover:underline transition">צור קשר</button>
          </div>

        </main>
      </div>

      {/* Sidebar — RIGHT */}
      <div className="hidden md:flex">
        <Sidebar active={activeTab} setActive={setActiveTab} onLogout={handleLogout} isChain={store?.type === 'chain'}/>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-100 flex items-center justify-around py-2 z-20" dir="rtl">
        {[
          { id:'overview',    icon: Home,              label:'דשבורד' },
          ...(store?.type === 'chain' ? [{ id:'locations', icon: MapPin, label:'סניפים' }] : []),
          { id:'all_reviews', icon: Star,              label:'ביקורות' },
          { id:'support',     icon: Mail,              label:'צור קשר' },
          { id:'settings',    icon: Settings,          label:'הגדרות' },
        ].map(({ id, icon: Icon, label }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl transition ${activeTab===id ? 'text-amber-500' : 'text-slate-400'}`}>
            <Icon size={20}/>
            <span className="text-[10px] font-semibold">{label}</span>
          </button>
        ))}
      </nav>

      {showForm && store && (
        <StoreForm initial={store} onSave={handleSaveStore} onCancel={() => setShowForm(false)}/>
      )}

    </div>
  )
}

export default function DashboardPageWrapper() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"/></div>}>
      <DashboardPage />
    </Suspense>
  )
}
