import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { LoadState } from '@/components/load-state';
import { CvRatingView } from '@/components/tools/cv-rater-result';
import { Button, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useRun } from '@/hooks/use-run';
import { shareDownload } from '@/lib/cv-files';
import { cvMimeType, deleteQuestion, heldRating } from '@/lib/cv-rater';
import { deleteCvRating, getCvFileUrl, getSavedCvRating, type SavedCvRating } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/** "Spring week at Optiver · scored against a job advert · rated 3 Nov 2026" */
function savedLine(saved: SavedCvRating): string {
  const target = [saved.targetRole, saved.targetCompany].filter(Boolean).join(' at ');
  const date = new Date(saved.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return [saved.fileName, target, saved.ranked ? '' : 'scored against a job advert', `rated ${date}`].filter(Boolean).join(' · ');
}

/**
 * One rating in full: the one just made, straight from the CV rater's form, or one reopened from
 * the locker, read back from the site with today's standing.
 */
export default function CvRatingScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [fresh] = useState(() => heldRating(id));
  const { data, error, missing, refreshing, refresh } = useLoad<SavedCvRating | null>(
    () => (fresh ? Promise.resolve(null) : getSavedCvRating(id ?? '')),
    id ?? '',
  );
  const fileAction = useRun();

  useFocusEffect(hideSplash);

  async function download(saved: SavedCvRating) {
    await fileAction.run(async () => {
      const { url } = await getCvFileUrl(saved.id);
      await shareDownload(url, saved.fileName, cvMimeType(saved.fileName));
    });
  }

  function confirmDelete(saved: SavedCvRating) {
    Alert.alert(deleteQuestion(saved.fileName), undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void fileAction.run(() => deleteCvRating(saved.id)).then((done) => {
            if (done) router.back();
          });
        },
      },
    ]);
  }

  if (fresh) {
    return (
      <Screen>
        <Title eyebrow="CV Rater" title="Your score" />
        <CvRatingView rating={fresh.rating} targetRole={fresh.targetRole} targetCompany={fresh.targetCompany} />
        <Button label="Rate another CV" icon={{ ios: 'arrow.uturn.backward', android: 'undo' }} onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="CV Rater" title="Saved rating" subtitle={data ? savedLine(data) : undefined} />
      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/cv-rater', title: 'CV Rater' }} />
      {data ? (
        <>
          <CvRatingView rating={data} />
          <Note text={fileAction.error} tone="error" />
          <View style={styles.actions}>
            {data.hasFile ? (
              <Button
                variant="secondary"
                label="Download this CV"
                icon={{ ios: 'square.and.arrow.down', android: 'download' }}
                busy={fileAction.busy}
                onPress={() => void download(data)}
              />
            ) : null}
            <Button
              variant="secondary"
              label="Delete it from your locker"
              icon={{ ios: 'trash', android: 'delete' }}
              disabled={fileAction.busy}
              onPress={() => confirmDelete(data)}
            />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.three,
  },
});
