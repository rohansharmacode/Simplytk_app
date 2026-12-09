import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import {
  BigStat,
  Choice,
  FieldRow,
  FoodSupport,
  MathNote,
  Notice,
  Prompt,
  RelatedTools,
  StatGrid,
  StepCard,
  Stepper,
  Table,
  TextButton,
} from '@/components/tool-kit';
import { Card, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { projectTimeline, summariseTimeline, TRAINING_LEVELS, type TimelineWeek, type TrainingLevel } from '@/lib/fitness/body-change';
import {
  ageGate,
  MAX_GAIN_RATE_PCT,
  MAX_LOSS_RATE_PCT,
  UNDER_18_NOTICE,
  type BiologicalSex,
} from '@/lib/fitness/safeguarding';
import { parseNumber } from '@/lib/fitness/units';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

const SEXES = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const;

/** Bodyweight across the plan as columns, with the start and finish labelled. */
function WeightCurve({ weeks }: { weeks: TimelineWeek[] }) {
  const palette = usePalette();
  if (weeks.length < 2) return null;
  const weights = weeks.map((week) => week.weightKg);
  const low = Math.min(...weights);
  const high = Math.max(...weights);
  const span = high - low || 1;
  const first = weeks[0];
  const last = weeks[weeks.length - 1];
  // At most 52 columns, so a two-year plan still fits a phone.
  const stride = Math.ceil(weeks.length / 52);
  const shown = weeks.filter((_, index) => index % stride === 0 || index === weeks.length - 1);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Weight from ${first.weightKg} kg to ${last.weightKg} kg over ${last.week} weeks`}
      style={styles.curve}>
      <View style={styles.curveHead}>
        <Text style={[styles.strong, Tabular, { color: palette.text }]}>{`${first.weightKg} kg`}</Text>
        <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
          {`${last.week} weeks, ${first.calories} to ${last.calories} kcal`}
        </Text>
        <Text style={[styles.strong, Tabular, { color: palette.tint }]}>{`${last.weightKg} kg`}</Text>
      </View>
      <View style={styles.columns}>
        {shown.map((week) => (
          <View
            key={week.week}
            style={[
              styles.column,
              { height: `${12 + ((week.weightKg - low) / span) * 88}%`, backgroundColor: palette.tint, opacity: 0.55 },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

/** simplytk.com/cut-or-bulk: how long it takes, what to eat each week, and the fat and muscle split. */
export default function CutOrBulkScreen() {
  useFocusEffect(hideSplash);
  const [sex, setSex] = useState<BiologicalSex>('male');
  const [age, setAge] = useState('20');
  const [startWeight, setStartWeight] = useState('85');
  const [targetWeight, setTargetWeight] = useState('78');
  const [maintenance, setMaintenance] = useState('2700');
  const [rate, setRate] = useState(0.5);
  const [level, setLevel] = useState<TrainingLevel>('intermediate');

  const ageValue = parseNumber(age);
  const isUnder18 = ageValue !== null && ageGate(ageValue) === 'under-18';
  const start = parseNumber(startWeight);
  const target = parseNumber(targetWeight);
  const wantsToLose = start !== null && target !== null && target < start;
  const blocked = isUnder18 && wantsToLose;
  // Losing and gaining have different caps, so a rate chosen for a cut can sit above the gain
  // cap once the goal flips. Clamped before it is shown or used.
  const maxRate = wantsToLose ? MAX_LOSS_RATE_PCT : MAX_GAIN_RATE_PCT;
  const effectiveRate = Math.min(rate, maxRate);

  const result = useMemo(() => {
    const maintenanceValue = parseNumber(maintenance);
    if (start === null || target === null || maintenanceValue === null || blocked) return null;
    return projectTimeline({
      startWeightKg: start,
      targetWeightKg: target,
      maintenance: maintenanceValue,
      ratePct: effectiveRate,
      sex,
      trainingLevel: level,
    });
  }, [start, target, maintenance, effectiveRate, sex, level, blocked]);
  const summary = result ? summariseTimeline(result.weeks) : [];
  const months = result ? Math.round(result.totalWeeks / 4.35) : 0;

  return (
    <Screen>
      <Title eyebrow="Health & Fitness" title="Cut or bulk" subtitle="How long it takes, what to eat each week, and the fat and muscle split." />

      <StepCard step={1} title="You">
        <Choice label="Sex" options={SEXES} value={sex} onChange={setSex} />
        <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" />
        <Choice
          label={`Training age: ${TRAINING_LEVELS.find((option) => option.id === level)?.detail ?? ''}`}
          options={TRAINING_LEVELS.map((option) => ({ value: option.id, label: option.label }))}
          value={level}
          onChange={setLevel}
        />
      </StepCard>

      <StepCard step={2} title="The plan">
        <FieldRow>
          <Field keyboardType="decimal-pad" label="Now (kg)" value={startWeight} onChangeText={setStartWeight} />
          <Field keyboardType="decimal-pad" label="Goal (kg)" value={targetWeight} onChangeText={setTargetWeight} />
        </FieldRow>
        <Field label="Maintenance (kcal)" value={maintenance} onChangeText={setMaintenance} keyboardType="number-pad" />
        <Stepper
          label={`Rate a week, of ${maxRate}% max`}
          value={effectiveRate}
          display={`${effectiveRate.toFixed(2)}%`}
          onChange={setRate}
          min={0.1}
          max={maxRate}
          step={0.05}
        />
        <TextButton label="Find your maintenance" onPress={() => openSitePath('/tdee-calculator', 'TDEE and macros')} />
      </StepCard>

      {blocked ? (
        <Notice>
          {`${UNDER_18_NOTICE}\n\nSet a goal at or above your current weight to plan a lean gain, or use the training tools to get stronger.`}
        </Notice>
      ) : null}
      {!blocked && !result ? <Prompt>Enter a goal at least half a kilo away, and maintenance calories.</Prompt> : null}

      {result ? (
        <>
          <StatGrid>
            <BigStat
              label={result.reachedTarget ? 'Time to goal' : 'Projected for'}
              value={result.reachedTarget ? String(result.totalWeeks) : '104+'}
              unit={result.totalWeeks === 1 ? 'week' : 'weeks'}
              detail={result.reachedTarget ? `About ${months} month${months === 1 ? '' : 's'}` : 'Short of the goal at two years'}
              emphasis
            />
            <BigStat
              label={result.direction === 'lose' ? 'Fat lost' : 'Fat gained'}
              value={Math.abs(result.fatChangeKg).toFixed(1)}
              unit="kg"
            />
            <BigStat
              label={result.direction === 'lose' ? 'Lean mass lost' : 'Muscle gained'}
              value={Math.abs(result.leanChangeKg).toFixed(1)}
              unit="kg"
            />
          </StatGrid>
          {result.rateCapped ? (
            <Notice>
              {`Rate reduced to ${result.ratePct}% of bodyweight a week. Faster only changes the mix: more muscle lost on a cut, more fat gained on a bulk.`}
            </Notice>
          ) : null}
          {!result.reachedTarget ? (
            <Notice>
              {`This plan does not reach ${targetWeight} kg inside two years: the safe calorie minimum slows it long before then. Pick a nearer target, or talk to a GP or a registered dietitian.`}
            </Notice>
          ) : null}
          {result.flooredAnyWeek ? (
            <Notice>
              At least one week hit a safe calorie minimum, so this shows the slower progress that floor produces. If the
              goal needs a deficit this deep, talk to a GP or a registered dietitian.
            </Notice>
          ) : null}
          <Card>
            <WeightCurve weeks={result.weeks} />
            <MathNote>
              Calories fall as maintenance falls with you. The fat and lean split assumes enough protein and continued
              lifting.
            </MathNote>
          </Card>
          <Table
            title="Week by week"
            columns={['Week', 'Weight', 'Calories', 'Fat', 'Lean']}
            rows={summary.map((week) => [
              String(week.week),
              `${week.weightKg} kg`,
              String(week.calories),
              `${week.fatChangeKg > 0 ? '+' : ''}${week.fatChangeKg} kg`,
              `${week.leanChangeKg > 0 ? '+' : ''}${week.leanChangeKg} kg`,
            ])}
          />
        </>
      ) : null}

      <RelatedTools
        tools={[
          { to: '/tdee-calculator', title: 'TDEE and macros', body: 'Your maintenance number and protein target.' },
          { to: '/body-fat-calculator', title: 'Body fat and FFMI', body: 'Check a cut is the right call first.' },
          { to: '/one-rep-max', title: 'One-rep max', body: 'Strength holding means lean mass is too.' },
        ]}
      />
      <FoodSupport />
    </Screen>
  );
}

const styles = StyleSheet.create({
  curve: { gap: Spacing.two },
  curveHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.two },
  strong: { fontSize: 15, fontWeight: '700' },
  small: { fontSize: 12, flexShrink: 1, textAlign: 'center' },
  columns: { height: 120, flexDirection: 'row', alignItems: 'flex-end', gap: 1 },
  column: { flex: 1, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
});
