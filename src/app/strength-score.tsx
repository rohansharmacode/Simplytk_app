import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import {
  BarRow,
  BigStat,
  Choice,
  FieldRow,
  MathNote,
  Notice,
  Prompt,
  RelatedTools,
  StatGrid,
  StepCard,
  Table,
  TextButton,
} from '@/components/tool-kit';
import { Card, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { BiologicalSex } from '@/lib/fitness/safeguarding';
import {
  calculateScores,
  compareLifters,
  MAX_BODYWEIGHT,
  SCORE_SYSTEMS,
  scoreCurve,
  totalForScore,
  type Equipment,
  type Lifter,
  type ScoreSystem,
} from '@/lib/fitness/strength-score';
import { parseNumber } from '@/lib/fitness/units';
import { hideSplash } from '@/lib/splash';

const SEXES = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const;

const EQUIPMENT = [
  { value: 'classic', label: 'Classic (raw, belt allowed)' },
  { value: 'equipped', label: 'Equipped (suits)' },
] as const;

const SYSTEM_LABELS: Record<ScoreSystem, string> = { dots: 'DOTS', ipfGl: 'IPF GL', wilks: 'Wilks' };

/** A rival's row while it is being typed: numbers stay text until they parse. */
type RivalDraft = { name: string; total: string; bodyweightKg: string; sex: BiologicalSex };

function toLifter(draft: RivalDraft): Lifter {
  return { name: draft.name, total: Number(draft.total) || 0, bodyweightKg: Number(draft.bodyweightKg) || 0, sex: draft.sex };
}

/** simplytk.com/strength-score: DOTS, IPF GL and Wilks from one total, and lifters ranked across bodyweights. */
export default function StrengthScoreScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [sex, setSex] = useState<BiologicalSex>('male');
  const [equipment, setEquipment] = useState<Equipment>('classic');
  const [bodyweight, setBodyweight] = useState('83');
  const [squat, setSquat] = useState('180');
  const [bench, setBench] = useState('120');
  const [deadlift, setDeadlift] = useState('220');
  const [system, setSystem] = useState<ScoreSystem>('dots');
  const [targetScore, setTargetScore] = useState('400');
  const [rivals, setRivals] = useState<RivalDraft[]>([
    { name: 'Training partner', total: '520', bodyweightKg: '95', sex: 'male' },
  ]);

  const bodyweightKg = parseNumber(bodyweight);
  const total = useMemo(() => {
    const squatKg = parseNumber(squat);
    const benchKg = parseNumber(bench);
    const deadliftKg = parseNumber(deadlift);
    if (squatKg === null || benchKg === null || deadliftKg === null) return null;
    return squatKg + benchKg + deadliftKg;
  }, [squat, bench, deadlift]);

  const scores = useMemo(
    () => (total === null || bodyweightKg === null ? null : calculateScores({ total, bodyweightKg, sex, equipment })),
    [total, bodyweightKg, sex, equipment],
  );
  const comparison = useMemo(() => {
    if (total === null || bodyweightKg === null) return [];
    const you: Lifter = { name: 'You', total, bodyweightKg, sex };
    return compareLifters([you, ...rivals.map(toLifter)], system, equipment);
  }, [total, bodyweightKg, sex, rivals, system, equipment]);
  const needed = useMemo(() => {
    const target = parseNumber(targetScore);
    if (target === null || bodyweightKg === null) return null;
    return totalForScore(target, bodyweightKg, sex, equipment, system);
  }, [targetScore, bodyweightKg, sex, equipment, system]);
  const curve = useMemo(() => (total === null ? [] : scoreCurve(total, sex, equipment, system, 15)), [total, sex, equipment, system]);
  const curveMax = curve.reduce((max, point) => Math.max(max, point.score), 0);
  const updateRival = (index: number, patch: Partial<RivalDraft>) =>
    setRivals((current) => current.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  const entry = SCORE_SYSTEMS.find((option) => option.id === system)!;

  return (
    <Screen>
      <Title eyebrow="Health & Fitness" title="Strength score" subtitle="One total in, DOTS, IPF GL and Wilks out, and lifters ranked across bodyweights." />

      <StepCard step={1} title="Your lifts">
        <Choice label="Sex" options={SEXES} value={sex} onChange={setSex} />
        <Field keyboardType="decimal-pad" label="Bodyweight (kg)" value={bodyweight} onChangeText={setBodyweight} />
        <Choice label="Equipment" options={EQUIPMENT} value={equipment} onChange={setEquipment} />
        <FieldRow>
          <Field keyboardType="decimal-pad" label="Squat" value={squat} onChangeText={setSquat} />
          <Field keyboardType="decimal-pad" label="Bench" value={bench} onChangeText={setBench} />
        </FieldRow>
        <Field keyboardType="decimal-pad" label="Deadlift" value={deadlift} onChangeText={setDeadlift} />
        {total !== null ? (
          <Text style={[styles.body, Tabular, { color: palette.textSecondary }]}>
            Total <Text style={[styles.strong, { color: palette.text }]}>{`${total} kg`}</Text>
          </Text>
        ) : null}
      </StepCard>

      {!scores ? <Prompt>Fill in a bodyweight and all three lifts, in kilograms.</Prompt> : null}

      {scores ? (
        <>
          <StatGrid>
            <BigStat label="DOTS" value={scores.dots.toFixed(2)} detail="Most non-IPF federations" emphasis />
            <BigStat label="IPF GL" value={scores.ipfGl.toFixed(2)} detail="The IPF, since 2020" />
            <BigStat label="Wilks" value={scores.wilks.toFixed(2)} detail="Legacy, 1994" />
          </StatGrid>
          {scores.bodyweightClamped ? (
            <Notice>
              {`Your bodyweight is outside the range these formulas were fitted on, so the score is reported at the edge of the curve (${scores.bodyweightUsed} kg). Past about ${MAX_BODYWEIGHT[sex]} kg the curves start rewarding extra bodyweight.`}
            </Notice>
          ) : null}
          <MathNote>
            On DOTS and Wilks about 400 marks a strong competitive lifter; on IPF GL 100 is around world-record standard.
            All three compare you with meet lifters.
          </MathNote>

          <Segmented options={SCORE_SYSTEMS.map((option) => [option.id, option.name] as const)} value={system} onChange={setSystem} />
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            <Text style={[styles.strong, { color: palette.text }]}>{entry.name}</Text>
            {`, since ${entry.since}. ${entry.used}.`}
          </Text>

          <Card>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              Who lifted better
            </Text>
            {rivals.map((rival, index) => (
              <View key={index} style={[styles.rival, { borderTopColor: palette.hair }]}>
                <Field label="Name" value={rival.name} onChangeText={(name) => updateRival(index, { name })} keyboardType="default" autoCapitalize="sentences" />
                <FieldRow>
                  <Field keyboardType="decimal-pad" label="Total (kg)" value={rival.total} onChangeText={(text) => updateRival(index, { total: text })} />
                  <Field
                    keyboardType="decimal-pad"
                    label="Bodyweight (kg)"
                    value={rival.bodyweightKg}
                    onChangeText={(text) => updateRival(index, { bodyweightKg: text })}
                  />
                </FieldRow>
                <Choice label="Sex" options={SEXES} value={rival.sex} onChange={(value) => updateRival(index, { sex: value })} />
                <TextButton
                  label="Remove"
                  tone="danger"
                  accessibilityLabel={`Remove ${rival.name || 'this lifter'}`}
                  onPress={() => setRivals((current) => current.filter((_, i) => i !== index))}
                />
              </View>
            ))}
            <TextButton
              label="+ Add a lifter"
              accessibilityLabel="Add a lifter"
              onPress={() => setRivals((current) => [...current, { name: 'Another lifter', total: '400', bodyweightKg: '75', sex: 'male' }])}
            />
          </Card>
          {comparison.length > 0 ? (
            <Table
              columns={['#', 'Lifter', 'Total', 'Bw', SYSTEM_LABELS[system], 'Behind']}
              rows={comparison.map((row) => [
                String(row.rank),
                row.lifter.name || 'Unnamed',
                String(row.lifter.total),
                String(row.lifter.bodyweightKg),
                row.score.toFixed(2),
                row.behindPct === 0 ? 'leader' : `${row.behindPct}%`,
              ])}
              highlight={comparison.findIndex((row) => row.lifter.name === 'You')}
            />
          ) : null}

          <StepCard step={2} title="Total for a target score">
            <Field keyboardType="decimal-pad" label={`Target ${SYSTEM_LABELS[system]} score`} value={targetScore} onChangeText={setTargetScore} />
            {needed !== null ? (
              <BigStat
                label={`Total at ${bodyweightKg} kg`}
                value={String(needed)}
                unit="kg"
                detail={
                  total !== null
                    ? needed > total
                      ? `${(needed - total).toFixed(1)} kg more than now`
                      : 'You are already past it'
                    : undefined
                }
                emphasis
              />
            ) : null}
          </StepCard>

          {curve.length > 0 ? (
            <Card>
              <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
                {`Your ${total} kg at other bodyweights`}
              </Text>
              {curve.map((point) => (
                <BarRow
                  key={point.bodyweightKg}
                  label={`${point.bodyweightKg} kg`}
                  value={point.score.toFixed(1)}
                  share={curveMax > 0 ? point.score / curveMax : 0}
                  strong
                />
              ))}
            </Card>
          ) : null}
        </>
      ) : null}

      <RelatedTools
        tools={[
          { to: '/one-rep-max', title: 'One-rep max', body: 'Estimate each lift from a working set.' },
          { to: '/plate-calculator', title: 'Plate calculator', body: 'What goes on the bar for a given weight.' },
          { to: '/tdee-calculator', title: 'TDEE and macros', body: 'Plan the bodyweight half of the score.' },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 21 },
  strong: { fontWeight: '700' },
  heading: { fontSize: 17, fontWeight: '600' },
  rival: { gap: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.three },
});
