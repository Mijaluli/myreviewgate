'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { CheckCircle, ArrowLeft, Building2, MessageSquare, Phone, MapPin, Plus, Minus } from 'lucide-react'
import NextLink from 'next/link'
import Logo from '@/components/Logo'
import SiteFooter from '@/components/SiteFooter'

const TONES = [
  { key: 'friendly',     label: 'חברותי',  desc: 'חם, אישי, מזמין' },
  { key: 'professional', label: 'מקצועי',  desc: 'רשמי ועסקי' },
  { key: 'warm',         label: 'חם',      desc: 'אמפתי ומתחשב' },
]

const FEATURES = [
  'ניהול וניטור ביקורות',
  'התראות בזמן אמת',
  'תגובות AI מותאמות',
  'אנליטיקה מתקדמת',
  'דשבורד ריבוי מיקומים',
  'חיבור Google Business',
]

function slugify(t) {
  return t.toLowerCase().replace(/[֐-׿]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'') || 'my-business'
}

function price(b) { return b >= 3 ? b * 99 : b * 130 }
function perB(b)  { return b >= 3 ? 99 : 130 }

function RegisterPageInner() {
  const supabase = createClientComponentClient()
  const searchParams = useSearchParams()

  // step: count | auth | select | style | done
  const [step, setStep] = useState('auth')

  const [userId,     setUserId]     = useState(null)
  const [ownerEmail, setOwnerEmail] = useState('')
  const [fullName,   setFullName]   = useState('')

  const [locations,   setLocations]   = useState([])
  const [locLoading,  setLocLoading]  = useState(false)
  const [noLocError,  setNoLocError]  = useState(false)
  const [selectedLoc, setSelectedLoc] = useState(null)

  const [branches, setBranches] = useState(1)

  // On mount: if came from pricing calculator (branches in localStorage) → skip counter
  // If came from navbar "הירשם" → show counter step first
  useEffect(() => {
    try {
      const s = localStorage.getItem('branches')
      if (s) {
        setBranches(parseInt(s,10)||1)
        // already chose branches on landing page → go straight to Google
      } else {
        // no prior selection → show branch counter first
        setStep('count')
      }
    } catch {}
  }, [])

  const [tone,      setTone]      = useState('friendly')
  const [signature, setSignature] = useState('')
  const [whatsapp,  setWhatsapp]  = useState('')

  const [loading,       setLoading]       = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error,         setError]         = useState(null)

  // After Google OAuth callback
  useEffect(() => {
    // Demo mode: ?demo=1 shows the full flow with mock data
    if (searchParams.get('demo') === '1') {
      setUserId('demo-user')
      setOwnerEmail('demo@example.com')
      setFullName('Demo User')
      if (searchParams.get('empty') === '1') {
        setNoLocError(true)
        setLocations([])
      } else {
        setLocations([
          { path: 'loc/1', title: 'קפה הרצל תל אביב', city: 'תל אביב', street: 'הרצל 12', newReviewUri: 'https://g.page/r/demo1/review' },
          { path: 'loc/2', title: 'קפה הרצל ירושלים', city: 'ירושלים', street: 'יפו 44', newReviewUri: 'https://g.page/r/demo2/review' },
        ])
      }
      setStep('select')
      return
    }
    if (searchParams.get('google') !== '1') return
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) return
      setUserId(session.user.id)
      setOwnerEmail(session.user.email ?? '')
      setFullName(session.user.user_metadata?.full_name ?? '')
      try { const s = localStorage.getItem('branches'); if (s) setBranches(parseInt(s,10)||1) } catch {}
      setStep('select')
    })
  }, [searchParams, supabase])

  // Fetch locations when entering select step
  useEffect(() => {
    if (step !== 'select') return
    if (searchParams.get('demo') === '1') return // demo: locations already set
    setLocLoading(true); setNoLocError(false)
    fetch('/api/register/locations')
      .then(r => r.json())
      .then(d => {
        if (d.error || !d.locations?.length) { setNoLocError(true); setLocations([]) }
        else setLocations(d.locations)
      })
      .catch(() => setNoLocError(true))
      .finally(() => setLocLoading(false))
  }, [step])

  useEffect(() => {
    if (selectedLoc) setSignature(`צוות ${selectedLoc.title}`)
  }, [selectedLoc])

  async function handleGoogleSignup() {
    setGoogleLoading(true); setError(null)
    const { error: e } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: { prompt: 'select_account', access_type: 'offline' },
        scopes: 'https://www.googleapis.com/auth/business.manage',
      },
    })
    if (e) { setError('החיבור עם Google נכשל. נסה שוב.'); setGoogleLoading(false) }
  }

  async function handleStyleStep(e) {
    e.preventDefault()
    if (!selectedLoc) { setError('יש לבחור עסק תחילה'); return }
    setLoading(true); setError(null)
    try {
      const name     = selectedLoc.title
      const slug     = slugify(name)
      const googleUrl = selectedLoc.newReviewUri || ''
      const res = await fetch('/api/register/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId, name, slug, googleUrl,
          ownerEmail, fullName, email: ownerEmail,
          branchCount: branches,
          replyProfile: { tone, signature, contact: whatsapp ? `WhatsApp: ${whatsapp}` : '' },
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setStep('done')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  /* ── STEP: count ────────────────────────────────────────── */
  if (step === 'count') {
    return (
      <div className="min-h-screen bg-[#f7f6f3] flex flex-col" dir="rtl">
        <main className="flex-1 flex flex-col items-center justify-center p-5">
          <div className="w-full max-w-sm">
            <div className="flex justify-center mb-8"><Logo size="lg" /></div>
            <div className="card p-8">
              <div className="mb-6 text-center">
                <h2 className="text-xl font-black text-slate-900">כמה עסקים אתם מנהלים?</h2>
                <p className="text-slate-500 text-sm mt-1">נחשב עבורך את המחיר המדויק</p>
              </div>

              <div className="flex items-center justify-center gap-8 mb-6">
                <button onClick={() => setBranches(b => Math.min(20, b+1))}
                  className="w-12 h-12 rounded-full border-2 border-slate-200 flex items-center justify-center text-slate-500 hover:border-amber-400 hover:text-amber-500 transition disabled:opacity-25"
                  disabled={branches >= 20}>
                  <Plus size={18} />
                </button>
                <div className="text-center">
                  <span className="text-7xl font-black text-amber-500 tabular-nums leading-none">{branches}</span>
                  <p className="text-sm text-slate-400 mt-2">{branches === 1 ? 'עסק' : 'עסקים'}</p>
                </div>
                <button onClick={() => setBranches(b => Math.max(1, b-1))}
                  className="w-12 h-12 rounded-full border-2 border-slate-200 flex items-center justify-center text-slate-500 hover:border-amber-400 hover:text-amber-500 transition disabled:opacity-25"
                  disabled={branches <= 1}>
                  <Minus size={18} />
                </button>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 text-center mb-6 border border-slate-100">
                <p className="text-2xl font-black text-slate-900">₪{price(branches)}<span className="text-sm font-normal text-slate-400"> / חודש</span></p>
                <p className="text-xs text-slate-400 mt-1">₪{perB(branches)} לעסק{branches >= 3 && <span className="text-emerald-600 font-bold mr-2"> · חיסכון!</span>}</p>
              </div>

              <button onClick={() => { try { localStorage.setItem('branches', branches) } catch {}; setStep('auth') }}
                className="btn-primary w-full">
                המשך
              </button>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  /* ── STEP: auth ─────────────────────────────────────────── */
  if (step === 'auth') {
    return (
      <div className="min-h-screen bg-[#f7f6f3] flex flex-col" dir="rtl">
        <main className="flex-1 flex flex-col items-center justify-center p-5">
          <div className="w-full max-w-sm">
            <div className="flex justify-center mb-8"><Logo size="lg" /></div>
            <div className="card p-8">
              <div className="mb-6 text-center">
                <h2 className="text-xl font-black text-slate-900">התחל עם myReviewGate</h2>
                <p className="text-slate-500 text-sm mt-1">חבר את חשבון Google Business שלך</p>
              </div>

              {branches > 1 && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-5 text-center">
                  <p className="text-amber-700 text-sm font-bold">{branches} עסקים · ₪{price(branches)}/חודש</p>
                </div>
              )}

              <button onClick={handleGoogleSignup} disabled={googleLoading}
                className="w-full flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-3.5 text-sm font-bold transition disabled:opacity-50">
                <svg viewBox="0 0 24 24" width="18" height="18" className="flex-shrink-0">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                {googleLoading ? 'מתחבר...' : 'המשך עם Google Business'}
              </button>

              {error && <p className="mt-4 text-sm text-red-600 bg-red-50 px-3 py-2.5 rounded-xl text-center">{error}</p>}

              <p className="text-xs text-slate-400 text-center mt-4">נדרש חשבון Google Business Profile פעיל</p>
            </div>
            <p className="text-center text-sm text-slate-500 mt-5">
              כבר יש לך חשבון?{' '}
              <NextLink href="/login" className="text-amber-600 font-bold hover:underline">כניסה</NextLink>
            </p>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  /* ── STEP: select ───────────────────────────────────────── */
  if (step === 'select') {
    return (
      <div className="min-h-screen bg-[#f7f6f3]" dir="rtl">
        {/* Top bar */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <Logo size="md" />
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-2 text-slate-400">
              <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold">1</div>
              <span>חיבור Google</span>
              <CheckCircle size={14} className="text-emerald-500" />
            </div>
            <div className="w-8 h-px bg-slate-300" />
            <div className="flex items-center gap-2 text-slate-900 font-bold">
              <div className="w-6 h-6 rounded-full bg-slate-900 flex items-center justify-center text-xs font-bold text-white">2</div>
              <span>בחירת עסק</span>
            </div>
            <div className="w-8 h-px bg-slate-300" />
            <div className="flex items-center gap-2 text-slate-400">
              <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold">3</div>
              <span>סגנון</span>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto p-6 grid md:grid-cols-[320px_1fr] gap-6 mt-4">

          {/* Left: Plan summary */}
          <div className="card p-6 h-fit">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">התכנית שלך</p>

            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-slate-500">{selectedLoc ? selectedLoc.title : 'בחר עסק →'}</span>
              <span className="text-xs bg-amber-100 text-amber-700 font-bold px-2 py-0.5 rounded-full">{branches} {branches === 1 ? 'עסק' : 'עסקים'}</span>
            </div>

            <div className="text-3xl font-black text-slate-900 mb-1">₪{price(branches)}</div>
            <p className="text-xs text-slate-400 mb-5">₪{perB(branches)} לעסק / חודש</p>

            <div className="border-t border-slate-100 pt-4 mb-5">
              <p className="text-xs font-bold text-slate-500 mb-3">כלול בתכנית:</p>
              <ul className="flex flex-col gap-2">
                {FEATURES.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle size={13} className="text-emerald-500 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
              <p className="text-amber-700 font-bold text-sm">7 ימי ניסיון חינם</p>
              <p className="text-amber-600 text-xs mt-0.5">ללא חיוב עד סוף הניסיון</p>
            </div>

            <button disabled={!selectedLoc} onClick={() => setStep('style')}
              className="w-full mt-4 bg-amber-500 hover:bg-amber-400 text-white font-black py-3 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed">
              {selectedLoc ? 'המשך' : 'בחר עסק תחילה'}
            </button>
          </div>

          {/* Right: Business selection */}
          <div className="card p-6">
            <h2 className="text-xl font-black text-slate-900 mb-1">בחר את העסק שלך</h2>
            <p className="text-slate-500 text-sm mb-6">בחר את המיקום שרצה לנהל</p>

            {locLoading && (
              <div className="flex flex-col gap-3">
                {[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}
              </div>
            )}

            {!locLoading && noLocError && (
              <div className="flex flex-col items-center gap-4 py-12 text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                  <Building2 size={28} className="text-slate-400" />
                </div>
                <div>
                  <p className="font-bold text-slate-900 text-lg">לא נמצאו עסקים</p>
                  <p className="text-slate-500 text-sm mt-1 leading-relaxed">
                    ודא שיש לך עסק פעיל ב-Google Business Profile<br />
                    עם אותו חשבון Google שחיברת.
                  </p>
                </div>
                <button onClick={handleGoogleSignup}
                  className="mt-2 px-6 py-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition">
                  נסה עם חשבון אחר
                </button>
              </div>
            )}

            {!locLoading && !noLocError && locations.length > 0 && (
              <div className="flex flex-col gap-3">
                {locations.map(loc => (
                  <button key={loc.path} type="button" onClick={() => setSelectedLoc(loc)}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 text-right transition w-full ${
                      selectedLoc?.path === loc.path
                        ? 'border-amber-500 bg-amber-50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                      selectedLoc?.path === loc.path ? 'border-amber-500 bg-amber-500' : 'border-slate-300'
                    }`}>
                      {selectedLoc?.path === loc.path && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-slate-400 flex-shrink-0" />
                        <span className="font-bold text-slate-900 truncate">{loc.title}</span>
                      </div>
                      {(loc.city || loc.street) && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <MapPin size={11} className="text-slate-400 flex-shrink-0" />
                          <span className="text-xs text-slate-500 truncate">{[loc.street, loc.city].filter(Boolean).join(', ')}</span>
                        </div>
                      )}
                    </div>
                    {selectedLoc?.path === loc.path && <CheckCircle size={18} className="text-amber-500 flex-shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  /* ── STEP: style ────────────────────────────────────────── */
  if (step === 'style') {
    return (
      <div className="min-h-screen bg-[#f7f6f3]" dir="rtl">
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <Logo size="md" />
          <div className="flex items-center gap-3 text-sm">
            {['חיבור Google','בחירת עסק','סגנון'].map((s,i) => (
              <div key={s} className="flex items-center gap-1">
                {i > 0 && <div className="w-8 h-px bg-slate-300 mr-2" />}
                <div className={`flex items-center gap-2 ${i < 2 ? 'text-slate-400' : 'text-slate-900 font-bold'}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i < 2 ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-white'}`}>
                    {i < 2 ? '✓' : '3'}
                  </div>
                  <span>{s}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="max-w-2xl mx-auto p-6 mt-4">
          <div className="card p-8">
            <h2 className="text-xl font-black text-slate-900 mb-1">איך תרצה שה-AI יגיב?</h2>
            <p className="text-slate-500 text-sm mb-6">ניתן לשנות בהגדרות בכל עת</p>

            <form onSubmit={handleStyleStep} className="flex flex-col gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">טון התגובות</label>
                <div className="grid grid-cols-3 gap-2">
                  {TONES.map(t => (
                    <button key={t.key} type="button" onClick={() => setTone(t.key)}
                      className={`flex flex-col items-start p-3 rounded-xl border-2 transition text-right ${
                        tone === t.key ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}>
                      <span className={`text-sm font-bold ${tone === t.key ? 'text-amber-700' : 'text-slate-700'}`}>{t.label}</span>
                      <span className="text-xs text-slate-400 mt-0.5">{t.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  חתימה לסוף תגובה <span className="text-slate-400 font-normal">(אופציונלי)</span>
                </label>
                <div className="relative">
                  <MessageSquare size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="text" value={signature} onChange={e => setSignature(e.target.value)}
                    placeholder={`צוות ${selectedLoc?.title || 'העסק שלך'}`}
                    className="w-full ps-9 pe-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  WhatsApp להתראות <span className="text-slate-400 font-normal">(אופציונלי)</span>
                </label>
                <div className="relative">
                  <Phone size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="tel" value={whatsapp} onChange={e => setWhatsapp(e.target.value)}
                    placeholder="050-0000000" dir="ltr"
                    className="w-full ps-9 pe-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-left focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition" />
                </div>
              </div>

              {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2.5 rounded-xl text-center">{error}</p>}

              <button type="submit" disabled={loading} className="btn-primary mt-1">
                {loading ? 'יוצר חשבון...' : <>סיים והתחל <CheckCircle size={15} /></>}
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  /* ── STEP: done ─────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-[#f7f6f3] flex flex-col items-center justify-center p-5" dir="rtl">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center mb-6"><Logo size="lg" /></div>
        <div className="card p-10 flex flex-col items-center gap-5">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center">
            <CheckCircle size={36} className="text-emerald-500" />
          </div>
          <div>
            <h2 className="font-black text-slate-900 text-2xl">החשבון מוכן!</h2>
            <p className="text-slate-500 text-sm mt-2 leading-relaxed">
              הכל מוגדר ומוכן לשימוש.<br />
              תוכל לסנכרן ביקורות ישירות מהדשבורד.
            </p>
          </div>
          <NextLink href="/dashboard" className="btn-primary w-full text-center">
            כנסו לדשבורד <ArrowLeft size={15} />
          </NextLink>
        </div>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#f7f6f3]">
        <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"/>
      </div>
    }>
      <RegisterPageInner />
    </Suspense>
  )
}
