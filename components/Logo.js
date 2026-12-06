import { Plus_Jakarta_Sans } from 'next/font/google'

const wordmark = Plus_Jakarta_Sans({ subsets: ['latin'], weight: '800' })

// The Staroo mark: an amber star inside a chat bubble (a review and its reply).
export function LogoMark({ size = 36, theme = 'light' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="flex-shrink-0">
      <path d="M20 2a18 18 0 1 0 9.6 33.2L38 38l-2.9-8.1A18 18 0 0 0 20 2z" fill={theme === 'dark' ? '#fff' : '#0F172A'} />
      <polygon points="20.00,9.90 22.53,16.02 29.13,16.53 24.09,20.83 25.64,27.27 20.00,23.80 14.36,27.27 15.91,20.83 10.87,16.53 17.47,16.02"
        fill="#F59E0B" stroke="#F59E0B" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

export default function Logo({ size = 'md', theme = 'light' }) {
  const cfg = {
    sm: { mark: 26, text: 'text-lg',  gap: 'gap-1.5' },
    md: { mark: 34, text: 'text-2xl', gap: 'gap-2'   },
    lg: { mark: 44, text: 'text-3xl', gap: 'gap-2.5' },
  }[size]

  return (
    <div dir="ltr" className={`flex items-center ${cfg.gap} select-none`} role="img" aria-label="Staroo">
      <LogoMark size={cfg.mark} theme={theme} />
      <span className={`${wordmark.className} ${cfg.text} tracking-tight leading-none ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`} aria-hidden="true">
        staroo
      </span>
    </div>
  )
}
