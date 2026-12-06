import { useFocusEffect } from 'expo-router';

import { DocBody } from '@/components/doc-view';
import { Screen, Title } from '@/components/ui';
import { TERMS } from '@/lib/pages/terms';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/terms, native. */
export default function TermsScreen() {
  useFocusEffect(hideSplash);
  return (
    <Screen>
      <Title eyebrow={TERMS.eyebrow} title={TERMS.title} />
      <DocBody doc={TERMS} iosNote="This app sells nothing, so the sections on paying and refunds are left out here." />
    </Screen>
  );
}
