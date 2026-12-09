import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import {
  BarRow,
  BigStat,
  Choice,
  DayPicker,
  FieldRow,
  PrivacyLine,
  Prompt,
  RelatedTools,
  StatGrid,
  StepCard,
  Table,
  TextButton,
} from '@/components/tool-kit';
import { Button, Card, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useDeviceLog } from '@/hooks/use-device-log';
import { usePalette } from '@/hooks/use-palette';
import { hapticFinished } from '@/lib/haptics';
import {
  beatsPrevious,
  bestByExercise,
  EXERCISES,
  entryOneRepMax,
  exerciseLabel,
  progressionSeries,
  SESSION_TARGETS,
  trainingDays,
  weeklyHistory,
  weeksOnTarget,
  type ExerciseId,
  type LiftEntry,
} from '@/lib/fitness/lift-log';
import { addSet, parseLiftLog, removeSet } from '@/lib/fitness/lift-log-store';
import { RPE_VALUES } from '@/lib/fitness/one-rep-max';
import { localDayKey, shiftDay } from '@/lib/self-improvement/day';
import { hideSplash } from '@/lib/splash';
import { newId } from '@/lib/uuid';

const EXERCISE_OPTIONS = EXERCISES.map((exercise) => ({ value: exercise.id as ExerciseId, label: exercise.label }));
const RPE_OPTIONS = [{ value: 'none', label: 'Not recorded' }, ...RPE_VALUES.map((value) => ({ value: String(value), label: `RPE ${value}` }))];

function ProgressBars({ entries, exercise }: { entries: LiftEntry[]; exercise: ExerciseId }) {
  const palette = usePalette();
  const series = progressionSeries(entries, exercise);
  if (series.length < 2) {
    return (
      <Text style={[styles.small, { color: palette.textSecondary }]}>
        {`Log ${exerciseLabel(exercise).toLowerCase()} on two different days to see it here.`}
      </Text>
    );
  }
  const max = series.reduce((best, point) => Math.max(best, point.oneRepMax), 0);
  return (
    <View style={styles.bars}>
      {series.map((point) => (
        <BarRow
          key={point.day}
          label={point.day.slice(5)}
          value={`${point.oneRepMax} kg${point.isRecord ? ' ★' : ''}`}
          share={max > 0 ? point.oneRepMax / max : 0}
          strong={point.isRecord}
          accessibilityLabel={`${point.day}: ${point.oneRepMax} kg${point.isRecord ? ', a record' : ''}`}
        />
      ))}
    </View>
  );
}

