'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Star, ChevronDown, CheckCircle, Shield, Link2, Inbox, MessageSquareReply, Sparkles, QrCode } from 'lucide-react'
import SiteFooter from '@/components/SiteFooter'
import Logo from '@/components/Logo'

function GoogleLogo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  )
}

const stars = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n)

/* ── Dashboard mockup: one review with its AI reply waiting (sample data) ── */
function DashboardMockup() {
  return (
    <div dir="rtl" className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 w-full flex">
      <div className="hidden md:block bg-slate-900 w-40 flex-shrink-0 p-3">
        <div className="px-2 py-2 mb-4"><Logo size="sm" theme="dark" /></div>
        {['דשבורד', 'סניפים', 'כל הביקורות', 'הגדרות'].map((l, i) => (
          <div key={l} className={`px-2 py-2 rounded-lg mb-0.5 text-[11px] ${i === 2 ? 'bg-amber-500 text-white font-bold' : 'text-slate-400'}`}>{l}</div>
        ))}
      </div>

      <div className="flex-1 p-4 md:p-5 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-black text-slate-900">ביקורות שעוד לא נענו</span>
          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">3 ממתינות</span>
        </div>

        <div className="border border-slate-100 rounded-xl p-3 mb-3">
          <div className="flex items-center gap-2 mb-1.5">
            <GoogleLogo size={14} />
            <span className="text-xs font-bold text-slate-800">דנה כ.</span>
            <span className="text-xs text-amber-400">{stars(2)}</span>
            <span className="text-[10px] text-slate-400 mr-auto">סניף הרצליה · לפני שעה</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed mb-3">חיכינו 40 דקות למנה, והיא הגיעה קרה. חבל, כי בדרך כלל אנחנו נהנים פה.</p>
          <div className="bg-amber-50/60 border border-amber-100 rounded-lg p-2.5">
            <p className="text-[10px] font-bold text-amber-700 mb-1 flex items-center gap-1"><Sparkles size={11} /> תגובה מוכנה</p>
            <p className="text-xs text-slate-700 leading-relaxed">דנה, תודה שכתבת לנו, ומצטערים על ההמתנה ועל המנה. זה לא הסטנדרט שלנו. נשמח שתחזרי אלינו.</p>
          </div>
          <div className="flex gap-2 mt-2.5">
            <span className="text-[11px] font-bold bg-amber-500 text-white rounded-lg px-3 py-1.5">אשר ופרסם ב-Google</span>
            <span className="text-[11px] font-semibold text-slate-600 border border-slate-200 rounded-lg px-3 py-1.5">נסח מחדש</span>
          </div>
        </div>

        <div className="border border-slate-100 rounded-xl p-3 flex items-center gap-2">
          <GoogleLogo size={14} />
          <span className="text-xs font-bold text-slate-800">יוסי ל.</span>
          <span className="text-xs text-amber-400">{stars(5)}</span>
          <span className="text-xs text-slate-500 truncate flex-1">שירות מעולה, נחזור בטוח</span>
          <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1"><Sparkles size={10} /> מוכנה</span>
        </div>
      </div>
    </div>
  )
}

/* ── Hero demo: a review arrives, the AI reply types itself in, one click publishes it ── */
const DEMO_REPLY = 'דנה, תודה שכתבת לנו, ומצטערים על ההמתנה ועל המנה. זה לא הסטנדרט שלנו, ונשמח שתחזרי אלינו.'
const TYPE_START = 18, TYPE_END = TYPE_START + Math.ceil(DEMO_REPLY.length / 2), CLICK = TYPE_END + 10, PUBLISHED = CLICK + 5, CYCLE = PUBLISHED + 30

