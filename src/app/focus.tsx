import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { GroupTitle, MathNote, PrivacyLine, RelatedTools, Stepper, TextButton } from '@/components/tool-kit';
import { Button, Card, Chip, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useDeviceLog } from '@/hooks/use-device-log';
import { usePalette } from '@/hooks/use-palette';
import { hapticFinished } from '@/lib/haptics';
import { localDayKey } from '@/lib/self-improvement/day';
import { deleteSession, finishTimer, parseFocusState, recentLabels, type FinishOutcome } from '@/lib/self-improvement/focus-store';
import {
  calendarGrid,
  clampGoal,
  dayStreak,
  focusTotals,
  formatClock,
  formatMinutes,
  goalPercent,
  isComplete,
  isPaused,
  LABEL_SUGGESTIONS,
  LENGTH_PRESETS,
  MAX_GOAL_MINUTES,
  MAX_LABEL_LENGTH,
  MAX_LENGTH_MINUTES,
  MIN_GOAL_MINUTES,
  MIN_LENGTH_MINUTES,
  minutesByLabel,
  pauseTimer,
  remainingMs,
  resumeTimer,
  startTimer,
  type RunningTimer,
} from '@/lib/self-improvement/focus-timer';
import { hideSplash } from '@/lib/splash';
import { newId } from '@/lib/uuid';

type Outcome = FinishOutcome | { kind: 'discarded' };

const END_NOTIFICATION = 'focus-timer-end';

/**
 * The website shows a system notification when a session ends in a tab nobody is looking
 * at. The app's equivalent: while it is in the background, a local notification is due at
 * the moment the timer ends, and only where notifications are already allowed (nothing is
 * asked for here). It is taken back the moment the app is open again.
 */
async function scheduleEndNotification(timer: RunningTimer, now: number) {
  try {
    const left = remainingMs(timer, now);
    if (isPaused(timer) || left <= 0) return;
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    await Notifications.scheduleNotificationAsync({
      identifier: END_NOTIFICATION,
      content: { title: 'Focus session finished', body: `${formatMinutes(Math.round(timer.lengthMs / 60_000))} on ${timer.label}.` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(now + left) },
    });
  } catch {
    // No notification on this device. The timer does not depend on it.
  }
}

function cancelEndNotification() {
  try {
    void Notifications.cancelScheduledNotificationAsync(END_NOTIFICATION).catch(() => {});
  } catch {
    // Nothing was scheduled.
  }
}

function outcomeLine(outcome: Outcome): string {
  if (outcome.kind === 'logged') return `${formatMinutes(outcome.session.minutes)} logged`;
  if (outcome.kind === 'short') return 'Under a minute, not logged';
  return 'Discarded';
}

