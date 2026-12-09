import { useFocusEffect } from 'expo-router';

import { DocBody } from '@/components/doc-view';
import { Screen, Title } from '@/components/ui';
import { HOW_WE_LIST } from '@/lib/pages/how-we-list';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/how-we-list, native. */
export default function HowWeListScreen() {
  useFocusEffect(hideSplash);
  return (
    <Screen>
      <Title eyebrow={HOW_WE_LIST.eyebrow} title={HOW_WE_LIST.title} />
      <DocBody doc={HOW_WE_LIST} />
    </Screen>
  );
}
