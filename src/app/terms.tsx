import { LegalScreen } from '@/components/legal-screen';
import { terms } from '@/lib/legal/terms';

/** The Terms of Service, the website's /terms page as native text. */
export default function TermsScreen() {
  return <LegalScreen doc={terms} />;
}