/** simplytk.com/focus: a study timer that logs the minutes you were really focused. */
export default function FocusScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [state, update] = useDeviceLog('focus', parseFocusState);
  const [now, setNow] = useState(() => Date.now());
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const timer = state.timer;
  const today = localDayKey(new Date(now));
  const latestTimer = useRef(timer);
  useEffect(() => {
    latestTimer.current = timer;
  });

  // The clock is worked out from timestamps; the tick only asks for a redraw. A timer that
  // ran out, here or while the app was closed, is logged on the next tick.
  useEffect(() => {
    if (!timer || isPaused(timer)) return;
    const id = setInterval(() => {
      const at = Date.now();
      if (isComplete(timer, at)) {
        let result: FinishOutcome | null = null;
        update((current) => {
          // Only the timer this tick was started for: a second tick before the redraw finds
          // it already logged and changes nothing.
          if (current.timer?.id !== timer.id) return current;
          const finished = finishTimer(current, at, localDayKey(new Date(timer.startedAt)));
          result = finished.outcome;
          return finished.state;
        });
        if (result) {
          setOutcome(result);
          hapticFinished();
        }
      }
      setNow(at);
    }, 250);
    return () => clearInterval(id);
  }, [timer, update]);

  // Back from the background: redraw at once (the day may have changed while away, with no
  // timer ticking) and take back the end-of-session notification. Going away: set it.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        cancelEndNotification();
        setNow(Date.now());
      } else if (next === 'background' && latestTimer.current) {
        void scheduleEndNotification(latestTimer.current, Date.now());
      }
    });
    return () => subscription.remove();
  }, []);

  const start = () => {
    const at = Date.now();
    setNow(at);
    setOutcome(null);
    setConfirmDiscard(false);
    update((current) => ({
      ...current,
      timer: startTimer({ id: newId(), label: current.label, lengthMinutes: current.lengthMinutes, now: at }),
    }));
  };

  const finishNow = () => {
    if (!timer) return;
    const day = localDayKey(new Date(timer.startedAt));
    let result: FinishOutcome | null = null;
    update((current) => {
      const finished = finishTimer(current, Date.now(), day);
      result = finished.outcome;
      return finished.state;
    });
    setOutcome(result);
    setConfirmDiscard(false);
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

  const togglePause = () => {
    const at = Date.now();
    setNow(at);
    update((current) =>
      current.timer
        ? { ...current, timer: isPaused(current.timer) ? resumeTimer(current.timer, at) : pauseTimer(current.timer, at) }
        : current,
    );
  };

  const totals = useMemo(() => focusTotals(state.sessions, today), [state.sessions, today]);
  const streak = useMemo(() => dayStreak(state.sessions, today), [state.sessions, today]);
  const grid = useMemo(() => calendarGrid(state.sessions, today, state.goal), [state.sessions, today, state.goal]);
  const byLabel = useMemo(() => minutesByLabel(state.sessions, today), [state.sessions, today]);
  const recent = useMemo(() => recentLabels(state.sessions), [state.sessions]);
  const labelChoices = useMemo(() => {
    const seen = new Set(recent.map((label) => label.toLowerCase()));
    return [...recent, ...LABEL_SUGGESTIONS.filter((label) => !seen.has(label.toLowerCase()))].slice(0, 10);
  }, [recent]);
  const percent = goalPercent(totals.today, state.goal);
  const shown = timer ? remainingMs(timer, now) : state.lengthMinutes * 60_000;
  const paused = timer ? isPaused(timer) : false;
  const shades = [palette.raised, `${palette.tint}40`, `${palette.tint}80`, `${palette.tint}BF`, palette.tint];

  return (
    <Screen>
      <Title eyebrow="Study tools" title="Focus Timer" subtitle="Set the dial, press play." />

      <Card>
        <Text
          accessibilityRole="timer"
          accessibilityLabel={`${formatClock(shown)} ${timer ? (paused ? 'left, paused' : 'left') : 'set'}`}
          style={[styles.clock, Tabular, { color: palette.text }]}>
          {formatClock(shown)}
        </Text>
        <Text style={[styles.center, { color: palette.textSecondary }]}>
          {timer ? `${timer.label}${paused ? ' · Paused' : ''}` : state.label}
        </Text>

        {timer ? (
          <>
            <View style={styles.actions}>
              <Button label={paused ? 'Resume' : 'Pause'} onPress={togglePause} />
              <Button label="Finish now" variant="secondary" onPress={finishNow} />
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
            <View style={styles.chips}>
              {LENGTH_PRESETS.map((minutes) => (
                <Chip
                  key={minutes}
                  label={`${minutes} min`}
                  selected={state.lengthMinutes === minutes}
                  onPress={() => update((current) => ({ ...current, lengthMinutes: minutes }))}
                />
              ))}
            </View>
            <Stepper
              label="Length"
              value={state.lengthMinutes}
              display={`${state.lengthMinutes} min`}
              onChange={(lengthMinutes) => update((current) => ({ ...current, lengthMinutes }))}
              min={MIN_LENGTH_MINUTES}
              max={MAX_LENGTH_MINUTES}
              step={5}
            />
            <Field
              label="What are you working on?"
              value={state.label}
              onChangeText={(label) => update((current) => ({ ...current, label }))}
              keyboardType="default"
              autoCapitalize="sentences"
              maxLength={MAX_LABEL_LENGTH}
            />
            <View style={styles.chips}>
              {labelChoices.map((label) => (
                <Chip
                  key={label}
                  label={label}
                  selected={state.label === label}
                  onPress={() => update((current) => ({ ...current, label }))}
                />
              ))}
            </View>
            <Button label="Start" onPress={start} />
          </>
        )}
        {outcome ? (
          <Text accessibilityLiveRegion="polite" style={[styles.center, { color: palette.textSecondary }]}>
            {outcomeLine(outcome)}
          </Text>
        ) : null}
      </Card>

      <GroupTitle>Today</GroupTitle>
      <Card>
        <View style={styles.headRow}>
          <Text style={[styles.big, Tabular, { color: palette.text }]}>{formatMinutes(totals.today)}</Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{`of ${formatMinutes(state.goal)} goal`}</Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Daily goal"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={[styles.track, { backgroundColor: palette.raised }]}>
          <View style={[styles.fill, { width: `${percent}%`, backgroundColor: palette.tint }]} />
        </View>
        <Stepper
          label="Daily goal"
          value={state.goal}
          display={formatMinutes(state.goal)}
          onChange={(goal) => update((current) => ({ ...current, goal: clampGoal(goal) }))}
          min={MIN_GOAL_MINUTES}
          max={MAX_GOAL_MINUTES}
          step={10}
        />
        <View style={styles.stats}>
          <Stat label="This week" value={formatMinutes(totals.week)} />
          <Stat label="Day streak" value={String(streak)} />
          <Stat label="Last 28 days" value={formatMinutes(totals.recent)} />
        </View>
      </Card>

      <GroupTitle>Last 28 days</GroupTitle>
      <Card>
        <View style={styles.grid}>
          {grid.map((cell) => (
            <View
              key={cell.day}
              accessible
              accessibilityLabel={`${cell.day}: ${cell.minutes > 0 ? formatMinutes(cell.minutes) : 'nothing logged'}`}
              style={[
                styles.cell,
                { backgroundColor: shades[cell.level] },
                cell.day === today && { borderWidth: 2, borderColor: palette.text },
              ]}
            />
          ))}
        </View>
        {byLabel.length > 0 ? (
          byLabel.slice(0, 6).map((row) => (
            <View key={row.label} style={styles.labelRow}>
              <Text style={[styles.body, { color: palette.text }]} numberOfLines={1}>
                {row.label}
              </Text>
              <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
                {`${formatMinutes(row.minutes)} · ${row.sessions} ${row.sessions === 1 ? 'session' : 'sessions'}`}
              </Text>
            </View>
          ))
        ) : (
          <Text style={[styles.small, { color: palette.textSecondary }]}>Nothing logged yet. Your first session shows here.</Text>
        )}
      </Card>

      {state.sessions.length > 0 ? (
        <>
          <GroupTitle>Recent sessions</GroupTitle>
          <Card>
            {state.sessions.slice(0, 10).map((session) => (
              <View key={session.id} style={styles.labelRow}>
                <View style={styles.flex}>
                  <Text style={[styles.body, { color: palette.text }]} numberOfLines={1}>
                    {session.label}
                  </Text>
                  <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
                    {`${session.day} · ${formatMinutes(session.minutes)}`}
                  </Text>
                </View>
                <TextButton
                  label="Delete"
                  tone="muted"
                  accessibilityLabel={`Delete ${session.label}, ${formatMinutes(session.minutes)} on ${session.day}`}
                  onPress={() =>
                    Alert.alert('Delete this session?', `${session.label}, ${formatMinutes(session.minutes)}`, [
                      { text: 'Keep it', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => update((current) => deleteSession(current, session.id)) },
                    ])
                  }
                />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <MathNote>
        How the timer keeps time: the countdown is worked out from the clock, not by counting seconds, so it stays right when
        the app is in the background or your phone locks. If it ends while you are away, it is logged when you come back.
      </MathNote>
      <MathNote>
        What gets logged: the label, the day and the minutes you were actually focused. Paused time is left out. Finish early
        and you keep the whole minutes done so far; under a minute logs nothing. A day counts towards your streak once it has
        one session, and today does not break the streak until it is over.
      </MathNote>
      <PrivacyLine>
        Your sessions are kept on this phone for your account. They are not on your simplytk.com focus log yet.
      </PrivacyLine>

      <RelatedTools
        tools={[
          { to: '/habit-tracker', title: 'Habit tracker', body: 'Make a daily study block a habit.' },
          { to: '/diary', title: 'Daily diary', body: 'A line on how the work went.' },
        ]}
      />
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.stat, { backgroundColor: palette.raised }]}>
      <Text style={[styles.statValue, Tabular, { color: palette.text }]}>{value}</Text>
      <Text style={[styles.small, { color: palette.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  clock: { fontSize: 64, fontWeight: '600', textAlign: 'center' },
  center: { textAlign: 'center', fontSize: 15 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  headRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  big: { fontSize: 28, fontWeight: '600' },
  small: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 15 },
  track: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
  stats: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, borderRadius: Radius.small, padding: Spacing.two, gap: 2 },
  statValue: { fontSize: 17, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '12%', aspectRatio: 1, borderRadius: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 44 },
});