/** simplytk.com/lift-log: log the set that mattered and watch your estimated max move. */
export default function LiftLogScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [log, update] = useDeviceLog('lift-log', parseLiftLog);
  const today = localDayKey();
  const [exercise, setExercise] = useState<ExerciseId>('squat');
  const [weight, setWeight] = useState('100');
  const [reps, setReps] = useState('5');
  const [rpe, setRpe] = useState('none');
  const [performedOn, setPerformedOn] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<ExerciseId | null>(null);
  const [chart, setChart] = useState<ExerciseId>('squat');

  const entries = log.entries;
  const target = log.target;
  const bests = useMemo(() => bestByExercise(entries), [entries]);
  const weeks = useMemo(() => weeklyHistory(entries, today, target), [entries, today, target]);
  const onTarget = useMemo(() => weeksOnTarget(weeks), [weeks]);
  const thisWeek = weeks[weeks.length - 1];
  const sessionCount = trainingDays(entries).length;
  const rpeValue = rpe === 'none' ? null : Number(rpe);
  const preview = entryOneRepMax({ weightKg: Number(weight), reps: Number(reps), rpe: rpeValue });

  const submit = () => {
    const input = { exercise, weightKg: Number(weight), reps: Number(reps), rpe: rpeValue, performedOn };
    try {
      const isRecord = beatsPrevious(input, entries);
      update((current) => addSet(current, input, localDayKey(), newId()));
      setError(null);
      setRecord(isRecord ? exercise : null);
      if (isRecord) hapticFinished();
    } catch (err) {
      setRecord(null);
      setError((err as Error).message);
    }
  };

  const confirmClear = () =>
    Alert.alert('Delete every set in your log?', 'This cannot be undone.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete my whole log', style: 'destructive', onPress: () => update((current) => ({ ...current, entries: [] })) },
    ]);

  return (
    <Screen>
      <Title eyebrow="Health & Fitness" title="Training log" subtitle="Log the set that mattered and watch your estimated max move." />

      <StepCard step={1} title="Log a set">
        <Choice label="Exercise" options={EXERCISE_OPTIONS} value={exercise} onChange={setExercise} />
        <FieldRow>
          <Field keyboardType="decimal-pad" label="Weight (kg)" value={weight} onChangeText={setWeight} />
          <Field label="Reps" value={reps} onChangeText={setReps} keyboardType="number-pad" />
        </FieldRow>
        <Choice label="RPE (optional)" options={RPE_OPTIONS} value={rpe} onChange={setRpe} />
        <DayPicker label="Date" day={performedOn} onChange={setPerformedOn} min={shiftDay(today, -365)} max={today} today={today} />
        {preview !== null ? (
          <Text style={[styles.body, Tabular, { color: palette.textSecondary }]}>
            Worth as a 1RM <Text style={[styles.strong, { color: palette.text }]}>{`${preview} kg`}</Text>
          </Text>
        ) : null}
        <Button label="Log it" onPress={submit} />
        {error ? (
          <Text accessibilityRole="alert" style={[styles.error, { backgroundColor: palette.dangerSoft, color: palette.text }]}>
            {error}
          </Text>
        ) : null}
        {record ? (
          <Text accessibilityRole="alert" style={[styles.body, { color: palette.success }]}>
            {`A record for your ${exerciseLabel(record).toLowerCase()}.`}
          </Text>
        ) : null}
      </StepCard>

      {entries.length === 0 ? <Prompt>Nothing logged yet. Add your last heavy set to start.</Prompt> : null}

      {entries.length > 0 ? (
        <>
          <StatGrid>
            <BigStat label="Weeks on target" value={String(onTarget)} detail={onTarget > 0 ? 'in a row' : undefined} emphasis />
            <BigStat
              label="This week"
              value={`${thisWeek?.sessions ?? 0}/${target}`}
              detail={thisWeek?.hitTarget ? 'Target hit' : 'sessions'}
            />
            <BigStat
              label="Logged"
              value={String(entries.length)}
              unit={entries.length === 1 ? 'set' : 'sets'}
              detail={`${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}`}
            />
          </StatGrid>

          <Card>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              Consistency
            </Text>
            <Choice
              label="Sessions a week"
              options={SESSION_TARGETS.map((option) => ({ value: option as number, label: String(option) }))}
              value={target}
              onChange={(value) => update((current) => ({ ...current, target: value }))}
            />
            <View style={styles.weeks}>
              {weeks.map((week) => {
                const height = Math.min(100, (week.sessions / Math.max(target, 1)) * 100);
                return (
                  <View
                    key={week.weekStart}
                    style={styles.week}
                    accessible
                    accessibilityLabel={`Week of ${week.weekStart}: ${week.sessions} sessions${week.hitTarget ? ', target hit' : ''}`}>
                    <View style={[styles.weekTrack, { backgroundColor: palette.raised }]}>
                      <View
                        style={[
                          styles.weekFill,
                          {
                            height: `${Math.max(height, week.sessions > 0 ? 8 : 3)}%`,
                            backgroundColor: week.hitTarget ? palette.tint : week.inProgress ? palette.tintSoft : palette.faint,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.tiny, Tabular, { color: palette.text }]}>{week.sessions}</Text>
                    <Text style={[styles.tiny, Tabular, { color: palette.textSecondary }]}>
                      {week.inProgress ? 'now' : week.weekStart.slice(5)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card>

          <Card>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              Progression
            </Text>
            <Choice label="Lift" options={EXERCISE_OPTIONS} value={chart} onChange={setChart} />
            <ProgressBars entries={entries} exercise={chart} />
          </Card>

          {bests.length > 0 ? (
            <Table
              title="Your bests"
              columns={['Lift', 'Est. 1RM', 'From', 'Heaviest']}
              rows={bests.map((best) => [
                exerciseLabel(best.exercise),
                `${best.bestOneRepMax} kg`,
                `${best.bestEntry.weightKg} x ${best.bestEntry.reps}`,
                `${best.heaviestWeight} kg`,
              ])}
            />
          ) : null}

          <Card>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              Recent sets
            </Text>
            {entries.slice(0, 40).map((item) => {
              const estimate = entryOneRepMax(item);
              return (
                <View key={item.id} style={[styles.set, { borderTopColor: palette.hair }]}>
                  <View style={styles.setText}>
                    <Text style={[styles.body, { color: palette.text }]}>{exerciseLabel(item.exercise)}</Text>
                    <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
                      {`${item.performedOn} · ${item.weightKg} x ${item.reps}${item.rpe !== null ? ` · RPE ${item.rpe}` : ''} · ${
                        estimate === null ? 'too many reps' : `${estimate} kg`
                      }`}
                    </Text>
                  </View>
                  <TextButton
                    label="Delete"
                    tone="danger"
                    accessibilityLabel={`Delete ${exerciseLabel(item.exercise)} ${item.weightKg} x ${item.reps} on ${item.performedOn}`}
                    onPress={() => update((current) => removeSet(current, item.id))}
                  />
                </View>
              );
            })}
          </Card>
        </>
      ) : null}

      <PrivacyLine>
        Only you can see this. The log is kept on this phone for your account; it is not on your simplytk.com log yet
        and never on a leaderboard.
      </PrivacyLine>
      {entries.length > 0 ? <TextButton label="Delete my whole log" tone="danger" onPress={confirmClear} /> : null}

      <RelatedTools
        tools={[
          { to: '/one-rep-max', title: 'One rep max calculator', body: 'The same estimate, without logging.' },
          { to: '/strength-score', title: 'Strength score', body: 'DOTS, IPF GL and Wilks from your total.' },
          { to: '/plate-calculator', title: 'Plate calculator', body: 'What goes on each side of the bar.' },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  tiny: { fontSize: 10 },
  strong: { fontWeight: '700' },
  heading: { fontSize: 17, fontWeight: '600' },
  error: { borderRadius: Radius.small, padding: Spacing.three, fontSize: 14, overflow: 'hidden' },
  bars: { gap: 6 },
  weeks: { flexDirection: 'row', gap: 6, alignItems: 'flex-end' },
  week: { flex: 1, alignItems: 'center', gap: 2 },
  weekTrack: { width: '100%', height: 80, borderRadius: 4, justifyContent: 'flex-end', overflow: 'hidden' },
  weekFill: { width: '100%', borderRadius: 4 },
  set: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two },
  setText: { flex: 1, gap: 2 },
});
