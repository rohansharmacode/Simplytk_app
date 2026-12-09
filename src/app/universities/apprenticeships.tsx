import { router, useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LOAD_ERROR_BODY } from '@/components/load-state';
import { OpeningCard } from '@/components/opening-card';
import { Body } from '@/components/universities';
import { Button, Empty, Loading, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { degreeApprenticeshipsCopy } from '@/lib/universities/apprenticeship-level';
import type { Opening, TrackerPage } from '@/lib/tracker/queries';
import { fetchDegreeApprenticeships } from '@/lib/universities/queries';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/pre-uni-tracker/degree-apprenticeships: every live UK degree apprenticeship. */
export default function DegreeApprenticeshipsScreen() {
  useFocusEffect(hideSplash);
  const first = useLoad(() => fetchDegreeApprenticeships(0));
  const { error, refreshing, loadedAt: now } = first;
  // Later pages, 25 at a time as on the site, for the first page they follow.
  const [later, setLater] = useState<{ after: TrackerPage; rows: Opening[]; pages: number } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const more = later && later.after === first.data ? later : null;
  const data = first.data ? [...first.data.rows, ...(more?.rows ?? [])] : undefined;
  const total = first.data?.total ?? 0;
  const pagesLoaded = 1 + (more?.pages ?? 0);
  const hasMore = !!first.data && pagesLoaded < first.data.pageCount;
  const copy = degreeApprenticeshipsCopy(data ?? [], now, first.data ? total : undefined);

  async function refresh() {
    setLater(null);
    await first.refresh();
  }

  async function loadMore() {
    const after = first.data;
    if (!after || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchDegreeApprenticeships(pagesLoaded);
      setLater({ after, rows: [...(more?.rows ?? []), ...next.rows], pages: pagesLoaded });
    } catch {
      // The button stays, so another tap tries again.
    } finally {
      setLoadingMore(false);
    }
  }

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
          <SectionHeader title="Open now" count={total} />
          {data.map((opening) => (
            <OpeningCard key={opening.id} opening={opening} now={now} />
          ))}
          {hasMore ? (
            loadingMore ? (
              <Loading />
            ) : (
              <Button variant="secondary" label="Show more" onPress={() => void loadMore()} />
            )
          ) : null}
        </>
      )}

      <Button variant="secondary" label="All apprenticeships" onPress={() => router.push('/pre-uni-tracker')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    gap: Spacing.two,
  },
});