function HeroDemo() {
  const [t, setT] = useState(PUBLISHED + 10) // first paint shows the finished state
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setT(0)
    const id = setInterval(() => setT(x => (x + 1) % CYCLE), 100)
    return () => clearInterval(id)
  }, [])

  const drafting = t >= 8 && t < TYPE_START
  const typed = DEMO_REPLY.slice(0, Math.max(0, (t - TYPE_START) * 2))
  const pressed = t >= CLICK && t < PUBLISHED
  const published = t >= PUBLISHED

  return (
    <div className="relative w-full max-w-lg mx-auto select-none" aria-hidden="true">
      <div className="absolute -inset-8 bg-amber-200/40 blur-3xl rounded-full" />
      <div dir="rtl" className="relative bg-white rounded-3xl shadow-2xl shadow-slate-900/10 border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/80">
          <Logo size="sm" />
          <span className="text-[11px] font-bold text-amber-700 bg-amber-100 rounded-full px-2.5 py-0.5">
            {published ? '2 ממתינות' : '3 ממתינות'}
          </span>
        </div>

        <div className={`p-5 transition-all duration-500 ${t >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}>
          <div className="flex items-center gap-2 mb-2">
            <GoogleLogo size={18} />
            <span className="text-sm font-bold text-slate-800">דנה כ.</span>
            <span className="text-sm text-amber-400">{stars(2)}</span>
            <span className="text-[11px] text-slate-400 mr-auto">סניף הרצליה · עכשיו</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">חיכינו 40 דקות למנה, והיא הגיעה קרה. חבל, כי בדרך כלל אנחנו נהנים פה.</p>

          <div className={`rounded-2xl p-3.5 min-h-[104px] border ${published ? 'bg-emerald-50 border-emerald-100 transition-colors duration-500' : 'bg-amber-50 border-amber-100'}`}>
            <p className={`text-[11px] font-bold mb-1.5 flex items-center gap-1 ${published ? 'text-emerald-700' : 'text-amber-700'}`}>
              {published ? <><CheckCircle size={12} /> התגובה שלך ב-Google</> : <><Sparkles size={12} /> {drafting ? 'ה-AI מנסח תגובה…' : 'תגובה מוכנה'}</>}
            </p>
            {drafting ? (
              <div className="space-y-2 pt-1">
                <div className="h-2.5 rounded-full bg-amber-200/70 animate-pulse w-full" />
                <div className="h-2.5 rounded-full bg-amber-200/70 animate-pulse w-4/5" />
                <div className="h-2.5 rounded-full bg-amber-200/70 animate-pulse w-3/5" />
              </div>
            ) : (
              <p className="text-sm text-slate-700 leading-relaxed">
                {typed}
                {t >= TYPE_START && t < TYPE_END && <span className="inline-block w-0.5 h-4 bg-amber-500 align-middle animate-pulse mr-0.5" />}
              </p>
            )}
          </div>

          <div className="flex gap-2 mt-4 h-9">
            {published ? (
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 animate-fadeIn">
                <CheckCircle size={16} /> פורסם ב-Google
              </span>
            ) : (
              <>
                <span className={`text-xs font-bold bg-amber-500 text-white rounded-xl px-4 flex items-center transition-transform duration-150 ${pressed ? 'scale-95 bg-amber-600' : ''} ${t < TYPE_END ? 'opacity-50' : ''}`}>
                  אשר ופרסם ב-Google
                </span>
                <span className="text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl px-4 flex items-center">עריכה</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Section with a big product picture; sides alternate ── */
function Showcase({ eyebrow, title, text, points, flip, children }) {
  return (
    <section className="py-20 md:py-28 px-6">
      <div className={`max-w-6xl mx-auto flex flex-col gap-12 lg:gap-20 items-center ${flip ? 'lg:flex-row-reverse' : 'lg:flex-row'}`}>
        <div className="flex-1 text-right">
          <p className="text-amber-600 font-bold text-sm mb-3">{eyebrow}</p>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight mb-4">{title}</h2>
          <p className="text-lg text-slate-500 leading-relaxed mb-6">{text}</p>
          <ul className="space-y-3">
            {points.map(p => (
              <li key={p} className="flex items-start gap-2.5 text-slate-700">
                <CheckCircle size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex-1 w-full">{children}</div>
      </div>
    </section>
  )
}

/* ── Branch analytics mockup (sample data) ── */
function BranchesMockup() {
  const rows = [
    { b: 'באר שבע', r: '3.9', n: 212, reply: 41 },
    { b: 'חיפה',    r: '4.3', n: 380, reply: 78 },
    { b: 'הרצליה',  r: '4.5', n: 524, reply: 92 },
    { b: 'תל אביב', r: '4.7', n: 911, reply: 96 },
  ]
  return (
    <div dir="rtl" className="bg-white rounded-3xl shadow-2xl shadow-slate-900/10 border border-slate-200 p-5" aria-hidden="true">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-black text-slate-900">סניפים</span>
        <span className="text-[11px] text-slate-400">החלשים קודם</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-6 text-[11px] text-slate-400 px-3 pb-2">
        <span>סניף</span><span>דירוג</span><span className="w-24">אחוז מענה</span>
      </div>
      {rows.map((x, i) => (
        <div key={x.b} className={`grid grid-cols-[1fr_auto_auto] gap-x-6 items-center px-3 py-3 rounded-xl ${i === 0 ? 'bg-rose-50' : ''}`}>
          <span className="text-sm font-bold text-slate-800">{x.b}<span className="block text-[11px] font-normal text-slate-400">{x.n} ביקורות</span></span>
          <span className="text-sm font-black text-slate-900">{x.r} <span className="text-amber-400">★</span></span>
          <span className="w-24 flex items-center gap-2">
            <span className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <span className={`block h-full rounded-full ${x.reply < 50 ? 'bg-rose-400' : 'bg-emerald-400'}`} style={{ width: `${x.reply}%` }} />
            </span>
            <span className="text-[11px] text-slate-500 w-7">{x.reply}%</span>
          </span>
        </div>
      ))}
    </div>
  )
}

/* ── Alert mockup: the email that arrives for a 1-3★ review ── */
function AlertMockup() {
  return (
    <div className="relative mx-auto w-64 h-[420px] rounded-[2.75rem] bg-slate-900 p-3 shadow-2xl shadow-slate-900/20" aria-hidden="true">
      <div className="h-full rounded-[2.25rem] bg-gradient-to-b from-slate-700 to-slate-800 pt-14 px-3" dir="rtl">
        <p className="text-center text-white/80 text-4xl font-light mb-8" dir="ltr">09:41</p>
        <div className="bg-white/90 backdrop-blur rounded-2xl p-3 shadow-lg">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-[18px] h-[18px] rounded-md bg-gradient-to-br from-amber-400 to-orange-500 text-white text-[10px] flex items-center justify-center">★</span>
            <span className="text-[11px] font-bold text-slate-800">myReviewGate</span>
            <span className="text-[10px] text-slate-400 mr-auto">עכשיו</span>
          </div>
          <p className="text-xs font-bold text-slate-900">ביקורת 2★ חדשה · סניף הרצליה</p>
          <p className="text-[11px] text-slate-600 leading-snug">"חיכינו 40 דקות למנה, והיא הגיעה קרה…"</p>
        </div>
      </div>
    </div>
  )
}

/* ── Main Page ─────────────────────────────────────────── */
export default function HomePage() {
  const [scrolled, setScrolled]     = useState(false)
  const [activeHref, setActiveHref] = useState('#')
  const [mobileMenu, setMobileMenu] = useState(false)

  useEffect(() => {
    const fn = () => {
      setScrolled(window.scrollY > 20)
      // Highlight the last section whose top has passed under the fixed header.
      const passed = ['#features', '#how', '#pricing'].filter(h => document.querySelector(h)?.getBoundingClientRect().top <= 120)
      setActiveHref(passed.length ? passed.reduce((a, b) => document.querySelector(a).getBoundingClientRect().top > document.querySelector(b).getBoundingClientRect().top ? a : b) : '#')
    }
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  const navLinks = [
    { label:'בית',          href:'#'         },
    { label:'יתרונות',      href:'#features' },
    { label:'איך זה עובד', href:'#how'      },
    { label:'תמחור',        href:'#pricing'  },
    { label:'צור קשר',     href:'/contact'  },
  ]

  return (
    <div className="min-h-screen bg-white" dir="rtl">

      {/* ── NAV ── */}
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur shadow-sm border-b border-slate-100' : 'bg-white/90 backdrop-blur'}`}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-6">
          <Link href="/" className="flex-shrink-0"><Logo size="md" /></Link>

          {/* Desktop nav — centered */}
          <nav className="hidden md:flex items-center gap-7 flex-1 justify-center">
            {navLinks.map(l => (
              <a key={l.label} href={l.href}
                className={`text-sm font-medium transition ${l.href === activeHref ? 'text-amber-600 font-bold' : 'text-slate-600 hover:text-amber-600'}`}>
                {l.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="hidden md:flex items-center gap-3 flex-shrink-0 mr-auto">
            <Link href="/login"
              className="text-sm font-semibold text-slate-700 border border-slate-300 hover:border-amber-400 hover:text-amber-600 px-5 py-2 rounded-xl transition">
              כניסה
            </Link>
            <Link href="/register"
              className="text-sm font-bold bg-amber-500 hover:bg-amber-400 text-white px-5 py-2.5 rounded-xl transition shadow-sm shadow-amber-200">
              הירשם
            </Link>
          </div>

          {/* Mobile: sign-up stays visible, the rest is in the menu */}
          <Link href="/register" className="md:hidden mr-auto text-sm font-bold bg-amber-500 text-white px-4 py-2 rounded-xl">הירשם</Link>
          <button className="md:hidden p-2 rounded-xl hover:bg-slate-100" onClick={() => setMobileMenu(m => !m)}>
            <ChevronDown size={20} className={`text-slate-600 transition-transform ${mobileMenu ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {mobileMenu && (
          <div className="md:hidden bg-white border-t border-slate-100 px-6 py-4 flex flex-col gap-3">
            {navLinks.map(l => (
              <a key={l.label} href={l.href} onClick={() => setMobileMenu(false)}
                className="text-sm text-slate-600 font-medium py-1">{l.label}</a>
            ))}
            <div className="flex gap-3 pt-2 border-t border-slate-100">
              <Link href="/login" className="flex-1 text-center text-sm font-semibold text-slate-700 py-2.5 rounded-xl border border-slate-200">כניסה</Link>
              <Link href="/register" className="flex-1 text-center text-sm font-bold bg-amber-500 text-white py-2.5 rounded-xl">הירשם</Link>
            </div>
          </div>
        )}
      </header>

      {/* ── HERO ── */}
      <section className="pt-32 md:pt-40 pb-20 px-6 bg-gradient-to-b from-amber-50/60 via-white to-white overflow-hidden">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-14 lg:gap-16">
          <div className="flex-1 text-center lg:text-right">
            <p className="text-amber-600 font-bold text-sm mb-4">ניהול מוניטין חכם לעסקים</p>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 leading-tight mb-6">
              <span className="lg:whitespace-nowrap">כל ביקורות Google שלך.</span><br />
              <span className="text-amber-500">בדשבורד חכם אחד.</span>
            </h1>
            <p className="text-lg text-slate-500 max-w-xl mx-auto lg:mx-0 leading-relaxed mb-8">
              לכל ביקורת חדשה כבר מחכה תגובה שה-AI ניסח בסגנון של העסק. מאשרים בקליק, והיא מתפרסמת ב-Google.
            </p>
            <div className="flex gap-3 justify-center lg:justify-start flex-wrap">
              <Link href="/register" className="bg-amber-500 hover:bg-amber-400 text-white font-bold px-8 py-4 rounded-2xl transition shadow-lg shadow-amber-200">
                הירשם
              </Link>
              <a href="#how" className="text-slate-700 font-bold px-8 py-4 rounded-2xl border border-slate-200 hover:border-amber-400 transition">
                איך זה עובד
              </a>
            </div>
          </div>
          <div className="flex-1 w-full">
            <HeroDemo />
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-24 px-6 bg-slate-50" id="how">
        <div className="max-w-5xl mx-auto text-center">
          <p className="text-amber-600 font-bold text-sm mb-3 uppercase tracking-widest">איך זה עובד</p>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">שלושה צעדים לניהול כל הביקורות</h2>
          <p className="text-slate-500 mb-14 max-w-lg mx-auto">ההגדרה לוקחת דקות. התוצאות נמשכות לנצח.</p>
          <div className="grid md:grid-cols-3 gap-6 text-right">
            {[
              { n:'01', Icon: Link2, t:'מחברים את Google', d:'מתחברים עם חשבון Google Business של העסק. כל הסניפים שמנוהלים בו נכנסים לדשבורד.' },
              { n:'02', Icon: Inbox, t:'כל הביקורות במקום אחד', d:'ביקורות מכל הסניפים בדשבורד אחד, עם סינון לפי סניף וביקורות שעוד לא נענו.' },
              { n:'03', Icon: MessageSquareReply, t:'עונים בקליק', d:'AI מציע תגובה, אתם עורכים ומאשרים, והתגובה מתפרסמת ב-Google. שום תגובה לא מתפרסמת בלי אישור.' },
            ].map(s => (
              <div key={s.n} className="relative bg-white border border-slate-100 rounded-3xl p-8 shadow-sm hover:shadow-md transition">
                <div className="absolute top-6 left-6 text-slate-100 text-5xl font-black select-none">{s.n}</div>
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4 bg-amber-50 text-amber-600">
                  <s.Icon size={20} />
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-2">{s.t}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <div id="features">
        <Showcase
          eyebrow="תגובות"
          title="תגובה מחכה לכל ביקורת, עוד לפני שנכנסתם"
          text="ה-AI כותב בסגנון של העסק שלך. אתם רק מאשרים או עורכים."
          points={['שום דבר לא מתפרסם בלי אישור', 'מתאים את הטון לביקורת טובה או גרועה', 'מתפרסם ישר ב-Google, בלי להיכנס אליו']}
        >
          <DashboardMockup />
        </Showcase>

        <div className="bg-slate-50">
          <Showcase
            flip
            eyebrow="סניפים"
            title="רואים מיד איזה סניף צריך עזרה"
            text="דירוג, כמות ביקורות, אחוז מענה וזמן מענה לכל סניף. החלשים מופיעים ראשונים."
            points={['כל הסניפים של חשבון Google אחד', 'מנהל סניף רואה רק את הסניף שלו', 'שעות פתיחה ושעות חג לכמה סניפים יחד']}
          >
            <BranchesMockup />
          </Showcase>
        </div>

        <Showcase
          eyebrow="התראות"
          title="ביקורת שלילית? אתם יודעים מיד"
          text="ביקורת של 1 עד 3 כוכבים מגיעה אליכם במייל ברגע שהיא נכנסת, כדי לענות מהר."
          points={['לבעלים ולמנהל של אותו סניף', 'וואטסאפ בקרוב']}
        >
          <AlertMockup />
        </Showcase>

        <div className="bg-slate-50">
          <Showcase
            flip
            eyebrow="ליד הקופה"
            title="הצמדה אחת, והלקוח כבר כותב בגוגל"
            text="הלקוח מצמיד את הטלפון לסטנד או סורק את ה-QR, ונפתח לו דף שמוביל לביקורת של הסניף ב-Google. הביקורת מגיעה אליכם עם תגובה מוכנה."
            points={['עובד עם תג NFC ועם קוד QR', 'כל לקוח מגיע לכפתור הביקורת, בלי סינון', 'תגובת AI מחכה לאישור שלכם']}
          >
            {/* Silent loop made in Remotion; reduced motion gets the still. */}
            <video src="/stand-loop.mp4" poster="/stand-loop.jpg" autoPlay muted loop playsInline aria-hidden="true"
              className="w-full max-w-md mx-auto rounded-3xl shadow-2xl shadow-slate-900/10 motion-reduce:hidden" />
            <img src="/stand-loop.jpg" alt="" className="hidden motion-reduce:block w-full max-w-md mx-auto rounded-3xl shadow-2xl shadow-slate-900/10" />
          </Showcase>
        </div>

        <div className="max-w-6xl mx-auto px-6 pb-24 grid sm:grid-cols-2 gap-5 text-right">
          {[
            { Icon: QrCode, t:'QR לכל סניף', d:'קוד QR שמוביל ישר לביקורת ב-Google של הסניף. להורדה ולהדפסה.' },
            { Icon: Shield, t:'מאובטח', d:'התחברות ל-Google דרך OAuth, בלי לשמור את הסיסמה שלך. אפשר לנתק בכל רגע.' },
          ].map(f => (
            <div key={f.t} className="flex gap-4 bg-white rounded-2xl p-6 border border-slate-100">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-amber-50 text-amber-600 flex-shrink-0">
                <f.Icon size={20} />
              </div>
              <div>
                <h3 className="font-black text-slate-900 mb-1">{f.t}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── PRICING ── */}
      <section className="py-24 px-6 bg-slate-50" id="pricing">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-amber-600 font-bold text-sm mb-3 uppercase tracking-widest">תמחור</p>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">פשוט ושקוף</h2>
          <p className="text-slate-500 mb-12">צור קשר לקבלת הצעת מחיר מותאמת לעסק שלך</p>
          <div className="grid md:grid-cols-2 gap-6 text-right">
            {[
              { name:'בסיסי',    price:'צור קשר', features:['קישור NFC/QR יחיד','דשבורד בסיסי','עד 100 סריקות לחודש','תמיכה במייל'],                                           highlight:false },
              { name:'מקצועי', price:'צור קשר', features:['קישורים מרובים','אנליטיקה מתקדמת','סריקות ללא הגבלה','קישורים מותאמים (וולט, אינסטגרם...)','תמיכה מועדפת'], highlight:true  },
            ].map(p => (
              <div key={p.name} className={`rounded-3xl p-8 border flex flex-col ${p.highlight ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100 shadow-sm'}`}>
                <h3 className={`font-black text-xl mb-1 ${p.highlight ? 'text-white' : 'text-slate-900'}`}>{p.name}</h3>
                <p className={`text-3xl font-black mb-6 ${p.highlight ? 'text-amber-300' : 'text-amber-500'}`}>{p.price}</p>
                <ul className="flex flex-col gap-2.5 mb-8 flex-1">
                  {p.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm">
                      <CheckCircle size={15} className={p.highlight ? 'text-amber-400' : 'text-emerald-500'} />
                      <span className={p.highlight ? 'text-slate-200' : 'text-slate-600'}>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/contact"
                  className={`block text-center py-3 rounded-2xl font-bold text-sm transition ${
                    p.highlight ? 'bg-amber-400 hover:bg-amber-300 text-white' : 'bg-slate-800 text-white hover:bg-slate-700'
                  }`}>
                  צור קשר
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-6 bg-slate-900 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="flex justify-center gap-1 mb-6">
            {[1,2,3,4,5].map(i => <Star key={i} size={24} className="fill-amber-400 text-amber-400" />)}
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">מוכן להתחיל?</h2>
          <p className="text-slate-400 mb-10">הצטרף לעסקים שכבר מנהלים את המוניטין שלהם בחכמה.</p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link href="/register"
              className="bg-amber-500 hover:bg-amber-400 text-white font-bold px-10 py-4 rounded-2xl transition shadow-lg shadow-amber-900/40">
              הירשם
            </Link>
            <Link href="/login"
              className="bg-white/10 hover:bg-white/20 text-white font-bold px-10 py-4 rounded-2xl transition border border-white/10">
              כניסה
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter dir="rtl" />
    </div>
  )
}
