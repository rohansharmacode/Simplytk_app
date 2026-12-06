import { LegalScreen } from '@/components/legal-screen';
import { privacy } from '@/lib/legal/privacy';

/** The Privacy Policy, the website's /privacy page as native text. */
export default function PrivacyScreen() {
  return <LegalScreen doc={privacy} />;
}
