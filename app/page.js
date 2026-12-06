'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Star, ChevronDown, CheckCircle, Shield, BarChart2, Link2, Inbox, MessageSquareReply, Sparkles, BellRing, Building2, QrCode } from 'lucide-react'
import SiteFooter from '@/components/SiteFooter'
import Logo, { LogoMark } from '@/components/Logo'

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
            <p className="text-xs text-slate-700 leading-relaxed">דנה, תודה שכתבת לנו, ומצטערים על ההמתנה ועל המנה. זה לא הסטנדרט שלנו. נשמח לפצות בביקור הבא.</p>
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

/* ── Hero visual: Google → Staroo → dashboard ── */
function HeroVisual() {
  return (
    <div className="w-full max-w-5xl mx-auto px-4 select-none">
      <div dir="ltr" className="flex flex-col md:flex-row items-center gap-4 md:gap-0">
        <div className="bg-white rounded-2xl shadow-md border border-slate-100 px-4 py-3 flex items-center gap-3 flex-shrink-0">
          <GoogleLogo size={32} />
          <div dir="rtl">
            <p className="font-black text-slate-900 text-sm">Google</p>
            <p className="text-slate-400 text-xs">ביקורות מכל הסניפים</p>
          </div>
        </div>

        <svg className="hidden md:block flex-shrink-0" width="56" height="8"><line x1="0" y1="4" x2="56" y2="4" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="5 4"/></svg>
        <svg className="md:hidden" width="2" height="20"><line x1="1" y1="0" x2="1" y2="20" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 3"/></svg>

        <div className="rounded-3xl bg-white shadow-xl border border-slate-100 p-3 flex-shrink-0">
          <LogoMark size={48} />
        </div>

        <svg className="hidden md:block flex-shrink-0" width="56" height="8"><line x1="0" y1="4" x2="56" y2="4" stroke="#0f172a" strokeWidth="2" strokeDasharray="5 4"/></svg>
        <svg className="md:hidden" width="2" height="20"><line x1="1" y1="0" x2="1" y2="20" stroke="#0f172a" strokeWidth="2" strokeDasharray="4 3"/></svg>

        <div className="flex-1 min-w-0 w-full">
          <DashboardMockup />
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

          {/* Mobile burger */}
          <button className="md:hidden mr-auto p-2 rounded-xl hover:bg-slate-100" onClick={() => setMobileMenu(m => !m)}>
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
      <section className="pt-40 pb-20 px-4 bg-gradient-to-b from-slate-50 to-white overflow-hidden">
        <div className="text-center mb-16">
          <p className="text-amber-600 font-bold text-sm mb-4">ניהול מוניטין חכם לעסקים</p>
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-slate-900 leading-tight mb-6">
            כל ביקורות Google שלך.<br />
            <span className="text-amber-500">בדשבורד חכם אחד.</span>
          </h1>
          <p className="text-lg text-slate-500 max-w-xl mx-auto leading-relaxed">
            לכל ביקורת חדשה כבר מחכה תגובה שה-AI ניסח בסגנון של העסק.{' '}
            <br className="hidden sm:block"/>
            מאשרים בקליק, והיא מתפרסמת ב-Google.
          </p>
        </div>

        <HeroVisual />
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
      <section className="py-24 px-6" id="features">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-amber-600 font-bold text-sm mb-3 uppercase tracking-widest">יתרונות</p>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900">כל מה שצריך לניהול מוניטין</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 text-right">
            {[
              { Icon: Sparkles,   t:'תגובה מוכנה לכל ביקורת', d:'ה-AI מנסח תגובה בסגנון של העסק לפני שנכנסתם. מאשרים או עורכים, ושום דבר לא מתפרסם בלי אישור.' },
              { Icon: BarChart2,  t:'אנליטיקה לפי סניף', d:'דירוג, כמות ביקורות, אחוז מענה וזמן מענה לכל סניף. הסניפים החלשים מופיעים ראשונים.' },
              { Icon: BellRing,   t:'התראה על ביקורת שלילית', d:'ביקורת של 1 עד 3 כוכבים מגיעה אליכם במייל מיד, כדי לענות מהר. וואטסאפ בקרוב.' },
              { Icon: Building2,  t:'עדכון כל הסניפים בבת אחת', d:'שעות פתיחה, שעות חג, טלפון ואתר, לכמה סניפים יחד, עם תוצאה לכל סניף.' },
              { Icon: QrCode,     t:'QR לכל סניף', d:'קוד QR שמוביל ישר לביקורת ב-Google של הסניף. להורדה ולהדפסה.' },
              { Icon: Shield,     t:'מאובטח', d:'התחברות ל-Google דרך OAuth, בלי לשמור את הסיסמה שלך. אפשר לנתק בכל רגע.' },
            ].map(f => (
              <div key={f.t} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4 bg-amber-50 text-amber-600">
                  <f.Icon size={20} />
                </div>
                <h3 className="font-black text-slate-900 mb-1.5">{f.t}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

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
