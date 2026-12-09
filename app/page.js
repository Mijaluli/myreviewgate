'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { ChevronDown, CheckCircle, Link2, Inbox, MessageSquareReply, Sparkles, Plus, Minus, Building2, UserRound, Nfc, CalendarClock, RefreshCw, FileSpreadsheet, Languages } from 'lucide-react'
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

/* ── Hero dashboard (sample data): first paint is complete, then each review gets its reply written, approved and published ── */
const HERO_REVIEWS = [
  { name: 'דנה כ.', stars: 2, branch: 'סניף הרצליה', text: 'חיכינו 40 דקות למנה, והיא הגיעה קרה. חבל, כי בדרך כלל אנחנו נהנים פה.',
    reply: 'דנה, תודה שכתבת לנו, ומצטערים על ההמתנה ועל המנה. זה לא הסטנדרט שלנו, ונשמח שתחזרי אלינו.' },
  { name: 'יוסי ל.', stars: 5, branch: 'סניף חיפה', text: 'שירות מעולה ואוכל מדהים. נחזור בטוח!',
    reply: 'יוסי, איזה כיף לקרוא! תודה רבה, מחכים לראות אותך שוב בחיפה.' },
  { name: 'רונית א.', stars: 4, branch: 'סניף תל אביב', text: 'מקום נעים ואוכל טעים, רק היה קצת רועש בערב.',
    reply: 'רונית, תודה על המילים הטובות ועל ההערה. נדאג שיהיה שקט ונעים יותר בערבים.' },
]
const DRAFT = 6, CHARS_PER_TICK = 3
const typedEnd = r => DRAFT + Math.ceil(r.reply.length / CHARS_PER_TICK)

function DashboardMockup() {
  const [{ i, t }, setStep] = useState({ i: 0, t: typedEnd(HERO_REVIEWS[0]) }) // first paint: reply already written
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setStep(({ i, t }) =>
      t + 1 >= typedEnd(HERO_REVIEWS[i]) + 40 ? { i: (i + 1) % HERO_REVIEWS.length, t: 0 } : { i, t: t + 1 }), 100)
    return () => clearInterval(id)
  }, [])

  const r = HERO_REVIEWS[i], next = HERO_REVIEWS[(i + 1) % HERO_REVIEWS.length]
  const end = typedEnd(r)
  const drafting = t < DRAFT
  const typing = t >= DRAFT && t < end
  const pressed = t >= end + 14 && t < end + 17
  const published = t >= end + 17

  return (
    <div dir="rtl" className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 w-full flex">
      <div className="hidden md:block bg-slate-900 w-40 flex-shrink-0 p-3">
        <div className="px-2 py-2 mb-4"><Logo size="sm" theme="dark" /></div>
        {['דשבורד', 'סניפים', 'כל הביקורות', 'הגדרות'].map((l, n) => (
          <div key={l} className={`px-2 py-2 rounded-lg mb-0.5 text-[11px] ${n === 2 ? 'bg-amber-500 text-white font-bold' : 'text-slate-400'}`}>{l}</div>
        ))}
      </div>

      <div className="flex-1 p-4 md:p-5 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-black text-slate-900">ביקורות שעוד לא נענו</span>
          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">{published ? '2 ממתינות' : '3 ממתינות'}</span>
        </div>

        <div key={i} className="border border-slate-100 rounded-xl p-3 mb-3 animate-fadeIn">
          <div className="flex items-center gap-2 mb-1.5">
            <GoogleLogo size={14} />
            <span className="text-xs font-bold text-slate-800">{r.name}</span>
            <span className="text-xs text-amber-400">{stars(r.stars)}</span>
            <span className="text-[10px] text-slate-400 mr-auto">{r.branch} · עכשיו</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed mb-3">{r.text}</p>
          <div className={`rounded-lg p-2.5 border min-h-[72px] transition-colors duration-500 ${published ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50/60 border-amber-100'}`}>
            <p className={`text-[10px] font-bold mb-1 flex items-center gap-1 ${published ? 'text-emerald-700' : 'text-amber-700'}`}>
              {published ? <><CheckCircle size={11} /> התגובה שלכם ב-Google</> : <><Sparkles size={11} /> {drafting ? 'ה-AI מנסח תגובה…' : 'תגובה מוכנה'}</>}
            </p>
            {drafting ? (
              <div className="space-y-1.5 pt-1">
                <div className="h-2 rounded-full bg-amber-200/70 animate-pulse w-full" />
                <div className="h-2 rounded-full bg-amber-200/70 animate-pulse w-3/4" />
              </div>
            ) : (
              <p className="text-xs text-slate-700 leading-relaxed">
                {typing ? r.reply.slice(0, (t - DRAFT) * CHARS_PER_TICK) : r.reply}
                {typing && <span className="inline-block w-0.5 h-3.5 bg-amber-500 align-middle animate-pulse mr-0.5" />}
              </p>
            )}
          </div>
          <div className="flex gap-2 mt-2.5 h-7">
            {published ? (
              <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 animate-fadeIn"><CheckCircle size={14} /> פורסם ב-Google</span>
            ) : (
              <>
                <span className={`text-[11px] font-bold text-white rounded-lg px-3 flex items-center transition duration-150 ${pressed ? 'bg-amber-600 scale-95' : 'bg-amber-500'} ${drafting || typing ? 'opacity-50' : ''}`}>אשר ופרסם ב-Google</span>
                <span className="text-[11px] font-semibold text-slate-600 border border-slate-200 rounded-lg px-3 flex items-center">נסח מחדש</span>
              </>
            )}
          </div>
        </div>

        <div className="border border-slate-100 rounded-xl p-3 flex items-center gap-2">
          <GoogleLogo size={14} />
          <span className="text-xs font-bold text-slate-800 flex-shrink-0">{next.name}</span>
          <span className="text-xs text-amber-400 flex-shrink-0">{stars(next.stars)}</span>
          <span className="text-xs text-slate-500 truncate flex-1 min-w-0">{next.text}</span>
          <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 flex-shrink-0 whitespace-nowrap"><Sparkles size={10} /> מוכנה</span>
        </div>
      </div>
    </div>
  )
}

