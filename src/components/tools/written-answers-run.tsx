import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { TextAction } from '@/components/tools/written-answers-editor';
import { ScoreResultView } from '@/components/tools/written-answers-result';
import { WrittenAnswersSheet } from '@/components/tools/written-answers-sheet';
import { Button, Card, Kicker, Loading } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import type { Option } from '@/lib/site-api';
import { relativeTime } from '@/lib/written-answers';
import { deleteWrittenAnswerRun, getWrittenAnswerRun, type SavedRun } from '@/lib/written-answers-api';

/**
 * One past score or draft, reopened from Saved: the question and answer, its feedback when it
 * was scored, and the ways to load it back into the editor or delete it.
 */
export function RunSheet({
  id,
  sectors,
  levels,
  onClose,
  onLoad,
  onDeleted,
}: {
  /** The run to show; null closes the sheet. */
  id: string | null;
  sectors: Option[];
  levels: Option[];
  onClose: () => void;
  onLoad: (run: SavedRun) => void;
  onDeleted: () => void;
}) {
  const palette = usePalette();
  /** The last run asked for, as it came back. */
  const [loaded, setLoaded] = useState<{ id: string; run: SavedRun | null; failure: string | null } | null>(null);
  const deleting = useRun();

  // Fetched each time a run is opened.
  useEffect(() => {
    if (!id) return;
    let live = true;
    getWrittenAnswerRun(id).then(
      (run) => {
        if (live) setLoaded({ id, run, failure: null });
      },
      (error: unknown) => {
        if (live) setLoaded({ id, run: null, failure: error instanceof Error ? error.message : String(error) });
      },
    );
    return () => {
      live = false;
    };
  }, [id]);

  function confirmDelete(target: SavedRun) {
    Alert.alert('Delete this run?', 'Its answer and feedback go from your saved runs. Anything in your answer bank stays.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleting.run(() => deleteWrittenAnswerRun(target.id)).then((done) => {
            if (done) onDeleted();
          });
        },
      },
    ]);
  }

  // The last one stays drawn while the sheet slides away.
  const current = loaded && (id === null || loaded.id === id) ? loaded : null;
  const shown = current?.run ?? null;
  const failure = current?.failure ?? null;
  const subtitle = shown
    ? [shown.company, `${shown.kind === 'score' ? 'Scored' : 'Drafted'} ${relativeTime(shown.createdAt)}`].filter(Boolean).join(' · ')
    : undefined;

  return (
    <WrittenAnswersSheet visible={id !== null} title={shown?.kind === 'draft' ? 'Past draft' : 'Past score'} subtitle={subtitle} onClose={onClose}>
      {shown ? (
        <>
          <Card style={styles.card}>
            <Kicker>The question</Kicker>
            <Text selectable style={[styles.question, { color: palette.text }]}>
              {shown.question}
            </Text>
            <Kicker>{shown.kind === 'score' ? 'Your answer' : 'The draft'}</Kicker>
            <Text selectable style={[styles.body, { color: palette.text }]}>
              {shown.answer}
            </Text>
            <View style={styles.actions}>
              <TextAction label="Delete" destructive disabled={deleting.busy} onPress={() => confirmDelete(shown)} />
            </View>
            <Note text={deleting.error} tone="error" />
          </Card>
          <Button label="Load into the editor" icon={{ ios: 'square.and.pencil', android: 'edit_note' }} onPress={() => onLoad(shown)} />
          {shown.result ? <ScoreResultView result={shown.result} sectors={sectors} levels={levels} /> : null}
        </>
      ) : failure ? (
        <Note text={failure} tone="error" />
      ) : (
        <Loading />
      )}
    </WrittenAnswersSheet>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
  },
  question: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.five,
    paddingTop: Spacing.one,
  },
});
