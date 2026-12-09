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
  Prompt,
  RelatedTools,
  StatGrid,
  StepCard,
} from '@/components/tool-kit';
import { Card, Group, Kicker, Row, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { calculateFfmi, describeFfmi, METHOD_ACCURACY, navyBodyFat } from '@/lib/fitness/body-composition';
import type { BiologicalSex } from '@/lib/fitness/safeguarding';
import { parseNumber } from '@/lib/fitness/units';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

const SEXES = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const;

/** Where the scale is drawn, per sex: wide enough to hold every band. */
const FFMI_SCALE: Record<BiologicalSex, { min: number; max: number }> = {
  male: { min: 16, max: 27 },
  female: { min: 12, max: 20 },
};

/**
 * The FFMI bands as a strip with yours lit. The bands are read back from describeFfmi itself,
 * so the picture cannot drift from the wording.
 */
function FfmiScale({ value, sex }: { value: number; sex: BiologicalSex }) {
  const palette = usePalette();
  const { min, max } = FFMI_SCALE[sex];
  const bands: { label: string; from: number; to: number }[] = [];
  for (let x = min; x < max; x += 0.25) {
    const label = describeFfmi(x, sex).label;
    const last = bands[bands.length - 1];
    if (last && last.label === label) last.to = x + 0.25;
    else bands.push({ label, from: x, to: x + 0.25 });
  }
  const clamped = Math.min(max, Math.max(min, value));
  const position = ((clamped - min) / (max - min)) * 100;
  const current = describeFfmi(value, sex).label;
  return (
    <View accessible accessibilityLabel={`FFMI band: ${current}`} style={styles.scale}>
      <View style={styles.bands}>
        {bands.map((band) => (
          <View
            key={band.label}
            style={{
              flex: band.to - band.from,
              backgroundColor: band.label === current ? palette.tint : palette.raised,
            }}
          />
        ))}
      </View>
      <View style={[styles.marker, { left: `${position}%`, backgroundColor: palette.text }]} />
      <Text
        style={[
          styles.small,
          { color: palette.text, alignSelf: position < 25 ? 'flex-start' : position > 75 ? 'flex-end' : 'center' },
        ]}>
        {current}
      </Text>
    </View>
  );
}

/** simplytk.com/body-fat-calculator: the US Navy method and FFMI from a tape measure. */
export default function BodyFatScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [sex, setSex] = useState<BiologicalSex>('male');
  const [heightCm, setHeightCm] = useState('180');
  const [weightKg, setWeightKg] = useState('80');
  const [waistCm, setWaistCm] = useState('84');
  const [neckCm, setNeckCm] = useState('38');
  const [hipCm, setHipCm] = useState('95');

  const result = useMemo(() => {
    const height = parseNumber(heightCm);
    const weight = parseNumber(weightKg);
    const waist = parseNumber(waistCm);
    const neck = parseNumber(neckCm);
    const hip = parseNumber(hipCm);
    if (height === null || weight === null || waist === null || neck === null) return null;
    const bodyFat = navyBodyFat({ sex, heightCm: height, waistCm: waist, neckCm: neck, hipCm: hip ?? undefined });
    if (!bodyFat) return null;
    const ffmi = calculateFfmi({ weightKg: weight, heightCm: height, bodyFatPct: bodyFat.bodyFatPct });
    if (!ffmi) return null;
    return { bodyFat, ffmi, context: describeFfmi(ffmi.normalisedFfmi, sex) };
  }, [sex, heightCm, weightKg, waistCm, neckCm, hipCm]);

  return (
    <Screen>
      <Title eyebrow="Health & Fitness" title="Body fat and FFMI" subtitle="How much muscle you carry for your height, from a tape measure." />

      <StepCard step={1} title="You">
        <Choice label="Sex" options={SEXES} value={sex} onChange={setSex} />
        <FieldRow>
          <Field label="Height (cm)" value={heightCm} onChangeText={setHeightCm} keyboardType="number-pad" />
          <Field keyboardType="decimal-pad" label="Weight (kg)" value={weightKg} onChangeText={setWeightKg} />
        </FieldRow>
      </StepCard>

      <StepCard step={2} title="Tape measurements">
        <Field
          keyboardType="decimal-pad"
          label="Waist (cm)"
          value={waistCm}
          onChangeText={setWaistCm}
          hint={sex === 'male' ? 'At the navel, relaxed.' : 'At the narrowest point.'}
        />
        <Field keyboardType="decimal-pad" label="Neck (cm)" value={neckCm} onChangeText={setNeckCm} hint="Just below the larynx." />
        {sex === 'female' ? <Field keyboardType="decimal-pad" label="Hips (cm)" value={hipCm} onChangeText={setHipCm} hint="At the widest point." /> : null}
      </StepCard>

      {!result ? <Prompt>Check the waist is larger than the neck, all in centimetres.</Prompt> : null}

      {result ? (
        <>
          <Card>
            <Kicker>FFMI, normalised</Kicker>
            <Text style={[styles.hero, Tabular, { color: palette.text }]}>{result.ffmi.normalisedFfmi.toFixed(1)}</Text>
            <Text style={[styles.heading, { color: palette.tint }]}>{result.context.label}</Text>
            <FfmiScale value={result.ffmi.normalisedFfmi} sex={sex} />
            <Text style={[styles.body, { color: palette.textSecondary }]}>{result.context.detail}</Text>
          </Card>
          <StatGrid>
            <BigStat
              label="Body fat"
              value={`${result.bodyFat.bodyFatPct}%`}
              detail={`${result.bodyFat.low}% to ${result.bodyFat.high}%`}
            />
            <BigStat label="Lean mass" value={result.ffmi.leanMassKg.toFixed(1)} unit="kg" />
            <BigStat label="Raw FFMI" value={String(result.ffmi.ffmi)} detail={`Likely ${result.ffmi.low} to ${result.ffmi.high}`} />
          </StatGrid>
          <MathNote>
            Normalised to a 1.8 m frame so heights compare. Half a point month to month is noise; two points over a year
            is real.
          </MathNote>

          <Card>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              How much to trust the body fat figure
            </Text>
            {METHOD_ACCURACY.map((row) => (
              <View key={row.method} style={[styles.method, { borderTopColor: palette.hair }]}>
                <Text style={[styles.label, { color: palette.text }]}>{row.method}</Text>
                <Text style={[styles.small, Tabular, { color: palette.text }]}>{row.error}</Text>
                <Text style={[styles.small, { color: palette.textSecondary }]}>{row.note}</Text>
              </View>
            ))}
          </Card>

          <Group>
            {[
              <Row
              key="tdee"
              icon={{ ios: 'flame', android: 'local_fire_department' }}
              title={`Use ${result.bodyFat.bodyFatPct}% in the TDEE calculator`}
              subtitle="It switches to Katch-McArdle, which works off lean mass."
              chevron
              onPress={() => openSitePath('/tdee-calculator', 'TDEE and macros')}
              />,
            ]}
          </Group>
        </>
      ) : null}

      <RelatedTools
        tools={[
          { to: '/tdee-calculator', title: 'TDEE and macros', body: 'Feed your body fat in for sharper calories.' },
          { to: '/cut-or-bulk', title: 'Cut or bulk timeline', body: 'See what a plan costs in lean mass.' },
          { to: '/one-rep-max', title: 'One-rep max', body: 'What all that lean mass can lift.' },
        ]}
      />
      <FoodSupport />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { fontSize: 48, lineHeight: 54, fontWeight: '700', letterSpacing: -1.5 },
  heading: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  label: { fontSize: 14, fontWeight: '600' },
  scale: { gap: 6, paddingTop: 4 },
  bands: { flexDirection: 'row', height: 10, borderRadius: 4, overflow: 'hidden', gap: 2 },
  marker: { position: 'absolute', top: 0, width: 3, height: 18, borderRadius: 2, marginLeft: -1.5 },
  method: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two, gap: 2 },
});
