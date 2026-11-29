import './globals.css'
import { BUSINESS } from '@/lib/business'

export const metadata = {
  verification: {
    google: 'hQ15G145tlT6WojhHJY6qGdTVFJ7jPL2BlzbZigHnuk',
  },
  title: 'myReviewGate – ניהול חוות דעת חכם',
  description: 'myReviewGate מרכז את ביקורות Google של כל הסניפים במסך אחד, מציע תגובה בעזרת AI, והעסק מאשר ומפרסם.',
  metadataBase: new URL('https://myreviewgate.com'),
  alternates: {
    canonical: 'https://myreviewgate.com',
  },
  openGraph: {
    title: 'myReviewGate – כל הביקורות מכל הסניפים במקום אחד',
    description: 'ניהול ותגובה לביקורות Google לרשתות ולעסקים מרובי סניפים, עם טיוטות תגובה בעזרת AI.',
    url: 'https://myreviewgate.com',
    siteName: 'myReviewGate',
    locale: 'he_IL',
    type: 'website',
    images: [{ url: '/opengraph-image', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'myReviewGate – כל הביקורות מכל הסניפים במקום אחד',
    description: 'ניהול ותגובה לביקורות Google לרשתות ולעסקים מרובי סניפים, עם טיוטות תגובה בעזרת AI.',
    images: ['/opengraph-image'],
  },
}

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'myReviewGate',
  url: 'https://myreviewgate.com',
  logo: 'https://myreviewgate.com/icon.svg',
  legalName: BUSINESS.legalName,
  email: BUSINESS.email,
  telephone: BUSINESS.phone,
  address: BUSINESS.address,
}

export default function RootLayout({ children }) {
  return (
    <html lang="he">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        {/* Accessibility: skip navigation link */}
        <a href="#main-content" className="skip-link">
          דלג לתוכן הראשי
        </a>
        {children}
      </body>
    </html>
  )
}
