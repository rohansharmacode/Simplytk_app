import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, IconTile } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { bandLabel, bandTone, formatBand, QUANT_ROUND_LABELS, QUANT_ROUND_SPECIMENS } from '@/lib/quant-interview';
import type { QuantRoundKind, QuantStyle } from '@/lib/quant-interview-api';

/** The market's dice: a face, or a question mark while it is hidden. */
export function Dice({ faces }: { faces: (number | null)[] }) {
  const palette = usePalette();
  return (
    <View style={styles.dice}>
      {faces.map((face, i) => (
        <View
          key={i}
          accessible
          accessibilityLabel={face === null ? 'Hidden die' : `Die showing ${face}`}
          style={[
            styles.die,
            face === null
              ? { backgroundColor: palette.raised, borderColor: palette.raised }
              : { backgroundColor: palette.surface, borderColor: palette.hair },
          ]}>
          <Text style={[styles.dieFace, Tabular, { color: face === null ? palette.faint : palette.text }]}>
            {face === null ? '?' : face}
          </Text>
        </View>
      ))}
    </View>
  );
}

/**
 * A number typed on the app's keypad rather than the keyboard. Tap it to type into it; the
 * active box has a blue edge.
 */
export function NumberBox({
  label,
  value,
  placeholder,
  suffix,
  active,
  onPress,
  large,
  grow,
}: {
  label: string;
  value: string;
  placeholder?: string;
  suffix?: string;
  active: boolean;
  onPress?: () => void;
  /** The sprint's single answer box, as big as the daily challenge's. */
  large?: boolean;
  /** Share a row with other boxes equally. */
  grow?: boolean;
}) {
  const palette = usePalette();
  const shown = value || placeholder || ' ';
  return (
    <View style={[styles.boxWrap, grow && styles.grow]}>
      {label ? <Text style={[styles.boxLabel, { color: palette.textSecondary }]}>{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label || 'Your answer'}: ${value ? `${value}${suffix ?? ''}` : 'empty'}`}
        accessibilityHint={onPress && !active ? 'Type on the keypad' : undefined}
        accessibilityState={{ selected: active }}
        disabled={!onPress}
        onPress={onPress}
        style={[
          styles.box,
          large && styles.boxLarge,
          { backgroundColor: palette.surface, borderColor: active ? palette.tint : palette.hair },
        ]}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.boxText, large && styles.boxTextLarge, Tabular, { color: value ? palette.text : palette.faint }]}>
          {shown}
          {value && suffix ? <Text style={{ color: palette.textSecondary }}>{suffix}</Text> : null}
        </Text>
      </Pressable>
    </View>
  );
}

/** A firm style to pick: its name, its line and its rounds, with a tick when chosen. */
export function StyleCard({ style, selected, onPress }: { style: QuantStyle; selected: boolean; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${style.label}. ${style.blurb}`}
      style={[styles.styleCard, selected && { borderColor: palette.tint, backgroundColor: palette.tintSoft }]}>
      <View style={styles.styleHead}>
        <IconTile
          icon={
            style.id === 'quant_research'
              ? { ios: 'function', android: 'functions' }
              : { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' }
          }
          size={32}
        />
        <Text style={[styles.styleName, { color: palette.text }]}>{style.label}</Text>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.tick, { backgroundColor: selected ? palette.tint : palette.raised }]}>
          {selected ? (
            <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={palette.onTint} size={13} weight="bold" />
          ) : null}
        </View>
      </View>
      <Text style={[styles.body, { color: palette.textSecondary }]}>{style.blurb}</Text>
      <Text style={[styles.meta, { color: palette.faint }]}>
        <Text style={[styles.meta, styles.strong, { color: palette.text }]}>{`${style.rounds.length} rounds`}</Text>
        {style.rounds.map((kind) => ` · ${QUANT_ROUND_LABELS[kind]}`).join('')}
      </Text>
    </Card>
  );
}

/** Where the interview is: one bar per round, done, current and to come. */
export function RoundSteps({ rounds, current }: { rounds: QuantRoundKind[]; current: number }) {
  const palette = usePalette();
  return (
    <View
      accessible
      accessibilityLabel={`Round ${current + 1} of ${rounds.length}: ${QUANT_ROUND_LABELS[rounds[current]] ?? ''}`}
      style={styles.steps}>
      {rounds.map((kind, i) => (
        <View
          key={`${kind}-${i}`}
          style={[styles.step, { backgroundColor: i <= current ? palette.tint : palette.raised, opacity: i < current ? 0.45 : 1 }]}
        />
      ))}
    </View>
  );
}

/** A round's band out of 5, with a bar coloured by how good it is. */
export function BandMeter({ kind, value, weakest }: { kind: QuantRoundKind; value: number; weakest: boolean }) {
  const palette = usePalette();
  const colors = toneColors(palette, bandTone(value));
  return (
    <View
      accessible
      accessibilityLabel={`${QUANT_ROUND_LABELS[kind]}: ${formatBand(value)} out of 5, ${bandLabel(value)}${weakest ? '. Work on this first' : ''}`}
      style={styles.meter}>
      <View style={styles.meterHead}>
        <Text style={[styles.meterLabel, { color: weakest ? palette.tint : palette.textSecondary }, weakest && styles.strong]}>
          {QUANT_ROUND_LABELS[kind]}
        </Text>
        <Text style={[styles.meterValue, Tabular, { color: colors.fg }]}>{formatBand(value)}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: palette.raised }]}>
        <View style={[styles.fill, { backgroundColor: colors.fg, width: `${Math.max(0, Math.min(1, value / 5)) * 100}%` }]} />
      </View>
    </View>
  );
}

/** A round's specimen, drawn small: a sum, a probability, a quote, a range or a question. */
export function Specimen({ kind }: { kind: QuantRoundKind }) {
  const palette = usePalette();
  const specimen = QUANT_ROUND_SPECIMENS[kind];
  return (
    <View accessible accessibilityLabel={specimen.spoken} style={[styles.specimen, { backgroundColor: palette.raised }]}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.specimenText, Tabular, { color: palette.text }]}>
        {specimen.sample}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dice: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  die: {
    width: 48,
    height: 48,
    borderRadius: Radius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dieFace: {
    fontSize: 21,
    fontWeight: '700',
  },
  boxWrap: {
    gap: 6,
  },
  grow: {
    flex: 1,
  },
  boxLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  box: {
    minHeight: 54,
    borderRadius: Radius.small,
    borderWidth: 2,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  boxLarge: {
    minHeight: 64,
    paddingHorizontal: Spacing.four,
  },
  boxText: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'right',
  },
  boxTextLarge: {
    fontSize: 32,
  },
  styleCard: {
    gap: Spacing.two,
  },
  styleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  styleName: {
    flex: 1,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
  },
  tick: {
    width: 24,
    height: 24,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  meta: {
    fontSize: 13,
    lineHeight: 18,
  },
  strong: {
    fontWeight: '600',
  },
  steps: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  step: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  meter: {
    gap: 6,
  },
  meterHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  meterLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
  },
  meterValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: 3,
  },
  specimen: {
    minHeight: 56,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  specimenText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
