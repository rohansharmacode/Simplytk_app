import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { BoardRow, BoardTable } from '@/components/board-table';
import { ToggleRow } from '@/components/community';
import { Field } from '@/components/field';
import { StatTiles } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { PrivacyLine, TextButton } from '@/components/tool-kit';
import { Button, Card, Empty, Kicker, Loading, Screen, Segmented, Title } from '@/components/ui';
import { MonoFont, Spacing, Tabular, Type } from '@/constants/theme';
import { useDeviceLog } from '@/hooks/use-device-log';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { hapticFinished, hapticSelect } from '@/lib/haptics';
import { localDayKey } from '@/lib/self-improvement/day';
import { MAX_LABEL_LENGTH } from '@/lib/self-improvement/focus-timer';
import { useSession } from '@/lib/session';
import {
  getStudyBoard,
  getStudyStats,
  logStudySession,
  phoneTimeZone,
  setStudySharing,
  SiteApiError,
  SiteApiMissing,
} from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import {
  barHeights,
  barLabel,
  boardName,
  chaseLine,
  dayInitial,
  dequeue,
  enqueue,
  formatStopwatch,
  formatStudyTime,
  isStudyPaused,
  NO_SUBJECT,
  parseStudyBoard,
  parseStudyState,
  parseStudyStats,
  pauseStudy,
  reachedCap,
  resumeStudy,
  sessionFromStudy,
  spokenStudyTime,
  startStudy,
  streakLine,
  studiedMs,
  UPLOAD_BATCH,
  uploadBody,
  uploadVerdict,
  withPending,
  type StudyPeriod,
  type StudyState,
} from '@/lib/study';
import { newId } from '@/lib/uuid';

const PERIODS = [
  ['week', 'This week'],
  ['all', 'All time'],
] as const;

type Outcome = { kind: 'logged'; minutes: number } | { kind: 'short' } | { kind: 'discarded' };

function outcomeLine(outcome: Outcome, queued: boolean): string {
  if (outcome.kind === 'discarded') return 'Discarded';
  if (outcome.kind === 'short') return 'Under a minute, not logged';
  return `${formatStudyTime(outcome.minutes)} logged${queued ? '. It uploads when you are back online' : ''}`;
}

/**
 * Study time: a stopwatch for a study session, the student's totals and a race against
 * friends. The stopwatch is timestamps kept on the phone (src/lib/study.ts), so it keeps
 * running with the app in the background or closed; the one-second tick only redraws.
 * Stopped sessions wait in a queue on the phone and go up to simplytk.com when there is a
 * connection, into the same study log as the website's focus timer.
 */
