import { router, useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LOAD_ERROR_BODY } from '@/components/load-state';
import { OpeningCard } from '@/components/opening-card';
import { Body } from '@/components/universities';
import { Button, Empty, Loading, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { degreeApprenticeshipsCopy } from '@/lib/universities/apprenticeship-level';
import { fetchDegreeApprenticeships } from '@/lib/universities/queries';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/pre-uni-tracker/degree-apprenticeships: every live UK degree apprenticeship. */
export default function DegreeApprenticeshipsScreen() {
  useFocusEffect(hideSplash);
  const { data, error, refreshing, refresh } = useLoad(fetchDegreeApprenticeships);
  const now = useMemo(() => new Date(), []);
  const copy = degreeApprenticeshipsCopy(data ?? [], now);
  // Up to 200 cards in one scroll view is slow to mount, so the first ones show and the rest
  // wait for a tap, as the website's ShowMore holds back a very long list.
  const [showAll, setShowAll] = useState(false);
  const shown = data && !showAll ? data.slice(0, FIRST_SHOWN) : data;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Pre-uni tracker" title={copy.title} subtitle="Every live UK opening, with deadlines and apply links." />
      <View style={styles.intro}>
        {copy.intro.map((line) => (
          <Body key={line} secondary>
            {line}
          </Body>
        ))}
        {data ? <Body>{copy.live}</Body> : null}
        <Body secondary>{copy.advice}</Body>
      </View>

      {!data ? (
        error ? (
          <Empty title="Couldn’t load the openings" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
        ) : (
          <Loading />
        )
      ) : data.length === 0 ? (
        <Empty title="Nothing live right now" body={copy.empty} />
      ) : (
        <>
          <SectionHeader title="Open now" count={data.length} />
          {(shown ?? []).map((opening) => (
            <OpeningCard key={opening.id} opening={opening} now={now} />
          ))}
          {shown && shown.length < data.length ? (
            <Button variant="secondary" label={`Show all ${data.length}`} onPress={() => setShowAll(true)} />
          ) : null}
        </>
      )}

      <Button variant="secondary" label="All apprenticeships" onPress={() => router.navigate('/tracker?stage=preuni')} />
    </Screen>
  );
}

/** Cards drawn before "Show all". */
const FIRST_SHOWN = 30;

const styles = StyleSheet.create({
  intro: {
    gap: Spacing.two,
  },
});
