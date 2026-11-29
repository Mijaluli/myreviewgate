import LegalPage from '@/components/LegalPage'
import { PRIVACY_HE, PRIVACY_EN } from '@/lib/legal'

export const revalidate = 300

export default function PrivacyPage() {
  return <LegalPage title="מדיניות פרטיות" settingKey="privacy_policy_he" fallbackHe={PRIVACY_HE}
    englishTitle="Privacy Policy (English)" english={PRIVACY_EN} />
}
