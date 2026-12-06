import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { LOAD_ERROR_BODY } from '@/components/load-state';
import { FirmLogo, StarButton } from '@/components/opening-card';
import { PressableScale } from '@/components/pressable-scale';
import { openStageSheet, useSheetHandoff } from '@/components/stage-sheet';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Loading, Row, Screen } from '@/components/ui';
import { Press, Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useIsStarred } from '@/lib/stars';
import { fetchApplicationForJob, setStage, trackOpening, type Application } from '@/lib/applications/queries';
import { STAGE_LABELS, STAGE_TONES, stageOf, type ApplicationStage } from '@/lib/applications/stages';
import { openOutside, shareLink } from '@/lib/open';
import { hideSplash } from '@/lib/splash';
import { deadlineLabel, formatDate, openingUrl, typeLabel } from '@/lib/tracker/openings';
import { fetchOpening, type Opening } from '@/lib/tracker/queries';

/** One opening, with its apply link. Where a tapped alert lands. */
export default function OpeningScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [opening, setOpening] = useState<Opening | null | undefined>(undefined);
  // The load failed (no connection, say), as against the opening not being there.
  const [error, setError] = useState(false);
  // The student's row in their application tracker: undefined while loading, null if none.
  const [application, setApplication] = useState<Application | null | undefined>(undefined);

  useEffect(hideSplash, []);

  // Only the newest lookup may set the row, so a slow answer can't bring back a removed one.
  const lookup = useRef(0);
  const loadApplication = useCallback(() => {
    const mine = ++lookup.current;
    fetchApplicationForJob(id).then(
      (row) => mine === lookup.current && setApplication(row),
      () => mine === lookup.current && setApplication(null),
    );
  }, [id]);
  // A star or unstar elsewhere on this screen adds or removes the row, so look again.
  // An unstar is saved after the star goes, so a lookup then could still find the row: treat
  // it as gone. If the unstar fails, the star comes back and the row is looked up again.
  const starred = useIsStarred(id);
  const wasStarred = useRef(starred);
  useEffect(() => {
    const unstarred = wasStarred.current && !starred;
    wasStarred.current = starred;
    if (unstarred) {
      lookup.current += 1;
      setApplication(null);
    } else {
      loadApplication();
    }
  }, [loadApplication, starred]);

  const sheet = useSheetHandoff();
  async function pick(stage: ApplicationStage) {
    sheet.closing();
    try {
      // The row on screen may be out of date (a star added one, an unstar removed it), so
      // look it up again: a removed row is made again rather than a move saving nothing.
      const row = await fetchApplicationForJob(id);
      if (row) await setStage(row, stage);
      else await trackOpening(id, stage);
      loadApplication();
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : String(failure);
      sheet.after(() => Alert.alert('Couldn’t save that', message));
    }
  }

  // Try again bumps this, which loads the opening once more.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    fetchOpening(id)
      .then((row) => {
        if (!live) return;
        setError(false);
        setOpening(row);
      })
      .catch(() => {
        if (!live) return;
        setError(true);
        setOpening(null);
      });
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (opening === undefined) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (opening === null) {
    return (
      <Screen>
        {error ? (
          <Empty
            title="Couldn’t load this opening"
            body={LOAD_ERROR_BODY}
            action={
              <Button
                variant="secondary"
                label="Try again"
                onPress={() => {
                  setOpening(undefined);
                  setAttempt((n) => n + 1);
                }}
              />
            }
          />
        ) : (
          <Empty title="Opening not found" body="It may have been taken down by the firm." />
        )}
      </Screen>
    );
  }

  const now = new Date();
  const deadline = deadlineLabel(opening.deadline, now);
  const open = opening.status === 'open';
  const facts: [string, string][] = [
    ['Type', typeLabel(opening.programme_type)],
    ['Location', opening.location ?? ''],
    ['Deadline', opening.deadline ? formatDate(opening.deadline) : 'Rolling'],
    ['Cover letter', opening.cover_letter_required == null ? '' : opening.cover_letter_required ? 'Required' : 'Not required'],
    ['Visa sponsorship', opening.visa_sponsorship == null ? '' : opening.visa_sponsorship ? 'Yes' : 'No'],
  ].filter((fact): fact is [string, string] => !!fact[1]);

  const firm = opening.companies?.name ?? '';
  const share = () => void shareLink({ title: `${firm} ${opening.title}`.trim(), url: openingUrl(opening) });
  const stage = application ? stageOf(application) : null;

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          // Secondary actions sit in the bar, as on an App Store page: Share and the star.
          headerRight: () => (
            <View style={styles.bar}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Share"
                hitSlop={10}
                scaleTo={1}
                opacityTo={Press.dim}
                onPress={share}>
                <SymbolView
                  name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
                  tintColor={palette.tint}
                  size={21}
                />
              </PressableScale>
              <StarButton opening={opening} />
            </View>
          ),
        }}
      />
      <Screen>
        <View style={styles.head}>
          <FirmLogo opening={opening} size={64} />
          <View style={styles.headText}>
            {firm ? (
              <Text type="subhead" style={[styles.firm, { color: palette.textSecondary }]} numberOfLines={1}>
                {firm}
              </Text>
            ) : null}
            <Text accessibilityRole="header" type="title2" style={{ color: palette.text }}>
              {opening.title}
            </Text>
            <Text
              type="subhead"
              style={[
                styles.deadline,
                Tabular,
                { color: deadline.tone === 'urgent' ? palette.danger : deadline.tone === 'soon' ? palette.warning : palette.textSecondary },
              ]}>
              {open ? deadline.text : 'This opening has closed'}
            </Text>
          </View>
        </View>

        <Button
          label={open ? 'Apply on the firm’s site' : 'View the listing'}
          icon={{ ios: 'arrow.up.right', android: 'open_in_new' }}
          onPress={() => void openOutside(opening.apply_url, 'browser')}
        />

        <Group>
          <Row
            icon={stage ? { ios: 'checklist.checked', android: 'checklist' } : { ios: 'plus', android: 'add' }}
            tone={stage ? STAGE_TONES[stage] : 'blue'}
            title={stage ? 'In your tracker' : 'Track application'}
            subtitle={stage ? 'Tap to change the stage' : 'Follow it from applied to offer'}
            pill={stage ? { label: STAGE_LABELS[stage], tone: STAGE_TONES[stage] } : undefined}
            chevron
            actions={[]}
            onPress={
              application === undefined
                ? undefined
                : () =>
                    openStageSheet(router, {
                      title: firm || 'Opening',
                      subtitle: opening.title,
                      current: stage,
                      onPick: (picked) => void pick(picked),
                    })
            }
          />
        </Group>

        <Card style={styles.facts}>
          {facts.map(([label, value], index) => (
            <View key={label} style={[styles.fact, index > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <Text style={[styles.factLabel, { color: palette.textSecondary }]}>{label}</Text>
              <Text style={[styles.factValue, { color: palette.text }]}>{value}</Text>
            </View>
          ))}
        </Card>

        <Text style={[styles.note, { color: palette.textSecondary }]}>
          Starred openings get a notification a week before the deadline, two days before and on the day.
        </Text>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.four,
  },
  headText: {
    flex: 1,
    gap: Spacing.one,
  },
  firm: {
    fontWeight: '600',
  },
  deadline: {
    fontWeight: '600',
    marginTop: 2,
  },
  facts: {
    paddingVertical: Spacing.one,
    gap: 0,
  },
  fact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.three,
    gap: Spacing.four,
  },
  factLabel: {
    ...Type.subhead,
  },
  factValue: {
    ...Type.subhead,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },
  note: {
    ...Type.footnote,
  },
});
