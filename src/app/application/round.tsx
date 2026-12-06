import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { FieldRow } from '@/components/tool-kit';
import { LOAD_ERROR_BODY } from '@/components/load-state';
import { PressableScale } from '@/components/pressable-scale';
import { openChoiceSheet, useSheetHandoff } from '@/components/stage-sheet';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Kicker, Loading, Row, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Type } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import {
  ADD_ROUND_ORDER,
  addRoundInput,
  draftOf,
  ROUND_STATUS_SHORT,
  roundChanges,
  roundDateProblem,
  type RoundDraft,
} from '@/lib/applications/edit';
import { describe, fetchApplicationDetail } from '@/lib/applications/queries';
import {
  isInterviewRound,
  isTestRound,
  ROUND_KIND_LABELS,
  ROUND_PROVIDERS,
  ROUND_STATUSES,
  roundLabel,
  type RoundKind,
} from '@/lib/dashboard/application-rounds';
import { addRound, removeRound, updateRound } from '@/lib/dashboard/queries';
import { hideSplash } from '@/lib/splash';

const EMPTY: RoundDraft = { kind: 'online_assessment', status: 'upcoming', day: '', time: '', provider: null, label: '' };

/**
 * Add a round to an application's trail, or change one: its type, status, date and time,
 * the test's provider and its own name. The same fields and writes as the rounds panel on
 * simplytk.com's tracker; the application's stage follows the furthest round.
 */
export default function RoundScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { app, round: roundId } = useLocalSearchParams<{ app: string; round?: string }>();
  const { data, error, refresh } = useLoad(() => fetchApplicationDetail(app), app);
  const sheet = useSheetHandoff();
  const round = roundId ? data?.application_rounds?.find((row) => row.id === roundId) : undefined;
  // Null until edited: the editor shows the stored round (or a blank one) until then.
  const [edited, setDraft] = useState<RoundDraft | null>(null);
  const draft = edited ?? (round ? draftOf(round) : EMPTY);
  const [busy, setBusy] = useState(false);

  useFocusEffect(hideSplash);
  const edit = (patch: Partial<RoundDraft>) => setDraft((current) => ({ ...(current ?? draft), ...patch }));

  const run = useCallback(
    async (write: () => Promise<void>) => {
      setBusy(true);
      try {
        await write();
        if (router.canGoBack()) router.back();
      } catch (failure) {
        Alert.alert('Couldn’t save that round', failure instanceof Error ? failure.message : String(failure));
      } finally {
        setBusy(false);
      }
    },
    [router],
  );

  if (data === undefined || (data && roundId && !round && !error)) {
    return (
      <Screen>
        {error ? (
          <Empty title="Couldn’t load this round" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
        ) : data && roundId ? (
          <Empty title="Round not found" body="It may have been removed here or on simplytk.com." />
        ) : (
          <Loading />
        )}
      </Screen>
    );
  }
  if (data === null) {
    return (
      <Screen>
        <Empty title="Not in your tracker" body="It may have been removed here or on simplytk.com." />
      </Screen>
    );
  }

  const firm = describe(data).firm;
  const problem = roundDateProblem(draft.day, draft.time);
  const changes = round ? roundChanges(round, draft) : null;
  const open = draft.status === 'upcoming' || draft.status === 'scheduled';

  function pickKind() {
    openChoiceSheet(router, {
      title: 'Round type',
      subtitle: firm,
      kicker: 'Type',
      choices: ADD_ROUND_ORDER.map((kind) => ({ key: kind, label: ROUND_KIND_LABELS[kind] })),
      current: draft.kind,
      onPick: (key) => {
        sheet.closing();
        edit({ kind: key as RoundKind });
      },
    });
  }

  function pickProvider() {
    openChoiceSheet(router, {
      title: 'Test provider',
      subtitle: firm,
      kicker: 'Provider',
      choices: [{ key: '', label: 'Provider not known' }, ...ROUND_PROVIDERS.map((provider) => ({ key: provider, label: provider }))],
      current: draft.provider ?? '',
      onPick: (key) => {
        sheet.closing();
        edit({ provider: key || null });
      },
    });
  }

  function remove() {
    if (!round) return;
    Alert.alert(`Remove ${roundLabel(round)}?`, firm, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void run(() => removeRound(round.id, data!.id)) },
    ]);
  }

  return (
    <Screen>
      <Title eyebrow={firm} title={round ? roundLabel(round) : 'Add a round'} />

      <Group>
        <Row
          icon={{ ios: 'list.bullet', android: 'list' }}
          title="Type"
          subtitle={ROUND_KIND_LABELS[draft.kind]}
          chevron
          onPress={pickKind}
        />
        {round && isTestRound(draft.kind) ? (
          <Row
            icon={{ ios: 'puzzlepiece', android: 'extension' }}
            title="Test provider"
            subtitle={draft.provider ?? 'Not known'}
            chevron
            onPress={pickProvider}
          />
        ) : null}
      </Group>

      {round ? (
        <View style={styles.section}>
          <Kicker>Status</Kicker>
          <Segmented
            options={ROUND_STATUSES.map((status) => [status, ROUND_STATUS_SHORT[status]] as const)}
            value={draft.status}
            onChange={(status) => edit({ status })}
          />
        </View>
      ) : null}

      <Card style={styles.card}>
        <Kicker>{round ? 'Due or scheduled' : 'Due or scheduled (optional)'}</Kicker>
        <FieldRow>
          <Field
            label="Date"
            placeholder="YYYY-MM-DD"
            value={draft.day}
            onChangeText={(day) => edit({ day })}
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <Field
            label="Time"
            placeholder="HH:MM"
            value={draft.time}
            onChangeText={(time) => edit({ time })}
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
        </FieldRow>
        {problem ? <Text style={[styles.note, { color: palette.danger }]}>{problem}</Text> : null}
        {round ? (
          <Field
            label="Name it (optional)"
            placeholder="HireVue, Superday"
            value={draft.label}
            onChangeText={(label) => edit({ label })}
            maxLength={80}
          />
        ) : (
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            With a date and a time it is scheduled; otherwise it waits as not done yet.
          </Text>
        )}
      </Card>

      {round ? (
        <Button
          label="Save changes"
          busy={busy}
          disabled={!changes || !!problem}
          onPress={() => changes && void run(() => updateRound(round.id, data.id, changes))}
        />
      ) : (
        <Button
          label="Add round"
          icon={{ ios: 'plus', android: 'add' }}
          busy={busy}
          disabled={!!problem}
          onPress={() => void run(() => addRound(data.id, addRoundInput(draft.kind, draft.day, draft.time)))}
        />
      )}

      {round && open && (isTestRound(draft.kind) || isInterviewRound(draft.kind)) ? (
        <Group>
          {isTestRound(draft.kind) ? (
            <Row
              icon={{ ios: 'stopwatch', android: 'timer' }}
              title="Practise this test"
              chevron
              onPress={() => router.push('/oa-prep')}
            />
          ) : (
            <Row
              icon={{ ios: 'person.2.wave.2', android: 'record_voice_over' }}
              title="Prepare for it"
              chevron
              onPress={() => router.push('/interview-prep')}
            />
          )}
        </Group>
      ) : null}

      {round ? (
        <Group inset={Spacing.four}>
          <PressableScale accessibilityRole="button" onPress={remove} scaleTo={1} highlight={palette.muted} style={styles.destructive}>
            <Text type="body" style={{ color: palette.danger }}>
              Remove round
            </Text>
          </PressableScale>
        </Group>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  card: {
    gap: Spacing.three,
  },
  note: {
    ...Type.footnote,
  },
  destructive: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
});
