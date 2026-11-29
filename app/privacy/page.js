import LegalPage from '@/components/LegalPage'
import { PRIVACY_HE, PRIVACY_EN } from '@/lib/legal'

export default function PrivacyPage() {
  return <LegalPage title="מדיניות פרטיות" he={PRIVACY_HE}
    englishTitle="Privacy Policy (English)" english={PRIVACY_EN} />
}
