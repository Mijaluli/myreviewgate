'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Star, ChevronDown, CheckCircle, Link2, Inbox, MessageSquareReply, Sparkles, Plus, Minus, Building2, UserRound, Nfc, ShieldCheck, BarChart3, CalendarClock, Users, BellRing, RefreshCw } from 'lucide-react'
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

/* ── Platform: one system, three roles (sample data) ── */
const HOLIDAY_BRANCHES = ['תל אביב', 'הרצליה', 'חיפה', 'באר שבע', 'ראשון לציון']

function OwnerMockup() {
  const [done, setDone] = useState(HOLIDAY_BRANCHES.length)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setDone(0)
    const id = setInterval(() => setDone(d => (d + 1) % (HOLIDAY_BRANCHES.length + 4)), 700)
    return () => clearInterval(id)
  }, [])
  return (
    <div dir="rtl" className="bg-white rounded-3xl shadow-2xl shadow-black/30 p-5 text-right" aria-hidden="true">
      <div className="grid grid-cols-3 gap-2 mb-5">
        {[['4.5', 'דירוג הרשת', '★'], ['89%', 'אחוז מענה', ''], ['3 ש׳', 'זמן מענה', '']].map(([v, l, s]) => (
          <div key={l} className="bg-slate-50 rounded-2xl p-3">
            <p className="text-lg font-black text-slate-900">{v}{s && <span className="text-amber-400"> {s}</span>}</p>
            <p className="text-[11px] text-slate-400">{l}</p>
          </div>
        ))}
      </div>
      <div className="border border-slate-100 rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-1">
          <CalendarClock size={16} className="text-amber-500" />
          <span className="text-sm font-black text-slate-900">שעות חג לכל הרשת</span>
        </div>
        <p className="text-xs text-slate-500 mb-3">ערב ראש השנה · <span dir="ltr">08:00–14:00</span> · {HOLIDAY_BRANCHES.length} סניפים</p>
        {HOLIDAY_BRANCHES.map((b, i) => (
          <div key={b} className="flex items-center justify-between py-1.5 border-t border-slate-50 text-xs">
            <span className="font-bold text-slate-700">{b}</span>
            {i < Math.min(done, HOLIDAY_BRANCHES.length)
              ? <span className="text-emerald-600 font-bold flex items-center gap-1"><CheckCircle size={13} /> עודכן ב-Google</span>
              : <span className="text-slate-300">ממתין…</span>}
          </div>
        ))}
      </div>
    </div>
  )
}

function ManagerMockup() {
  return (
    <div className="relative mx-auto w-64 rounded-[2.75rem] bg-slate-950 p-2.5 shadow-2xl shadow-black/40 ring-1 ring-white/10" aria-hidden="true">
      <div dir="rtl" className="rounded-[2.25rem] bg-slate-50 overflow-hidden text-right">
        <div className="bg-white px-4 pt-8 pb-3 border-b border-slate-100">
          <p className="text-[10px] text-slate-400">שלום, רון</p>
          <p className="text-sm font-black text-slate-900">סניף חיפה</p>
          <div className="flex gap-1.5 mt-2">
            <span className="text-[10px] font-bold bg-amber-50 text-amber-700 rounded-full px-2 py-0.5">4.3 ★</span>
            <span className="text-[10px] font-bold bg-rose-50 text-rose-600 rounded-full px-2 py-0.5">2 ממתינות</span>
          </div>
        </div>
        <div className="p-3">
          <div className="bg-white rounded-2xl p-3 shadow-sm">
            <div className="flex items-center gap-1.5 mb-1">
              <GoogleLogo size={12} />
              <span className="text-[11px] font-bold text-slate-800">מיכל ש.</span>
              <span className="text-[11px] text-amber-400">{stars(3)}</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-snug mb-2">האוכל טוב, אבל המוזיקה הייתה חזקה מדי ולא הצלחנו לדבר.</p>
            <div className="bg-amber-50 rounded-xl p-2 mb-2">
              <p className="text-[9px] font-bold text-amber-700 mb-0.5 flex items-center gap-1"><Sparkles size={9} /> תגובה מוכנה</p>
              <p className="text-[10.5px] text-slate-700 leading-snug">מיכל, תודה על ההערה. כבר הנמכנו את המוזיקה בערבים, ונשמח לראות אותך שוב.</p>
            </div>
            <span className="block text-center text-[11px] font-bold bg-amber-500 text-white rounded-xl py-2">אשר ופרסם ב-Google</span>
          </div>
          <p className="text-[10px] text-slate-400 text-center mt-3 mb-2">רואה רק את סניף חיפה</p>
        </div>
      </div>
    </div>
  )
}

