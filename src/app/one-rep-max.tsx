import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';

import { Field } from '@/components/field';
import {
  BigStat,
  Choice,
  Facts,
  FieldRow,
  MathNote,
  Notice,
  RelatedTools,
  StepCard,
  Table,
} from '@/components/tool-kit';
import { Card, Screen, Segmented, Title } from '@/components/ui';
import {
  estimateFromRpe,
  estimateOneRepMax,
  loadingTable,
  MAX_REPS,
  repMaxTable,
  RPE_VALUES,
} from '@/lib/fitness/one-rep-max';
import { parseNumber, type WeightUnit } from '@/lib/fitness/units';
import { hideSplash } from '@/lib/splash';

const UNITS = [
  { value: 'kg', label: 'Kilograms' },
  { value: 'lb', label: 'Pounds' },
] as const;

const RPE_OPTIONS = RPE_VALUES.map((value) => ({ value: String(value), label: `RPE ${value}` }));

function rpeMeaning(value: number) {
  return value === 10 ? 'nothing left' : `${10 - value} rep${10 - value === 1 ? '' : 's'} in reserve`;
}

/** simplytk.com/one-rep-max: a max from one set, by reps alone or by reps and RPE. */
export default function OneRepMaxScreen() {
  useFocusEffect(hideSplash);
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [weight, setWeight] = useState('100');
  const [reps, setReps] = useState('5');
  const [rpe, setRpe] = useState('8');
  const [tab, setTab] = useState<'rpe' | 'reps'>('rpe');

  const weightValue = parseNumber(weight);
  const repsValue = parseNumber(reps);
  const repResult = useMemo(
    () => (weightValue === null || repsValue === null ? null : estimateOneRepMax(weightValue, repsValue)),
    [weightValue, repsValue],
  );
  const rpeResult = useMemo(
    () => (weightValue === null || repsValue === null ? null : estimateFromRpe(weightValue, repsValue, Number(rpe))),
    [weightValue, repsValue, rpe],
  );
  const increment = unit === 'kg' ? 2.5 : 5;
  const tooManyReps = repsValue !== null && repsValue > MAX_REPS;
  const base = rpeResult?.estimate ?? repResult?.estimate ?? 0;
  const showResults = !tooManyReps && (repResult || rpeResult);

  return (
    <Screen>
      <Title eyebrow="Health & Fitness" title="One rep max" subtitle="Your max from one set, by reps alone or by reps and RPE." />

      <StepCard step={1} title="Your set">
        <Choice label="Unit" options={UNITS} value={unit} onChange={setUnit} />
        <FieldRow>
          <Field keyboardType="decimal-pad" label={`Weight (${unit})`} value={weight} onChangeText={setWeight} />
          <Field label="Reps" value={reps} onChangeText={setReps} keyboardType="number-pad" />
        </FieldRow>
        <Choice label={`Effort (RPE ${rpe}, ${rpeMeaning(Number(rpe))})`} options={RPE_OPTIONS} value={rpe} onChange={setRpe} />
      </StepCard>

      {tooManyReps ? (
        <Notice title={`This stops at ${MAX_REPS} reps on purpose.`}>
          Past ten, endurance decides the reps and every formula drifts high. Do a heavy set of five instead.
        </Notice>
      ) : null}

      {showResults ? (
        <>
          <Segmented
            options={[
              ['rpe', 'From RPE (better)'],
              ['reps', 'From reps alone'],
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === 'rpe' ? (
            rpeResult ? (
              <Card>
                <BigStat label="Estimated 1RM" value={rpeResult.estimate.toFixed(1)} unit={unit} emphasis />
                <Facts
                  rows={[
                    { label: 'That set was', value: `${rpeResult.percentage}% of your max` },
                    { label: 'In the tank', value: rpeResult.description },
                  ]}
                />
                <MathNote>
                  From the Reactive Training Systems RPE chart. It knows how close you were to failure, which reps alone
                  cannot.
                </MathNote>
              </Card>
            ) : (
              <Notice>That reps and RPE pair is off the chart. Try fewer reps or a higher RPE.</Notice>
            )
          ) : repResult ? (
            <>
              <Card>
                <BigStat label="Estimated 1RM" value={repResult.estimate.toFixed(1)} unit={unit} emphasis />
                <Facts
                  rows={[
                    ...(repResult.low === repResult.high
                      ? []
                      : [{ label: 'Likely range', value: `${repResult.low} to ${repResult.high} ${unit}` }]),
                    {
                      label: 'Confidence',
                      value: repResult.confidence.charAt(0).toUpperCase() + repResult.confidence.slice(1),
                    },
                    { label: 'Formulas disagree by', value: `${repResult.spreadPct}%` },
                  ]}
                />
                <MathNote>{repResult.confidenceNote}</MathNote>
              </Card>
              {repResult.formulas.length > 0 ? (
                <Table
                  title="What each formula says"
                  columns={['Formula', 'Estimate', 'Weighting']}
                  rows={repResult.formulas.map((formula) => [formula.name, `${formula.value} ${unit}`, `${formula.weight}x`])}
                />
              ) : null}
            </>
          ) : null}

          <Table
            title="Your rep maxes"
            columns={['Reps', '% of max', 'Weight']}
            rows={repMaxTable(base, increment).map((row) => [String(row.reps), `${row.percentage}%`, `${row.weight} ${unit}`])}
          />
          <Table
            title="What to programme from"
            columns={['Intensity', 'Used for', 'Weight']}
            rows={loadingTable(base, increment).map((row) => [`${row.percentage}%`, row.use, `${row.weight} ${unit}`])}
          />
          <MathNote>{`Rounded to the nearest ${increment} ${unit}.`}</MathNote>
        </>
      ) : null}

      <RelatedTools
        tools={[
          { to: '/plate-calculator', title: 'Plate calculator', body: 'What goes on each side of the bar.' },
          { to: '/strength-score', title: 'Strength score', body: 'DOTS, IPF GL and Wilks from your total.' },
          { to: '/tdee-calculator', title: 'TDEE and macros', body: 'Calories and macros for your training.' },
        ]}
      />
    </Screen>
  );
}