/* ── The full-flow video (tap, review, AI reply): starts from the top each time it comes into view ── */
function StandVideo() {
  const ref = useRef(null)
  useEffect(() => {
    const v = ref.current
    if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { v.currentTime = 0; v.play().catch(() => v.load()) } else v.pause() // autoplay blocked (iPhone Low Power Mode): show the poster, not the blank first frame
    }, { threshold: 0.5 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return (
    <>
      <video ref={ref} src="/ad-demo.mp4" poster="/ad-demo.jpg" muted loop playsInline preload="metadata" aria-hidden="true"
        className="w-full max-w-xs mx-auto rounded-3xl shadow-2xl shadow-slate-900/10 motion-reduce:hidden" />
      <img src="/ad-demo.jpg" alt="" className="hidden motion-reduce:block w-full max-w-xs mx-auto rounded-3xl shadow-2xl shadow-slate-900/10" />
    </>
  )
}

/* ── Section with a big product picture; sides alternate ── */
function Showcase({ eyebrow, title, text, points, flip, dark, children }) {
  return (
    <section className="py-20 md:py-28 px-6">
      <div data-reveal className={`max-w-6xl mx-auto flex flex-col gap-12 lg:gap-20 items-center ${flip ? 'lg:flex-row-reverse' : 'lg:flex-row'}`}>
        <div className="flex-1 text-right">
          <p className={`font-bold text-sm mb-3 ${dark ? 'text-amber-400' : 'text-amber-700'}`}>{eyebrow}</p>
          <h2 className={`text-3xl md:text-4xl font-black leading-tight mb-4 ${dark ? 'text-white' : 'text-slate-900'}`}>{title}</h2>
          <p className={`text-lg leading-relaxed mb-6 ${dark ? 'text-slate-300' : 'text-slate-500'}`}>{text}</p>
          <ul className="space-y-3">
            {points.map(p => (
              <li key={p} className={`flex items-start gap-2.5 ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                <CheckCircle size={18} className={`flex-shrink-0 mt-0.5 ${dark ? 'text-amber-400' : 'text-amber-500'}`} />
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
    <div dir="rtl" className="bg-white rounded-3xl shadow-2xl shadow-slate-900/10 border border-slate-200 p-5 text-right" aria-hidden="true">
      <div className="grid grid-cols-3 gap-2 mb-5">
        {[['4.5', 'דירוג הרשת', '★'], ['89%', 'אחוז תגובה', ''], ['3 שעות', 'זמן תגובה', '']].map(([v, l, s]) => (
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
    <div className="relative mx-auto w-64 rounded-[2.75rem] bg-slate-950 p-2.5 shadow-2xl shadow-slate-900/20" aria-hidden="true">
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
  const rows = [['הצמדות לסטנד', 214, 100, 'bg-slate-300'], ['הגיעו לביקורת ב-Google', 131, 61, 'bg-amber-400'], ['יצאו בלי לכתוב', 83, 39, 'bg-slate-200']]
  return (
    <div dir="rtl" className="bg-white rounded-3xl shadow-2xl shadow-slate-900/10 border border-slate-200 p-5 text-right" aria-hidden="true">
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
  { key: 'owner', Icon: Building2, tab: 'בעלים והנהלה', title: 'כל הרשת במסך אחד',
    text: 'רואים איזה סניף מוביל, איזה נחלש ואיפה ביקורות מחכות לתשובה. ומאותו מסך מעדכנים את Google בכל הסניפים בבת אחת.',
    points: ['דירוג, אחוז תגובה וזמן תגובה לכל סניף', 'שעות פתיחה, שעות חג, טלפון ואתר, לכמה סניפים יחד', 'הסניפים שצריכים עזרה מופיעים ראשונים', 'אותו טון בתגובות של כל הרשת'],
    Mockup: OwnerMockup },
  { key: 'manager', Icon: UserRound, tab: 'מנהלי סניפים', title: 'כל מנהל מטפל בסניף שלו',
    text: 'לכל מנהל סניף יש כניסה משלו, והוא רואה רק את הביקורות של הסניף שלו. על ביקורת שלילית הוא שומע מיד, והתגובה כבר מחכה לו.',
    points: ['בלי גישה לנתונים של סניפים אחרים', 'מייל מיידי על ביקורת של 1 עד 3 כוכבים', 'מאשר תגובה גם מהטלפון'],
    Mockup: ManagerMockup },
  { key: 'counter', Icon: Nfc, tab: 'ליד הקופה', title: 'הלקוח המרוצה כותב עכשיו, לא מחר',
    text: 'לכל סניף סטנד וקישור משלו, ובדשבורד רואים בדיוק מה קרה ליד הקופה.',
    points: ['כמה לקוחות הצמידו בכל סניף', 'כמה מהם הגיעו לביקורת ב-Google', 'איזה סניף מנצל את הסטנד ואיזה לא'],
    Mockup: CounterMockup },
]

function PlatformSection() {
  const [active, setActive] = useState('owner')
  const role = ROLES.find(r => r.key === active)
  return (
    <section id="platform" className="py-24 md:py-28 px-6 relative">
      <div data-reveal className="relative max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <p className="text-amber-700 font-bold text-sm mb-3">לעסקים עם כמה סניפים</p>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight mb-5">מערכת אחת לכל הרשת, מהבעלים ועד הקופה</h2>
          <p className="text-lg text-slate-500 leading-relaxed">הבעלים וההנהלה רואים את כל הרשת, כל מנהל סניף מטפל בסניף שלו, ולקוחות מרוצים מגיעים לביקורת בהצמדה אחת.</p>
        </div>

        <div role="tablist" className="flex justify-center gap-2 mb-12 flex-wrap">
          {ROLES.map(r => (
            <button key={r.key} role="tab" aria-selected={r.key === active} onClick={() => setActive(r.key)}
              className={`flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl text-sm font-bold transition ${r.key === active ? 'bg-amber-500 text-white shadow-lg shadow-amber-200' : 'bg-white border border-slate-200 text-slate-600 hover:border-amber-300 hover:text-amber-700'}`}>
              <r.Icon size={16} /> {r.tab}
            </button>
          ))}
        </div>

        <div key={role.key} className="flex flex-col lg:flex-row items-center lg:items-start gap-12 lg:gap-20 lg:min-h-[440px] animate-fadeIn">
          <div className="flex-1 text-right">
            <h3 className="text-2xl md:text-3xl font-black text-slate-900 mb-4">{role.title}</h3>
            <p className="text-lg text-slate-500 leading-relaxed mb-6">{role.text}</p>
            <ul className="space-y-3">
              {role.points.map(p => (
                <li key={p} className="flex items-start gap-2.5 text-slate-700">
                  <CheckCircle size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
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
  { Icon: Sparkles,        t: 'AI שמדבר כמו העסק',  d: 'כותבים פעם אחת איך אתם מדברים עם לקוחות, וכל תגובה נשמעת ככה.' },
  { Icon: RefreshCw,       t: 'מתעדכן לבד, כל יום', d: 'ביקורות חדשות מכל הסניפים נכנסות בלי ללחוץ על כלום.' },
  { Icon: FileSpreadsheet, t: 'ייצוא לאקסל',        d: 'כל הביקורות, לפי הסינון שבחרתם, בקובץ אחד.' },
  { Icon: Languages,       t: 'בנוי לעברית',         d: 'ממשק מימין לשמאל ותגובות בעברית טבעית.' },
]

function IncludedGrid() {
  return (
    <section className="pt-24 md:pt-28 pb-12 px-6">
      <div data-reveal className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-amber-700 font-bold text-sm mb-3">הכול כלול</p>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">ועוד כמה דברים שכלולים במנוי</h2>
          <p className="text-slate-500">בלי תוספות ובלי חבילות. כל סניף מקבל הכול.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-x-12 border-t border-slate-200">
          {INCLUDED.map(f => (
            <div key={f.t} className="flex gap-4 py-6 border-b border-slate-200">
              <f.Icon size={20} className="text-slate-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{f.t}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── FAQ: the questions that decide a sign-up ── */
const FAQ = [
  { q: 'תגובה יכולה להתפרסם בלי שאישרתי אותה?', a: 'לא. כל תגובה מחכה בדשבורד עד שאתם, או מנהל הסניף, מאשרים אותה. רק אז היא עולה ל-Google.' },
  { q: 'זה מותר לפי הכללים של Google?', a: 'כן. התגובות מתפרסמות דרך החיבור הרשמי של Google לבעלי עסקים, והסטנד שולח כל לקוח לכתוב ביקורת, בלי לסנן מי כותב.' },
  { q: 'מה צריך כדי להתחיל?', a: 'חשבון Google שמנהל את פרופיל העסק. מתחברים איתו, וכל הסניפים שמנוהלים בו עולים לדשבורד.' },
  { q: 'יש לי סניף אחד. זה מתאים לי?', a: 'כן. סניף אחד עולה ₪130 בחודש, ומ-3 סניפים ומעלה המחיר יורד ל-₪99 לסניף.' },
  { q: 'אפשר לבטל?', a: 'כן, בכל עת.' },
]

function FaqSection() {
  return (
    <section id="faq" className="py-24 md:py-28 px-6 bg-slate-50">
      <div data-reveal className="max-w-3xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-black text-slate-900 text-center mb-10">שאלות נפוצות</h2>
        <div className="space-y-3">
          {FAQ.map(f => (
            <details key={f.q} className="group bg-white border border-slate-100 rounded-2xl px-6 open:shadow-sm">
              <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none font-bold text-slate-900 [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown size={18} className="text-slate-400 flex-shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="text-slate-500 leading-relaxed pb-5 -mt-1">{f.a}</p>
            </details>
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
    <section className="pt-24 md:pt-28 pb-12 px-6 bg-gradient-to-b from-white to-slate-50" id="pricing" dir="rtl">
      <div data-reveal className="max-w-lg mx-auto text-center">
        <p className="text-amber-700 font-bold text-sm mb-3 uppercase tracking-widest">מחשבון מחיר</p>
        <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">כמה סניפים יש לכם?</h2>
        <p className="text-slate-500 mb-10">בחרו את מספר הסניפים, והמחיר מתעדכן</p>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-10 flex flex-col items-center gap-8">

          {/* Counter */}
          <div className="flex items-center gap-8">
            <button onClick={() => change(branches + 1)} disabled={branches >= 20} aria-label="סניף נוסף"
              className="w-12 h-12 rounded-full border-2 border-slate-200 flex items-center justify-center text-slate-500 hover:border-amber-400 hover:text-amber-500 transition disabled:opacity-25 disabled:cursor-not-allowed">
              <Plus size={18} />
            </button>
            <div className="text-center">
              <span className="text-7xl font-black text-amber-500 tabular-nums leading-none">{branches}</span>
              <p className="text-sm text-slate-400 mt-2">{branches === 1 ? 'סניף' : 'סניפים'}</p>
            </div>
            <button onClick={() => change(branches - 1)} disabled={branches <= 1} aria-label="סניף אחד פחות"
              className="w-12 h-12 rounded-full border-2 border-slate-200 flex items-center justify-center text-slate-500 hover:border-amber-400 hover:text-amber-500 transition disabled:opacity-25 disabled:cursor-not-allowed">
              <Minus size={18} />
            </button>
          </div>

          {/* Price */}
          <div className="w-full bg-slate-50 rounded-2xl p-6 border border-slate-100 text-center">
            <p className="text-slate-400 text-sm mb-1">סה&quot;כ לחודש</p>
            <p className="text-5xl font-black text-slate-900">₪{total}</p>
            <p className="text-slate-400 text-sm mt-2">₪{perBranch} לסניף · {branches === 1 ? 'סניף אחד' : `${branches} סניפים`}</p>
            {branches >= 3 && (
              <p className="text-emerald-600 text-xs font-bold mt-2">מ-3 סניפים ומעלה: ₪99 לסניף במקום ₪130</p>
            )}
          </div>

          <Link href="/register?from=pricing"
            className="w-full bg-amber-500 hover:bg-amber-400 text-white font-black text-base py-4 rounded-xl transition text-center block">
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
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const els = document.querySelectorAll('[data-reveal]')
    els.forEach(el => el.classList.add('reveal'))
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -5% 0px' })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const fn = () => {
      setScrolled(window.scrollY > 20)
      // Highlight the last section whose top has passed under the fixed header.
      const passed = ['#platform', '#how', '#pricing', '#faq'].filter(h => document.querySelector(h)?.getBoundingClientRect().top <= 120)
      setActiveHref(passed.length ? passed.reduce((a, b) => document.querySelector(a).getBoundingClientRect().top > document.querySelector(b).getBoundingClientRect().top ? a : b) : '#')
    }
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  const navLinks = [
    { label:'בית',          href:'#'         },
    { label:'לרשתות',       href:'#platform' },
    { label:'איך זה עובד', href:'#how'      },
    { label:'תמחור',        href:'#pricing'  },
    { label:'שאלות',        href:'#faq'      },
    { label:'צור קשר',     href:'/contact'  },
  ]

  return (
    <div className="min-h-screen bg-white" dir="rtl">

      {/* ── NAV ── */}
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur shadow-sm border-b border-slate-100' : 'bg-white/90 backdrop-blur'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3 md:gap-6">
          <Link href="/" className="flex-shrink-0"><Logo size="md" /></Link>

          {/* Desktop nav — centered */}
          <nav className="hidden md:flex items-center gap-7 flex-1 justify-center">
            {navLinks.map(l => (
              <a key={l.label} href={l.href}
                className={`text-sm font-medium transition ${l.href === activeHref ? 'text-amber-700 font-bold' : 'text-slate-600 hover:text-amber-700'}`}>
                {l.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="hidden md:flex items-center gap-3 flex-shrink-0 mr-auto">
            <Link href="/login"
              className="text-sm font-semibold text-slate-700 border border-slate-300 hover:border-amber-400 hover:text-amber-700 px-5 py-2 rounded-xl transition">
              כניסה
            </Link>
            <Link href="/register"
              className="text-sm font-bold bg-amber-500 hover:bg-amber-400 text-white px-5 py-2.5 rounded-xl transition shadow-sm shadow-amber-200">
              הירשם
            </Link>
          </div>

          {/* Mobile: sign-up stays visible, the rest is in the menu */}
          <Link href="/register" className="md:hidden mr-auto text-sm font-bold bg-amber-500 text-white px-4 py-2 rounded-xl">הירשם</Link>
          <button className="md:hidden p-2 rounded-xl hover:bg-slate-100" aria-label="תפריט" aria-expanded={mobileMenu} onClick={() => setMobileMenu(m => !m)}>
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

      <main id="main-content">
      {/* ── HERO ── */}
      <section className="pt-28 md:pt-36 pb-10 md:pb-14 px-6 bg-gradient-to-b from-amber-50/60 via-white to-white overflow-hidden">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-14 lg:gap-16">
          <div className="flex-1 text-center lg:text-right">
            <p className="text-amber-700 font-bold text-sm mb-4">ניהול ביקורות Google לעסקים ולרשתות</p>
            <h1 className="text-[1.75rem] leading-[1.2] md:text-5xl md:leading-tight font-black text-slate-900 mb-6">
              <span className="lg:whitespace-nowrap">כל ביקורות <span className="whitespace-nowrap">ה-Google</span> שלכם.</span><br />
              <span className="text-amber-500">עם תשובה מוכנה <span className="whitespace-nowrap">לכל אחת.</span></span>
            </h1>
            <p className="text-lg text-slate-500 max-w-xl mx-auto lg:mx-0 leading-relaxed mb-8">
              כל ביקורת חדשה מגיעה עם תגובה שנכתבה בסגנון של העסק. מאשרים בקליק, והיא מתפרסמת ב-Google.
            </p>
            <div className="flex gap-3 justify-center lg:justify-start flex-wrap">
              <Link href="/register" className="bg-amber-500 hover:bg-amber-400 text-white font-bold px-8 py-4 rounded-xl transition shadow-lg shadow-amber-200">
                הירשם
              </Link>
              <a href="#how" className="text-slate-700 font-bold px-8 py-4 rounded-xl border border-slate-200 hover:border-amber-400 transition">
                איך זה עובד
              </a>
            </div>
            <p className="text-sm text-slate-500 mt-4">החל מ-99 ₪ לסניף בחודש · ביטול בכל עת</p>
          </div>
          <div className="flex-1 lg:flex-[1.15] w-full relative">
            <div className="absolute -inset-6 bg-amber-200/40 blur-3xl rounded-full" aria-hidden="true" />
            <div className="relative" aria-hidden="true"><DashboardMockup /></div>
          </div>
        </div>
      </section>

      {/* ── PLATFORM ── */}
      <PlatformSection />

      {/* ── AT THE COUNTER ── */}
        <div className="px-4 md:px-6 py-6 md:py-10">
          <div className="relative max-w-6xl mx-auto overflow-hidden rounded-[2rem] bg-slate-900 shadow-2xl shadow-slate-900/20"
            style={{ backgroundImage: 'radial-gradient(ellipse 60% 70% at 25% 50%, rgba(245,158,11,.22), rgba(15,23,42,0) 70%)' }}>
          <Showcase
            dark
            flip
            eyebrow="ליד הקופה"
            title="הצמדה אחת, והלקוח כבר כותב ב-Google"
            text="הלקוח מצמיד את הטלפון לסטנד ומגיע ישר לכתיבת ביקורת על הסניף ב-Google. כשהביקורת עולה, התגובה כבר מחכה לכם."
            points={['בלי אפליקציה ובלי לסרוק', 'כל לקוח מגיע לכתיבת ביקורת, בלי סינון', 'עובד עם אייפון ואנדרואיד']}
          >
            <StandVideo />
          </Showcase>
          </div>
        </div>

      {/* ── HOW IT WORKS ── */}
      <section className="py-24 md:py-28 px-6 bg-gradient-to-b from-white via-slate-50 to-white" id="how">
        <div data-reveal className="max-w-5xl mx-auto text-center">
          <p className="text-amber-700 font-bold text-sm mb-3 uppercase tracking-widest">איך זה עובד</p>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">שלושה צעדים, וכל הביקורות מטופלות</h2>
          <p className="text-slate-500 mb-14 max-w-lg mx-auto">ההגדרה לוקחת כמה דקות, ומשם זה עובד לבד.</p>
          <div className="relative grid md:grid-cols-3 gap-6 text-right">
            <div className="hidden md:block absolute top-[54px] inset-x-[12%] border-t-2 border-dashed border-amber-200" />
            {[
              { n:'01', Icon: Link2, t:'מחברים את Google', d:'נכנסים עם חשבון ה-Google של העסק, וכל הסניפים שמנוהלים בו עולים לדשבורד.' },
              { n:'02', Icon: Inbox, t:'כל הביקורות במקום אחד', d:'הביקורות מכל הסניפים בדשבורד אחד. מסננים לפי סניף, לפי דירוג או לפי מה שעוד מחכה לתשובה.' },
              { n:'03', Icon: MessageSquareReply, t:'עונים בקליק', d:'לכל ביקורת מחכה תגובה מוכנה. משנים אם רוצים, מאשרים, והיא מתפרסמת ב-Google.' },
            ].map(s => (
              <div key={s.n} className="relative bg-white border border-slate-100 rounded-3xl p-8 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-amber-50 text-amber-700">
                    <s.Icon size={20} />
                  </div>
                  <span className="w-8 h-8 rounded-full bg-amber-500 text-white text-sm font-black flex items-center justify-center shadow-md shadow-amber-200">{Number(s.n)}</span>
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-2">{s.t}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <IncludedGrid />

      {/* ── PRICING ── */}
      <PricingCalculator />

      <FaqSection />



      </main>

      <SiteFooter dir="rtl" light />
    </div>
  )
}
