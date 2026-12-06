import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { LOAD_ERROR_BODY } from '@/components/load-state';
import { FirmLogo } from '@/components/opening-card';
import { PressableScale } from '@/components/pressable-scale';
import { openChoiceSheet, openStageSheet, useSheetHandoff } from '@/components/stage-sheet';
import { Text } from '@/components/text';
import { Button, Card, Chip, Empty, Group, Kicker, Loading, Row, Screen } from '@/components/ui';
import { Press, Spacing, type Tone, Type } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import {
  APPLIED_ON_LABELS,
  appliedOnRole,
  asksForDivision,
  dayValue,
  DIVISIONS,
  formatReminderDay,
  notesValue,
  REMINDER_DATE_PROBLEM_COPY,
  reminderDateProblem,
  reminderLine,
  reminderQuickPicks,
} from '@/lib/applications/edit';
import {
  describe,
  fetchApplicationDetail,
  removeApplication,
  setAppliedOn,
  setDivision,
  setNotes,
  setReminder,
  setStage,
  setStarred,
} from '@/lib/applications/queries';
import { localDay, STAGE_LABELS, STAGE_TONES, stageOf, untrackQuestion, type ApplicationStage } from '@/lib/applications/stages';
import {
  daysFromToday,
  daysLeftLabel,
  formatDay,
  progressPercent,
  roundDay,
  roundLabel,
  ROUND_STATUS_LABELS,
  type RoundStatus,
} from '@/lib/dashboard/application-rounds';
import { openOutside } from '@/lib/open';
import { hideSplash } from '@/lib/splash';

const ROUND_TONES: Record<RoundStatus, Tone> = {
  upcoming: 'blue',
  scheduled: 'amber',
  submitted: 'blue',
  passed: 'green',
  failed: 'red',
};

function failed(failure: unknown) {
  return failure instanceof Error ? failure.message : String(failure);
}

/**
 * One tracked application, with everything the site's tracker row lets you change: the stage,
 * the star, the rounds, the applied (or OA and interview) date, the division, a reminder to
 * apply and the notes. Every edit writes the same columns as simplytk.com.
 */
