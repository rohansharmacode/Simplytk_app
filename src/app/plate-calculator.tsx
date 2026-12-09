import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Choice, Notice, Prompt, RelatedTools, StepCard, Table } from '@/components/tool-kit';
import { Card, Kicker, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  BAR_OPTIONS,
  DEFAULT_PLATES,
  loadBarbell,
  warmupSets,
  type LoadResult,
  type PlatePair,
} from '@/lib/fitness/plates';
import { parseNumber, type WeightUnit } from '@/lib/fitness/units';
import { hideSplash } from '@/lib/splash';

const UNITS = [
  { value: 'kg', label: 'Kilograms' },
  { value: 'lb', label: 'Pounds' },
] as const;

function perSideText(load: LoadResult) {
  return load.perSide.map((p) => `${p.count} x ${p.weight}`).join(' + ');
}

/**
 * One side of the bar drawn to scale: the sleeve, then each plate as a block whose height
 * follows its weight, heaviest nearest the collar, the way it is loaded in a gym.
 */
function BarDiagram({ load, unit }: { load: LoadResult; unit: WeightUnit }) {
  const palette = usePalette();
  const plates = load.perSide.flatMap((plate) =>
    Array.from({ length: plate.count }, (_, i) => ({ weight: plate.weight, key: `${plate.weight}-${i}` })),
  );
  const heaviest = plates.reduce((max, plate) => Math.max(max, plate.weight), 0);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        plates.length === 0 ? 'Just the bar' : `Per side: ${plates.map((plate) => `${plate.weight} ${unit}`).join(', ')}`
      }
      style={styles.diagram}>
      <View style={[styles.collar, { backgroundColor: palette.faint }]} />
      {plates.map((plate) => (
        <View
          key={plate.key}
          style={[
            styles.plate,
            { height: `${Math.max(34, Math.sqrt(plate.weight / heaviest) * 100)}%`, backgroundColor: palette.tint },
          ]}>
          <Text style={[styles.plateText, { color: palette.onTint }]} numberOfLines={1} adjustsFontSizeToFit>
            {plate.weight}
          </Text>
        </View>
      ))}
      <View style={[styles.sleeve, { backgroundColor: palette.faint }]} />
    </View>
  );
}

/** simplytk.com/plate-calculator: what goes on each side, from the plates your gym has. */
export default function PlateCalculatorScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [target, setTarget] = useState('100');
  const [barWeight, setBarWeight] = useState(20);
  const [inventory, setInventory] = useState<PlatePair[]>(DEFAULT_PLATES.kg);

  const switchUnit = (next: WeightUnit) => {
    setUnit(next);
    setInventory(DEFAULT_PLATES[next]);
    setBarWeight(BAR_OPTIONS[next][0].weight);
    setTarget(next === 'kg' ? '100' : '225');
  };

  const targetValue = parseNumber(target);
  const load = useMemo(
    () => (targetValue === null ? null : loadBarbell(targetValue, barWeight, inventory)),
    [targetValue, barWeight, inventory],
  );
  const ramp = useMemo(
    () => (targetValue === null ? [] : warmupSets(targetValue, barWeight, inventory, unit)),
    [targetValue, barWeight, inventory, unit],
  );
  const setPairs = (weight: number, pairs: number) =>
    setInventory((current) => current.map((plate) => (plate.weight === weight ? { ...plate, pairs } : plate)));
  const bar = BAR_OPTIONS[unit].find((option) => option.weight === barWeight);

  return (
    <Screen>
      <Title eyebrow="Health & Fitness" title="Plate calculator" subtitle="What goes on each side, using only the plates your gym has." />

      <StepCard step={1} title="The lift">
        <Choice label="Unit" options={UNITS} value={unit} onChange={switchUnit} />
        <Choice
          label={`Bar: ${bar?.label ?? ''}`}
          options={BAR_OPTIONS[unit].map((option) => ({ value: option.weight, label: `${option.weight} ${unit}` }))}
          value={barWeight}
          onChange={setBarWeight}
        />
        <Field keyboardType="decimal-pad" label={`Target (${unit})`} value={target} onChangeText={setTarget} />
      </StepCard>

      {load ? (
        <Card>
          <Kicker>On the bar</Kicker>
          <View style={styles.totalRow}>
            <Text style={[styles.total, Tabular, { color: palette.text }]}>
              {load.total}
              <Text style={[styles.unit, { color: palette.textSecondary }]}>{` ${unit}`}</Text>
            </Text>
            <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
              {`${load.plateCount} plate${load.plateCount === 1 ? '' : 's'}`}
            </Text>
          </View>
          <BarDiagram load={load} unit={unit} />
          {load.perSide.length > 0 ? (
            <Text style={[styles.body, Tabular, { color: palette.text }]}>{`Each side: ${perSideText(load)}`}</Text>
          ) : null}
          {!load.exact ? (
            <Notice title={`${target} ${unit} cannot be made with these plates.`}>
              {`The closest is ${load.total} ${unit}, which is ${Math.abs(load.gap)} ${unit} ${load.gap > 0 ? 'heavier' : 'lighter'}.`}
            </Notice>
          ) : null}
        </Card>
      ) : null}
      {targetValue !== null && !load ? <Prompt>That is lighter than the bar on its own.</Prompt> : null}

      <StepCard
        step={2}
        title="Pairs your gym has"
        action={{ label: 'Full set', onPress: () => setInventory(DEFAULT_PLATES[unit]) }}>
        <View style={styles.inventory}>
          {inventory.map((plate) => (
            <View key={plate.weight} style={styles.inventoryField}>
              <Field
                label={`${plate.weight} ${unit}`}
                value={String(plate.pairs)}
                keyboardType="number-pad"
                onChangeText={(text) => setPairs(plate.weight, Math.max(0, Math.min(20, Number(text) || 0)))}
              />
            </View>
          ))}
        </View>
      </StepCard>

      {ramp.length > 0 ? (
        <Table
          title={`Warming up to ${load?.total ?? target} ${unit}`}
          columns={['Set', 'Weight', 'Reps', 'Per side']}
          rows={ramp.map((set, index) => [
            String(index + 1),
            `${set.load?.total ?? ''} ${unit}${set.isBar ? ' (bar)' : ''}`,
            String(set.reps),
            set.load && set.load.perSide.length > 0 ? perSideText(set.load) : 'nothing',
          ])}
        />
      ) : null}

      <RelatedTools
        tools={[
          { to: '/one-rep-max', title: 'One-rep max', body: 'Work out the working weight first.' },
          { to: '/tdee-calculator', title: 'TDEE and macros', body: 'Calories and macros for your training.' },
          { to: '/health-fitness', title: 'All the fitness tools', body: 'Everything else in Health & Fitness.' },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  totalRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  total: { fontSize: 44, lineHeight: 50, fontWeight: '700', letterSpacing: -1.2 },
  unit: { fontSize: 17, fontWeight: '500', letterSpacing: 0 },
  small: { fontSize: 13 },
  body: { fontSize: 15, lineHeight: 21 },
  diagram: { height: 96, flexDirection: 'row', alignItems: 'center', gap: 3 },
  collar: { width: 10, height: 40, borderRadius: 3 },
  sleeve: { flex: 1, height: 14, borderRadius: 3, minWidth: 20 },
  plate: { width: 26, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  plateText: { fontSize: 10, fontWeight: '700' },
  inventory: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  inventoryField: { width: '30%', minWidth: 90, flexGrow: 1 },
});
