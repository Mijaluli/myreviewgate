import LegalPage from '@/components/LegalPage'
import { TERMS_HE } from '@/lib/legal'

export const revalidate = 300

export default function TermsPage() {
  return <LegalPage title="תקנון שימוש" settingKey="terms_he" fallbackHe={TERMS_HE} />
}