export default function ApplicationScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refreshing, refresh, reload, setData } = useLoad(() => fetchApplicationDetail(id), id);
  const sheet = useSheetHandoff();

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  // The editable fields: null until touched, so they show what is stored, and back to null
  // once saved so a fresh load shows through.
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [dateDraft, setDate] = useState<string | null>(null);
  const [remindDraft, setRemindOn] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  // Set before the re-render, so a second tap in the same frame is ignored too.
  const savingRef = useRef(false);
  const starSavingRef = useRef(false);
  // The star as last shown, so two quick taps toggle from the right value.
  const starredRef = useRef(false);
  const storedStarred = !!data?.starred;
  useEffect(() => {
    if (!starSavingRef.current) starredRef.current = storedStarred;
  }, [storedStarred]);
  const storedNotes = data?.notes ?? '';
  const storedDate = data?.applied_on?.slice(0, 10) ?? '';
  const storedRemind = data?.remind_on ?? '';
  const notes = notesDraft ?? storedNotes;
  const date = dateDraft ?? storedDate;
  const remindOn = remindDraft ?? storedRemind;

  // A save started from the sheet waits for it to close before it shows an Alert (iOS).
  async function save(what: string, write: () => Promise<void>) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(what);
    try {
      await write();
      await reload();
      if (what === 'notes') setNotesDraft(null);
      if (what === 'date') setDate(null);
      if (what.startsWith('reminder')) setRemindOn(null);
    } catch (failure) {
      const message = failed(failure);
      sheet.after(() => Alert.alert('Couldn’t save that', message));
    } finally {
      savingRef.current = false;
      setSaving(null);
    }
  }

  if (data === undefined) {
    return (
      <Screen>
        {error ? (
          <Empty title="Couldn’t load this application" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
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

  const application = data;
  const info = describe(application);
  const stage = stageOf(application);
  const rounds = application.application_rounds ?? [];
  const progress = progressPercent(rounds);
  const role = appliedOnRole(application, rounds.length);
  const now = new Date();
  const today = localDay(now);
  const deadline = application.jobs?.deadline ?? null;
  const starred = !!application.starred;

  function pickStage(next: ApplicationStage) {
    sheet.closing();
    void save('stage', () => setStage(application, next));
  }

  function toggleStar() {
    if (starSavingRef.current) return;
    starSavingRef.current = true;
    const was = starredRef.current;
    starredRef.current = !was;
    // Show it at once; put it back if the save fails.
    setData((row) => (row ? { ...row, starred: !was } : row));
    setStarred(application.id, !was)
      .catch((failure) => {
        starredRef.current = was;
        setData((row) => (row ? { ...row, starred: was } : row));
        Alert.alert('Couldn’t save that', failed(failure));
      })
      .finally(() => {
        starSavingRef.current = false;
      });
  }

  function remove() {
    const go = async () => {
      try {
        await removeApplication(application.id);
        if (router.canGoBack()) router.back();
      } catch (failure) {
        Alert.alert('Couldn’t remove it', failed(failure));
      }
    };
    // Past "not started" everything added to the row goes with it: ask first, as the site does.
    Alert.alert(
      'Remove from your tracker?',
      stage === 'not_started' ? info.firm : untrackQuestion(info.firm),
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => void go() },
      ],
    );
  }

  const dateValue = dayValue(date);
  const dateChanged = date.trim() !== storedDate;
  const remindProblem = remindOn ? reminderDateProblem(remindOn, today, deadline) : null;
  const picks = reminderQuickPicks(today, deadline);

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={starred ? 'Unstar' : 'Star: keep it at the top'}
              accessibilityState={{ selected: starred }}
              hitSlop={12}
              scaleTo={1}
              opacityTo={Press.dim}
              onPress={toggleStar}>
              <SymbolView
                name={starred ? { ios: 'star.fill', android: 'star', web: 'star' } : { ios: 'star', android: 'star_outline', web: 'star_outline' }}
                tintColor={starred ? palette.warning : palette.tint}
                size={22}
              />
            </PressableScale>
          ),
        }}
      />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <View style={styles.head}>
          <FirmLogo size={64} opening={{ companies: application.jobs?.companies ?? { name: info.firm, logo_url: null } }} />
          <View style={styles.headText}>
            <Text type="subhead" style={[styles.firm, { color: palette.textSecondary }]} numberOfLines={1}>
              {info.firm}
            </Text>
            <Text accessibilityRole="header" type="title2" style={{ color: palette.text }}>
              {info.title || info.firm}
            </Text>
          </View>
        </View>

        <Group>
          <Row
            icon={{ ios: 'checklist.checked', android: 'checklist' }}
            tone={STAGE_TONES[stage]}
            title="Stage"
            pill={{ label: STAGE_LABELS[stage], tone: STAGE_TONES[stage] }}
            chevron
            actions={[]}
            onPress={() =>
              openStageSheet(router, {
                title: info.firm,
                subtitle: info.title,
                current: stage,
                onPick: pickStage,
              })
            }
          />
          {asksForDivision(application) ? (
            <Row
              icon={{ ios: 'building.2', android: 'domain' }}
              title="Division"
              subtitle={application.division ?? 'Not stated'}
              chevron
              onPress={() =>
                openChoiceSheet(router, {
                  title: 'Division',
                  subtitle: 'Which desk this application is for, for the stage counts',
                  kicker: 'Division',
                  choices: [{ key: '', label: 'Division not stated' }, ...DIVISIONS.map((division) => ({ key: division, label: division }))],
                  current: application.division ?? '',
                  onPick: (key) => {
                    sheet.closing();
                    void save('division', () => setDivision(application.id, key || null));
                  },
                })
              }
            />
          ) : null}
          {application.job_id ? (
            <Row
              icon={{ ios: 'doc.text', android: 'description' }}
              title="See the opening"
              chevron
              onPress={() => router.push({ pathname: '/opening/[id]', params: { id: application.job_id! } })}
            />
          ) : null}
          {info.url ? (
            <Row
              icon={{ ios: 'arrow.up.right', android: 'open_in_new' }}
              title="Open the application page"
              onPress={() => void openOutside(info.url!, 'browser')}
            />
          ) : null}
        </Group>

        <View style={styles.section}>
          <View style={styles.kickerRow}>
            <Kicker>Rounds</Kicker>
            {progress !== null ? <Kicker>{`Progress ${progress}%`}</Kicker> : null}
          </View>
          {rounds.length === 0 ? (
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              Add a round when an invite arrives, then move its status along. The stage follows the furthest round.
            </Text>
          ) : (
            <Group inset={Spacing.four}>
              {rounds.map((round) => {
                const day = roundDay(round);
                const open = round.status === 'upcoming' || round.status === 'scheduled';
                const when = day ? (open ? `${formatDay(day)} · ${daysLeftLabel(daysFromToday(day, now))}` : formatDay(day)) : 'No date yet';
                return (
                  <Row
                    key={round.id}
                    title={roundLabel(round)}
                    subtitle={[when, round.provider].filter(Boolean).join(' · ')}
                    pill={{ label: ROUND_STATUS_LABELS[round.status], tone: ROUND_TONES[round.status] }}
                    chevron
                    actions={[]}
                    onPress={() => router.push({ pathname: '/application/round', params: { app: application.id, round: round.id } })}
                  />
                );
              })}
            </Group>
          )}
          <Button
            label="Add a round"
            icon={{ ios: 'plus', android: 'add' }}
            onPress={() => router.push({ pathname: '/application/round', params: { app: application.id } })}
          />
        </View>

        {role ? (
          <Card style={styles.card}>
            <Kicker>{APPLIED_ON_LABELS[role]}</Kicker>
            <Field
              variant="bare"
              label={APPLIED_ON_LABELS[role]}
              placeholder="YYYY-MM-DD"
              value={date}
              onChangeText={setDate}
              autoCapitalize="none"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            {dateChanged && dateValue === undefined ? (
              <Text style={[styles.note, { color: palette.danger }]}>Write the date as YYYY-MM-DD, for example 2027-01-15.</Text>
            ) : null}
            {dateChanged ? (
              <Button
                variant="secondary"
                label={dateValue === null ? 'Clear the date' : 'Save the date'}
                busy={saving === 'date'}
                disabled={dateValue === undefined}
                onPress={() => void save('date', () => setAppliedOn(application.id, dateValue ?? null))}
              />
            ) : null}
          </Card>
        ) : null}

        {stage === 'not_started' ? (
          <Card style={styles.card}>
            <Kicker>Remind me to apply</Kicker>
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              {`${reminderLine(application.remind_on, application.reminder_sent_at, today)}. An email that morning, and a push on this phone.`}
            </Text>
            {picks.length ? (
              <View style={styles.chips}>
                {picks.map((pick) => (
                  <Chip key={pick.day} label={pick.label} selected={remindOn === pick.day} onPress={() => setRemindOn(pick.day)} />
                ))}
              </View>
            ) : null}
            <Field
              variant="bare"
              label="Reminder day"
              placeholder="YYYY-MM-DD"
              value={remindOn}
              onChangeText={setRemindOn}
              autoCapitalize="none"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            {remindOn && remindProblem ? (
              <Text style={[styles.note, { color: palette.danger }]}>{REMINDER_DATE_PROBLEM_COPY[remindProblem]}</Text>
            ) : null}
            {remindOn && remindOn !== storedRemind ? (
              <Button
                variant="secondary"
                label={remindProblem ? 'Set the reminder' : `Remind me on ${formatReminderDay(remindOn, today)}`}
                busy={saving === 'reminder'}
                disabled={!!remindProblem}
                onPress={() => void save('reminder', () => setReminder(application.id, remindOn))}
              />
            ) : null}
            {storedRemind ? (
              <Button
                variant="secondary"
                label="Remove the reminder"
                busy={saving === 'reminder-off'}
                onPress={() => void save('reminder-off', () => setReminder(application.id, null))}
              />
            ) : null}
          </Card>
        ) : null}

        <Card style={styles.card}>
          <Kicker>Notes</Kicker>
          <Field
            variant="bare"
            label="Notes"
            placeholder="Who you spoke to, what they said, what to ask next time."
            value={notes}
            onChangeText={setNotesDraft}
            multiline
          />
          <Text style={[styles.note, { color: palette.textSecondary }]}>Only you can see this.</Text>
          {(notesValue(notes) ?? '') !== (notesValue(storedNotes) ?? '') ? (
            <Button
              variant="secondary"
              label="Save notes"
              busy={saving === 'notes'}
              onPress={() => void save('notes', () => setNotes(application.id, notes))}
            />
          ) : null}
        </Card>

        <Group inset={Spacing.four}>
          <PressableScale accessibilityRole="button" onPress={remove} scaleTo={1} highlight={palette.muted} style={styles.destructive}>
            <Text type="body" style={{ color: palette.danger }}>
              Remove from tracker
            </Text>
          </PressableScale>
        </Group>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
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
  section: {
    gap: Spacing.three,
  },
  kickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  card: {
    gap: Spacing.three,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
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
