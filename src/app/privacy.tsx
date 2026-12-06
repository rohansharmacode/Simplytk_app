import { useFocusEffect } from 'expo-router';

import { DocBody } from '@/components/doc-view';
import { Screen, Title } from '@/components/ui';
import { PRIVACY } from '@/lib/pages/privacy';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/privacy, native. */
export default function PrivacyScreen() {
  useFocusEffect(hideSplash);
  return (
    <Screen>
      <Title eyebrow={PRIVACY.eyebrow} title={PRIVACY.title} />
      <DocBody doc={PRIVACY} />
    </Screen>
  );
}