export default function StudyScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const session = useSession();
  const [state, update] = useDeviceLog<StudyState>('study', parseStudyState);
  const [now, setNow] = useState(() => Date.now());
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [period, setPeriod] = useState<StudyPeriod>('week');
  const [sharingBusy, setSharingBusy] = useState(false);
  const [sharingError, setSharingError] = useState<string | null>(null);
  const timer = state.timer;
  const today = localDayKey(new Date(now));

  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  const signedIn = !!session;
  const stats = useLoad(
    async () => {
      if (!signedIn) return null;
      const parsed = parseStudyStats(await getStudyStats());
      if (parsed) update((current) => ({ ...current, stats: parsed }));
      return parsed;
    },
    signedIn ? 'in' : 'out',
  );
  const board = useLoad(async () => (signedIn ? parseStudyBoard(await getStudyBoard(period)) : null), `${period}-${signedIn}`);
  // Stable across renders, unlike the objects useLoad returns.
  const reloadStats = stats.reload;
  const reloadBoard = board.reload;

  // ---- Uploading the queue: one run at a time, in order, stopping at the first retry.
  const flushing = useRef(false);
  const flush = useCallback(async () => {
    if (flushing.current || !signedIn) return;
    flushing.current = true;
    let sent = 0;
    try {
      const batch = latest.current.queue.slice(0, UPLOAD_BATCH);
      for (const item of batch) {
        let verdict: ReturnType<typeof uploadVerdict>;
        try {
          await logStudySession(uploadBody(item, phoneTimeZone()));
          verdict = 'sent';
        } catch (failure) {
          if (failure instanceof SiteApiMissing) verdict = 'retry';
          else if (failure instanceof SiteApiError) verdict = uploadVerdict(failure.status, failure.message);
          else verdict = uploadVerdict(null);
        }
        if (verdict === 'retry') break;
        update((current) => ({
          ...current,
          queue: dequeue(current.queue, [item.id]),
        }));
        if (verdict === 'sent') sent += 1;
      }
    } finally {
      flushing.current = false;
    }
    if (sent > 0) {
      void reloadStats();
      void reloadBoard();
    }
  }, [signedIn, update, reloadStats, reloadBoard]);

  useFocusEffect(
    useCallback(() => {
      void flush();
    }, [flush]),
  );

  // Back from the background: redraw at once and try the queue again.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        setNow(Date.now());
        void flush();
      }
    });
    return () => subscription.remove();
  }, [flush]);

  const stop = useCallback(
    (at: number) => {
      let result: Outcome | null = null;
      update((current) => {
        if (!current.timer) return current;
        const logged = sessionFromStudy(current.timer, at);
        result = logged ? { kind: 'logged', minutes: logged.minutes } : { kind: 'short' };
        const next = { ...current, timer: null, queue: logged ? enqueue(current.queue, logged) : current.queue };
        // The upload below runs before the next render, so it reads the queue from here.
        latest.current = next;
        return next;
      });
      if (result) {
        setOutcome(result);
        if ((result as Outcome).kind === 'logged') hapticFinished();
      }
      setConfirmDiscard(false);
      void flush();
    },
    [update, flush],
  );

  // The tick only redraws; time is worked out from timestamps. The stopwatch stops itself at
  // the longest session the site takes.
  useEffect(() => {
    if (!timer || isStudyPaused(timer)) return;
    const id = setInterval(() => {
      const at = Date.now();
      if (reachedCap(timer, at)) stop(at);
      setNow(at);
    }, 1000);
    return () => clearInterval(id);
  }, [timer, stop]);

  const start = () => {
    const at = Date.now();
    setNow(at);
    setOutcome(null);
    setConfirmDiscard(false);
    update((current) => ({
      ...current,
      timer: startStudy({ id: newId(), subject: current.subject, now: at }),
    }));
  };

  const togglePause = () => {
    const at = Date.now();
    setNow(at);
    update((current) =>
      current.timer
        ? {
            ...current,
            timer: isStudyPaused(current.timer) ? resumeStudy(current.timer, at) : pauseStudy(current.timer, at),
          }
        : current,
    );
  };

  const discard = () => {
    if (!confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    update((current) => ({ ...current, timer: null }));
    setOutcome({ kind: 'discarded' });
    setConfirmDiscard(false);
  };

  const share = async (on: boolean) => {
    setSharingBusy(true);
    setSharingError(null);
    try {
      await setStudySharing(on);
      hapticSelect();
      await Promise.all([reloadStats(), reloadBoard()]);
    } catch (failure) {
      setSharingError(failure instanceof SiteApiError ? failure.message : 'Couldn’t save this. Check your connection and try again.');
    } finally {
      setSharingBusy(false);
    }
  };

  const shown = withPending(stats.data ?? state.stats, state.queue, today);
  const heights = barHeights(shown.days);
  const studied = timer ? studiedMs(timer, now) : 0;
  const paused = timer ? isStudyPaused(timer) : false;
  const sharing = board.data?.sharing ?? shown.sharing;
  const entries = board.data?.entries ?? [];
  const chase = board.data ? chaseLine(entries, period) : null;
  const subjectShown = timer ? timer.subject || NO_SUBJECT : '';

  return (
    <Screen
      refreshing={stats.refreshing}
      onRefresh={() => {
        void flush();
        void stats.refresh();
        void board.refresh();
      }}>
      <Title eyebrow="Study tools" title="Study time" subtitle="Time your study. Race your friends." />

      {session === null ? (
        <Empty
          title="Sign in to track your study"
          body="Your study time is saved to your simplytk account and ranked against friends who share theirs."
          action={<Button label="Sign in" onPress={() => router.push('/sign-in')} />}
        />
      ) : (
        <>
          <Card style={styles.timerCard}>
            <Text
              accessibilityRole="timer"
              accessibilityLabel={`${spokenStudyTime(Math.floor(studied / 60_000))} studied${paused ? ', paused' : ''}`}
              style={[styles.clock, Tabular, { color: timer ? palette.text : palette.textSecondary }]}>
              {formatStopwatch(studied)}
            </Text>
            {timer ? (
              <>
                <Text style={[styles.center, { color: palette.textSecondary }]}>{paused ? `${subjectShown} · Paused` : subjectShown}</Text>
                <View style={styles.actions}>
                  <View style={styles.action}>
                    <Button label={paused ? 'Resume' : 'Pause'} onPress={togglePause} />
                  </View>
                  <View style={styles.action}>
                    <Button label="Stop and save" variant="secondary" onPress={() => stop(Date.now())} />
                  </View>
                </View>
                <TextButton
                  label={confirmDiscard ? 'Press again to discard' : 'Discard'}
                  tone="danger"
                  accessibilityLabel={confirmDiscard ? 'Press again to discard this session' : 'Discard this session'}
                  onPress={discard}
                />
              </>
            ) : (
              <>
                <Field
                  label="Subject (optional)"
                  variant="bare"
                  value={state.subject}
                  onChangeText={(subject) => update((current) => ({ ...current, subject }))}
                  autoCapitalize="sentences"
                  maxLength={MAX_LABEL_LENGTH}
                />
                <Button label="Start" onPress={start} />
              </>
            )}
            {outcome ? (
              <Text accessibilityLiveRegion="polite" style={[styles.center, { color: palette.textSecondary }]}>
                {outcomeLine(outcome, stats.error !== null && state.queue.length > 0)}
              </Text>
            ) : null}
          </Card>

          <View style={styles.sectionTitle}>
            <Kicker>Your study</Kicker>
          </View>
          <StatTiles
            columns={3}
            items={[
              {
                label: 'Today',
                value: formatStudyTime(shown.todayMinutes),
                tone: 'tint',
              },
              { label: 'This week', value: formatStudyTime(shown.weekMinutes) },
              { label: 'Total', value: formatStudyTime(shown.totalMinutes) },
            ]}
          />
          <Card style={styles.streakCard}>
            <View style={styles.streakRow}>
              <Text
                style={[
                  styles.streakNumber,
                  Tabular,
                  {
                    color: shown.streak > 0 ? palette.warning : palette.textSecondary,
                  },
                ]}>
                {shown.streak}
              </Text>
              <View style={styles.flex}>
                <Text style={[styles.headline, { color: palette.text }]}>
                  {shown.streak === 1 ? 'day study streak' : 'days study streak'}
                </Text>
                <Text style={[styles.note, { color: palette.textSecondary }]}>{streakLine(shown)}</Text>
              </View>
            </View>
            <View style={styles.bars} accessibilityLabel="Study time, last 14 days">
              {shown.days.map((row, index) => (
                <View key={row.day} style={styles.barCell} accessible accessibilityLabel={barLabel(row, today)}>
                  <View style={[styles.barTrack, { backgroundColor: palette.raised }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.round(heights[index] * 100)}%`,
                          backgroundColor: row.day === today ? palette.tint : `${palette.tint}80`,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.barDay,
                      {
                        color: row.day === today ? palette.tint : palette.faint,
                      },
                    ]}>
                    {dayInitial(row.day)}
                  </Text>
                </View>
              ))}
            </View>
            {state.queue.length > 0 ? (
              <Text style={[styles.note, { color: palette.faint }]}>
                {state.queue.length === 1 ? '1 session' : `${state.queue.length} sessions`} waiting to upload
              </Text>
            ) : null}
          </Card>

          <View style={styles.sectionTitle}>
            <Kicker>Friends</Kicker>
          </View>
          {board.missing ? (
            <Empty title="Coming to the app soon" body="The friends board is waiting on a website update." />
          ) : (
            <>
              <Card>
                <ToggleRow
                  title="Share my study time with friends"
                  subtitle="Friends who share theirs see your total minutes. Never your subjects or sessions."
                  value={sharing}
                  disabled={sharingBusy || !board.data}
                  onChange={(on) => void share(on)}
                />
                {sharingError ? <Text style={[styles.note, { color: palette.danger }]}>{sharingError}</Text> : null}
              </Card>
              <Segmented options={PERIODS} value={period} onChange={setPeriod} bleed={false} />
              {!board.data ? (
                board.error ? (
                  <Empty
                    title="Couldn’t load the board"
                    body="Check your connection and try again."
                    action={<Button variant="secondary" label="Try again" onPress={() => void board.reload()} />}
                  />
                ) : (
                  <Loading />
                )
              ) : (
                <>
                  {chase ? <Text style={[styles.chase, { color: palette.text }]}>{chase}</Text> : null}
                  <BoardTable>
                    {entries.map((entry) => (
                      <BoardRow
                        key={entry.userId}
                        rank={entry.rank}
                        name={boardName(entry)}
                        score={formatStudyTime(entry.minutes)}
                        scoreLabel={spokenStudyTime(entry.minutes)}
                        isYou={entry.isMe}
                      />
                    ))}
                  </BoardTable>
                  {!sharing ? (
                    <Text style={[styles.note, { color: palette.textSecondary }]}>
                      Turn on sharing to see friends who share theirs. Add friends from Friends in More.
                    </Text>
                  ) : entries.length < 2 ? (
                    <Text style={[styles.note, { color: palette.textSecondary }]}>
                      None of your friends share their study time yet. Ask them to turn it on here.
                    </Text>
                  ) : null}
                </>
              )}
            </>
          )}
        </>
      )}

      <PrivacyLine>
        Sessions are saved to your simplytk account with the website&apos;s focus timer, and wait on this phone while you are offline.
        Paused time is not counted, and a session stops itself at 5 hours.
      </PrivacyLine>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  timerCard: { gap: Spacing.three },
  clock: { ...Type.score, fontFamily: MonoFont, textAlign: 'center' },
  center: { ...Type.subhead, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.three },
  action: { flex: 1 },
  sectionTitle: { marginTop: Spacing.two },
  streakCard: { gap: Spacing.three },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  streakNumber: { ...Type.title1 },
  headline: { ...Type.headline },
  note: { ...Type.footnote },
  chase: { ...Type.headline },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 96 },
  barCell: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  barTrack: {
    flex: 1,
    width: '100%',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 4 },
  barDay: { ...Type.caption2 },
});
