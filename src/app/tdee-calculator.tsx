import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import {
  BigStat,
  Choice,
  FieldRow,
  FoodSupport,
  Legend,
  MathNote,
  Notice,
  Prompt,
  RelatedTools,
  SplitBar,
  StatGrid,
  StepCard,
  TextButton,
} from '@/components/tool-kit';
import { Card, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  calculateGoals,
  calculateMacros,
  calculateTdee,
  calorieAdjustment,
  STEP_BANDS,
  TRAINING_TYPES,
  type Goal,
  type StepBandId,
  type TrainingSession,
  type TrainingTypeId,
} from '@/lib/fitness/energy';
import { ageGate, MAX_DEFICIT_KCAL, UNDER_18_NOTICE, type BiologicalSex } from '@/lib/fitness/safeguarding';
import { KCAL_PER_KG, parseNumber } from '@/lib/fitness/units';
import { hideSplash } from '@/lib/splash';

const SEXES = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const;

const DEFAULT_SESSIONS: TrainingSession[] = [{ type: 'lifting', perWeek: 4, minutes: 60 }];

/** simplytk.com/tdee-calculator: maintenance calories and macros from your real week. */
export default function TdeeScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [sex, setSex] = useState<BiologicalSex>('male');
  const [age, setAge] = useState('20');
  const [heightCm, setHeightCm] = useState('180');
  const [weightKg, setWeightKg] = useState('75');
  const [bodyFat, setBodyFat] = useState('');
  const [stepBand, setStepBand] = useState<StepBandId>('low');
  const [sessions, setSessions] = useState<TrainingSession[]>(DEFAULT_SESSIONS);
  const [goal, setGoal] = useState<Goal>('maintain');
  const [observed, setObserved] = useState('');

  const parsed = useMemo(() => {
    const ageValue = parseNumber(age);
    const height = parseNumber(heightCm);
    const weight = parseNumber(weightKg);
    const fat = parseNumber(bodyFat);
    const valid =
      ageValue !== null &&
      height !== null &&
      weight !== null &&
      ageGate(ageValue) !== 'out-of-range' &&
      height > 100 &&
      height < 250 &&
      weight > 25 &&
      weight < 300;
    return { ageValue, height, weight, fat, valid };
  }, [age, heightCm, weightKg, bodyFat]);

  const result = useMemo(() => {
    if (!parsed.valid || parsed.ageValue === null || parsed.height === null || parsed.weight === null) return null;
    const tdee = calculateTdee({
      sex,
      age: parsed.ageValue,
      heightCm: parsed.height,
      weightKg: parsed.weight,
      bodyFatPct: parsed.fat,
      activity: { stepBand, sessions },
    });
    const goals = calculateGoals({ maintenance: tdee.maintenance, weightKg: parsed.weight, age: parsed.ageValue, sex });
    return { tdee, goals };
  }, [parsed, sex, stepBand, sessions]);

  const selectedGoal = result?.goals.find((g) => g.goal === goal) ?? null;
  const macros = useMemo(() => {
    if (!selectedGoal || selectedGoal.blockedReason || parsed.weight === null) return null;
    return calculateMacros({ calories: selectedGoal.calories, weightKg: parsed.weight, goal: selectedGoal.goal, bodyFatPct: parsed.fat });
  }, [selectedGoal, parsed.weight, parsed.fat]);

  const correction = useMemo(() => {
    const observedValue = parseNumber(observed);
    if (observedValue === null || !selectedGoal || selectedGoal.blockedReason) return null;
    const adjustment = calorieAdjustment({ observedKgPerWeek: observedValue, targetKgPerWeek: selectedGoal.weeklyChangeKg });
    // What the scale implies maintenance really is: the calories eaten, less the daily
    // surplus or deficit that produced the observed change.
    const trueMaintenance = Math.round(selectedGoal.calories - (observedValue * KCAL_PER_KG) / 7);
    return { adjustment, trueMaintenance };
  }, [observed, selectedGoal]);

  const isUnder18 = parsed.ageValue !== null && ageGate(parsed.ageValue) === 'under-18';
  const updateSession = (index: number, patch: Partial<TrainingSession>) =>
    setSessions((current) => current.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  return (
    <Screen>
      <Title eyebrow="Health & Fitness" title="TDEE and macros" subtitle="Maintenance calories and macros from your real week." />

      <StepCard step={1} title="You">
        <Choice label="Sex" options={SEXES} value={sex} onChange={setSex} />
        <FieldRow>
          <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" />
          <Field keyboardType="decimal-pad" label="Weight (kg)" value={weightKg} onChangeText={setWeightKg} />
        </FieldRow>
        <FieldRow>
          <Field label="Height (cm)" value={heightCm} onChangeText={setHeightCm} keyboardType="number-pad" />
          <Field keyboardType="decimal-pad" label="Body fat % (optional)" value={bodyFat} onChangeText={setBodyFat} placeholder="Measured only" />
        </FieldRow>
      </StepCard>

      <StepCard step={2} title="Your week">
        <Choice
          label="Daily steps, outside training"
          options={STEP_BANDS.map((band) => ({ value: band.id, label: band.label }))}
          value={stepBand}
          onChange={setStepBand}
        />
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {STEP_BANDS.find((band) => band.id === stepBand)?.detail}
        </Text>
        <Text style={[styles.label, { color: palette.text }]}>Training</Text>
        {sessions.map((session, index) => (
          <View key={index} style={[styles.session, { borderColor: palette.hair }]}>
            <Choice
              label={`Training ${index + 1}: ${TRAINING_TYPES.find((type) => type.id === session.type)?.detail ?? ''}`}
              options={TRAINING_TYPES.map((type) => ({ value: type.id, label: type.label }))}
              value={session.type}
              onChange={(value: TrainingTypeId) => updateSession(index, { type: value })}
            />
            <FieldRow>
              <Field
                label="Per week"
                value={String(session.perWeek)}
                onChangeText={(text) => updateSession(index, { perWeek: Number(text) || 0 })}
                keyboardType="number-pad"
              />
              <Field
                label="Minutes"
                value={String(session.minutes)}
                onChangeText={(text) => updateSession(index, { minutes: Number(text) || 0 })}
                keyboardType="number-pad"
              />
            </FieldRow>
            {sessions.length > 1 ? (
              <TextButton
                label="Remove"
                tone="danger"
                accessibilityLabel="Remove this training type"
                onPress={() => setSessions((current) => current.filter((_, i) => i !== index))}
              />
            ) : null}
          </View>
        ))}
        <TextButton
          label="+ Add training"
          accessibilityLabel="Add training"
          onPress={() => setSessions((current) => [...current, { type: 'cardio-moderate', perWeek: 2, minutes: 30 }])}
        />
      </StepCard>

      {!result ? <Prompt>Enter your age (13 or over), height and weight.</Prompt> : null}

      {result ? (
        <>
          <StatGrid>
            <BigStat
              label="Maintenance"
              value={String(result.tdee.maintenance)}
              unit="kcal"
              detail={`${result.tdee.range.low} to ${result.tdee.range.high}`}
              emphasis
            />
            <BigStat label="Resting" value={String(result.tdee.bmr)} unit="kcal" />
            <BigStat label="Multiplier" value={result.tdee.effectiveMultiplier.toFixed(2)} unit="x" />
          </StatGrid>
          <Card>
            <SplitBar
              parts={[
                { label: 'Daily living', value: result.tdee.baselineKcal, color: palette.faint },
                { label: 'Training', value: result.tdee.trainingKcal, color: palette.tint },
              ]}
            />
            <Legend
              items={[
                { label: 'Daily living', value: String(result.tdee.baselineKcal), color: palette.faint },
                { label: 'Training', value: String(result.tdee.trainingKcal), color: palette.tint },
              ]}
            />
            <MathNote>{result.tdee.equationReason}</MathNote>
          </Card>

          {isUnder18 ? <Notice>{UNDER_18_NOTICE}</Notice> : null}

          <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
            Pick a goal
          </Text>
          <View style={styles.goals}>
            {result.goals.map((target) => {
              const blocked = Boolean(target.blockedReason);
              const active = goal === target.goal && !blocked;
              return (
                <Pressable
                  key={target.goal}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: blocked }}
                  accessibilityLabel={
                    blocked
                      ? `${target.label}: ${target.blockedReason}`
                      : `${target.label}: ${target.calories} kcal`
                  }
                  disabled={blocked}
                  onPress={() => setGoal(target.goal)}
                  style={({ pressed }) => [
                    styles.goal,
                    { backgroundColor: active ? palette.tintSoft : palette.surface, borderColor: active ? palette.tint : palette.hair },
                    blocked && { opacity: 0.6 },
                    pressed && { transform: [{ scale: 0.97 }] },
                  ]}>
                  <Text style={[styles.goalLabel, { color: active ? palette.tint : palette.text }]}>{target.label}</Text>
                  {blocked ? (
                    <Text style={[styles.small, { color: palette.textSecondary }]}>{target.blockedReason}</Text>
                  ) : (
                    <>
                      <Text style={[styles.goalValue, Tabular, { color: palette.text }]}>
                        {target.calories}
                        <Text style={[styles.small, { color: palette.textSecondary }]}> kcal</Text>
                      </Text>
                      <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
                        {target.weeklyChangeKg === 0
                          ? 'Holds steady'
                          : `${target.weeklyChangeKg > 0 ? '+' : ''}${target.weeklyChangeKg} kg a week`}
                      </Text>
                      {target.floored ? (
                        <Text style={[styles.small, { color: palette.warning }]}>Raised to a safe minimum</Text>
                      ) : null}
                    </>
                  )}
                </Pressable>
              );
            })}
          </View>

          {selectedGoal?.floored ? (
            <Notice>
              {`This target was raised to a safe minimum: eating below it costs muscle, sleep and concentration without lasting fat loss. The deficit is held inside the NHS guidance of no more than ${MAX_DEFICIT_KCAL} kcal a day below maintenance.`}
            </Notice>
          ) : null}

          {macros && selectedGoal ? (
            <Card>
              <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
                {`Macros at ${selectedGoal.calories} kcal`}
              </Text>
              <SplitBar
                parts={[
                  { label: 'Protein', value: macros.proteinG * 4, color: palette.tint },
                  { label: 'Fat', value: macros.fatG * 9, color: palette.warning },
                  { label: 'Carbs', value: macros.carbG * 4, color: palette.success },
                ]}
              />
              <Legend
                items={[
                  { label: 'Protein', value: `${macros.proteinG} g`, color: palette.tint },
                  { label: 'Fat', value: `${macros.fatG} g`, color: palette.warning },
                  { label: 'Carbs', value: `${macros.carbG} g`, color: palette.success },
                ]}
              />
              <MathNote>
                {`Protein at ${macros.proteinPerKg} g per kg of ${macros.proteinBasis}, inside the ISSN's 1.4 to 2.0 g/kg for people who train.`}
              </MathNote>
            </Card>
          ) : null}

          {selectedGoal && !selectedGoal.blockedReason ? (
            <StepCard step={3} title="Check it against the scale">
              <Field
                label="Average change per week (kg)"
                value={observed}
                onChangeText={setObserved}
                placeholder="After 2 to 3 weeks, e.g. -0.2"
                keyboardType="numbers-and-punctuation"
              />
              {correction ? (
                <>
                  <BigStat label="Real maintenance" value={String(correction.trueMaintenance)} unit="kcal" />
                  <Text style={[styles.body, { color: palette.text }]}>
                    {Math.abs(correction.adjustment) < 50
                      ? 'On plan. Leave the calories where they are.'
                      : `${correction.adjustment > 0 ? 'Add' : 'Remove'} about ${Math.abs(correction.adjustment)} kcal a day, then give it another fortnight.`}
                  </Text>
                </>
              ) : null}
            </StepCard>
          ) : null}
        </>
      ) : null}

      <RelatedTools
        tools={[
          { to: '/body-fat-calculator', title: 'Body fat and FFMI', body: 'Add body fat for the more accurate equation.' },
          { to: '/cut-or-bulk', title: 'Cut or bulk timeline', body: 'Turn the target into a weekly plan.' },
          { to: '/one-rep-max', title: 'One-rep max', body: 'Work out what to put on the bar.' },
        ]}
      />
      <FoodSupport />
    </Screen>
  );
}

const styles = StyleSheet.create({
  small: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 15, lineHeight: 21 },
  label: { fontSize: 14, fontWeight: '600' },
  heading: { fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  session: { gap: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.three },
  goals: { gap: Spacing.three },
  goal: { borderRadius: Radius.card, borderWidth: 1, padding: Spacing.four, gap: 4, minHeight: 44 },
  goalLabel: { fontSize: 15, fontWeight: '600' },
  goalValue: { fontSize: 26, fontWeight: '700', letterSpacing: -0.6 },
});