function CounterMockup() {
  const rows = [['הצמדות לסטנד', 214, 100, 'bg-slate-300'], ['הגיעו לביקורת ב-Google', 131, 61, 'bg-amber-400'], ['יצאו בלי לפעול', 83, 39, 'bg-slate-200']]
  return (
    <div dir="rtl" className="bg-white rounded-3xl shadow-2xl shadow-black/30 p-5 text-right" aria-hidden="true">
      <div className="flex items-center justify-between mb-5">
        <span className="text-sm font-black text-slate-900">הסטנד בסניף הרצליה</span>
        <span className="text-[11px] text-slate-400">30 ימים אחרונים</span>
      </div>
      {rows.map(([l, n, w, c]) => (
        <div key={l} className="mb-4">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="font-bold text-slate-700">{l}</span>
            <span className="font-black text-slate-900 tabular-nums">{n}</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-full ${c}`} style={{ width: `${w}%` }} />
          </div>
        </div>
      ))}
      <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-3 flex items-center gap-1.5"><Nfc size={13} /> סטנד וקישור נפרדים לכל סניף</p>
    </div>
  )
}

const ROLES = [
  { key: 'owner', Icon: Building2, tab: 'בעלים ומטה', title: 'כל הרשת על מסך אחד',
    text: 'רואים מי מוביל, מי נחלש ואיפה ביקורות מחכות בלי מענה. ומשם מעדכנים את Google לכל הסניפים בבת אחת.',
    points: ['דירוג, אחוז מענה וזמן מענה לכל סניף', 'שעות פתיחה, שעות חג, טלפון ואתר לכמה סניפים יחד', 'טון תגובה אחד לכל הרשת', 'כל הביקורות לאקסל בקליק'],
    Mockup: OwnerMockup },
  { key: 'manager', Icon: UserRound, tab: 'מנהלי סניפים', title: 'כל מנהל מטפל בסניף שלו',
    text: 'למנהל הסניף יש כניסה משלו, והוא רואה רק את הביקורות של הסניף שלו. ביקורת שלילית מגיעה אליו מיד, עם תגובה שכבר מחכה.',
    points: ['כניסה אישית לכל מנהל סניף', 'רואה רק את הסניף שלו, לא את כל הרשת', 'התראה במייל על ביקורת של 1 עד 3 כוכבים', 'מאשר תגובה גם מהטלפון'],
    Mockup: ManagerMockup },
  { key: 'counter', Icon: Nfc, tab: 'ליד הקופה', title: 'הלקוח המרוצה כותב עכשיו, לא מחר',
    text: 'סטנד NFC בכל סניף. הלקוח מצמיד את הטלפון ומגיע ישר לביקורת של אותו סניף ב-Google. בדשבורד רואים כמה הצמידו וכמה הגיעו לביקורת.',
    points: ['סטנד וקישור נפרדים לכל סניף', 'בלי אפליקציה ובלי לסרוק', 'נתוני הצמדות לפי סניף'],
    Mockup: CounterMockup },
]

function PlatformSection() {
  const [active, setActive] = useState('owner')
  const role = ROLES.find(r => r.key === active)
  return (
    <section id="platform" className="py-24 md:py-28 px-6 bg-slate-900 text-white overflow-hidden relative">
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-amber-500/10 blur-3xl rounded-full" />
      <div className="relative max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-amber-400 font-bold text-sm mb-3">לא רק ביקורות</p>
          <h2 className="text-3xl md:text-5xl font-black leading-tight mb-5">מערכת אחת לכל הרשת.<br /><span className="text-amber-400">מהמטה ועד הקופה.</span></h2>
          <p className="text-lg text-slate-400 leading-relaxed">בעלים רואים את כל התמונה. מנהלי סניפים מטפלים רק בשלהם. ולקוחות מרוצים מגיעים ל-Google בהצמדה אחת.</p>
        </div>

        <div role="tablist" className="flex justify-center gap-2 mb-12 flex-wrap">
          {ROLES.map(r => (
            <button key={r.key} role="tab" aria-selected={r.key === active} onClick={() => setActive(r.key)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition ${r.key === active ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>
              <r.Icon size={16} /> {r.tab}
            </button>
          ))}
        </div>

        <div key={role.key} className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20 lg:min-h-[440px] animate-fadeIn">
          <div className="flex-1 text-right">
            <h3 className="text-2xl md:text-3xl font-black mb-4">{role.title}</h3>
            <p className="text-lg text-slate-400 leading-relaxed mb-6">{role.text}</p>
            <ul className="space-y-3">
              {role.points.map(p => (
                <li key={p} className="flex items-start gap-2.5 text-slate-200">
                  <CheckCircle size={18} className="text-amber-400 flex-shrink-0 mt-0.5" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex-1 w-full max-w-md"><role.Mockup /></div>
        </div>
      </div>
    </section>
  )
}

/* ── Everything that comes with the subscription ── */
const INCLUDED = [
  { Icon: Sparkles,      t: 'תגובות AI בסגנון שלכם',   d: 'כותבים פעם אחת איך העסק מדבר, וה-AI עונה ככה.' },
  { Icon: ShieldCheck,   t: 'שום דבר לא מתפרסם לבד',   d: 'כל תגובה מחכה לאישור שלכם.' },
  { Icon: BarChart3,     t: 'ביצועים לפי סניף',         d: 'דירוג, אחוז מענה וזמן מענה, החלשים קודם.' },
  { Icon: CalendarClock, t: 'עדכון Google בבת אחת',     d: 'שעות, שעות חג, טלפון ואתר לכמה סניפים.' },
  { Icon: Users,         t: 'הרשאות לפי תפקיד',         d: 'בעלים רואים הכול, מנהל רואה את הסניף שלו.' },
  { Icon: BellRing,      t: 'התראה על ביקורת שלילית',   d: 'במייל, ברגע שהיא נכנסת. וואטסאפ בקרוב.' },
  { Icon: Nfc,           t: 'סטנד NFC עם נתונים',       d: 'כמה הצמידו וכמה הגיעו לביקורת.' },
  { Icon: RefreshCw,     t: 'סנכרון אוטומטי',           d: 'ביקורות חדשות נכנסות כל יום, לבד.' },
]

function IncludedGrid() {
  return (
    <section className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-amber-600 font-bold text-sm mb-3">הכול כלול</p>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">כל מה שצריך כדי לנהל מוניטין.<br />במנוי אחד.</h2>
          <p className="text-slate-500">בלי תוספות ובלי חבילות. כל סניף מקבל הכול.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {INCLUDED.map(f => (
            <div key={f.t} className="group bg-white border border-slate-100 rounded-3xl p-6 hover:border-amber-200 hover:shadow-lg hover:shadow-amber-100/50 hover:-translate-y-0.5 transition">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4 group-hover:bg-amber-500 group-hover:text-white transition">
                <f.Icon size={20} />
              </div>
              <h3 className="font-black text-slate-900 mb-1.5">{f.t}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{f.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Pricing Calculator ─────────────────────────────────── */
function PricingCalculator() {
  const [branches, setBranches] = useState(1)

  useEffect(() => {
    try { const s = localStorage.getItem('branches'); if (s) setBranches(parseInt(s,10)||1) } catch {}
  }, [])

  const perBranch = branches >= 3 ? 99 : 130
  const total = branches * perBranch

  function change(n) {
    const v = Math.max(1, Math.min(20, n))
    setBranches(v)
    try { localStorage.setItem('branches', v) } catch {}
  }

  return (
    <section className="py-24 px-6 bg-slate-50" id="pricing" dir="rtl">
      <div className="max-w-lg mx-auto text-center">
        <p className="text-amber-600 font-bold text-sm mb-3 uppercase tracking-widest">מחשבון מחיר</p>
        <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">כמה עסקים אתם מנהלים?</h2>
        <p className="text-slate-500 mb-10">בחרו את מספר העסקים ונראה לכם את המחיר המדויק</p>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-10 flex flex-col items-center gap-8">

          {/* Counter */}
          <div className="flex items-center gap-8">
            <button onClick={() => change(branches + 1)} disabled={branches >= 20}
              className="w-12 h-12 rounded-full border-2 border-slate-200 flex items-center justify-center text-slate-500 hover:border-amber-400 hover:text-amber-500 transition disabled:opacity-25 disabled:cursor-not-allowed">
              <Plus size={18} />
            </button>
            <div className="text-center">
              <span className="text-7xl font-black text-amber-500 tabular-nums leading-none">{branches}</span>
              <p className="text-sm text-slate-400 mt-2">עסקים</p>
            </div>
            <button onClick={() => change(branches - 1)} disabled={branches <= 1}
              className="w-12 h-12 rounded-full border-2 border-slate-200 flex items-center justify-center text-slate-500 hover:border-amber-400 hover:text-amber-500 transition disabled:opacity-25 disabled:cursor-not-allowed">
              <Minus size={18} />
            </button>
          </div>

          {/* Price */}
          <div className="w-full bg-slate-50 rounded-2xl p-6 border border-slate-100 text-center">
            <p className="text-slate-400 text-sm mb-1">סה&quot;כ לחודש</p>
            <p className="text-5xl font-black text-slate-900">₪{total}</p>
            <p className="text-slate-400 text-sm mt-2">₪{perBranch} לעסק · {branches} {branches === 1 ? 'עסק' : 'עסקים'}</p>
            {branches >= 3 && (
              <p className="text-emerald-600 text-xs font-bold mt-2">מ-3 עסקים ומעלה — ₪99 במקום ₪130</p>
            )}
          </div>

          <Link href="/register?from=pricing"
            className="w-full bg-amber-500 hover:bg-amber-400 text-white font-black text-base py-4 rounded-2xl transition text-center block">
            התחילו עכשיו
          </Link>
          <p className="text-slate-400 text-xs -mt-4">ביטול בכל עת</p>
        </div>
      </div>
    </section>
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
      const passed = ['#platform', '#how', '#features', '#pricing'].filter(h => document.querySelector(h)?.getBoundingClientRect().top <= 120)
      setActiveHref(passed.length ? passed.reduce((a, b) => document.querySelector(a).getBoundingClientRect().top > document.querySelector(b).getBoundingClientRect().top ? a : b) : '#')
    }
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  const navLinks = [
    { label:'בית',          href:'#'         },
    { label:'לרשתות',       href:'#platform' },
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

      {/* ── PLATFORM ── */}
      <PlatformSection />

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
            text="הלקוח מצמיד את הטלפון לסטנד, ונפתח לו דף שמוביל לביקורת של הסניף ב-Google. הביקורת מגיעה אליכם עם תגובה מוכנה."
            points={['בלי אפליקציה ובלי לסרוק', 'כל לקוח מגיע לכפתור הביקורת, בלי סינון', 'תגובת AI מחכה לאישור שלכם']}
          >
            {/* Silent loop of the full flow (tap, review, AI reply); reduced motion gets the still. */}
            <video src="/ad-demo.mp4" poster="/ad-demo.jpg" autoPlay muted loop playsInline aria-hidden="true"
              className="w-full max-w-xs mx-auto rounded-3xl shadow-2xl shadow-slate-900/10 motion-reduce:hidden" />
            <img src="/ad-demo.jpg" alt="" className="hidden motion-reduce:block w-full max-w-xs mx-auto rounded-3xl shadow-2xl shadow-slate-900/10" />
          </Showcase>
        </div>

      </div>

      <IncludedGrid />

      {/* ── PRICING ── */}
      <PricingCalculator />


      <SiteFooter dir="rtl" />
    </div>
  )
}
