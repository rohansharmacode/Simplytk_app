import { useState } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { NumericalTableView } from '@/components/drills/numerical-reasoning-table';
import { partStyles } from '@/components/drills/numerical-reasoning-parts';
import { NumberPad, type PadKey } from '@/components/number-pad';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { sliderValueText, situationalNotes, typedHint } from '@/lib/drills/capp-style-assessment';
import {
  CAPP_POINTS_PER_ITEM,
  CAPP_SEPARATOR,
  CAPP_SLIDER_MAX,
  CAPP_SLIDER_START,
  cappResponseText,
  describeLikelihood,
  describePosition,
  ordinal,
  type CappItem,
  type CappMostLeastItem,
  type CappRankItem,
  type CappSliderItem,
  type CappTraitReadout,
  type CappTypeItem,
} from '@/lib/drills/site/capp-style';

/** The rank badge on a card or row: blank until it is ranked, then its number in blue. */
function Badge({ rank }: { rank: number }) {
  const palette = usePalette();
  const ranked = rank >= 0;
  return (
    <View style={[styles.badge, { backgroundColor: ranked ? palette.tint : palette.raised }]}>
      <Text style={[styles.badgeText, Tabular, { color: ranked ? palette.onTint : palette.textSecondary }]}>
        {ranked ? rank + 1 : ''}
      </Text>
    </View>
  );
}

/**
 * A ranked scenario's responses: tapping an unranked card gives it the next rank, tapping a
 * ranked one takes its rank away and moves the ones below it up, as on the site.
 */
export function RankCards({
  item,
  order,
  onToggle,
}: {
  item: CappRankItem;
  order: string[];
  onToggle: (id: string) => void;
}) {
  const palette = usePalette();
  const count = item.responses.length;
  return (
    <View style={styles.stack}>
      {item.responses.map((response) => {
        const rank = order.indexOf(response.id);
        const ranked = rank >= 0;
        const hint = ranked
          ? `Ranked ${rank + 1} of ${count}, ${describeLikelihood(rank, count).toLowerCase()}. Tap to remove the rank.`
          : order.length < count
            ? `Tap to rank it ${order.length + 1} of ${count}.`
            : '';
        return (
          <Pressable
            key={response.id}
            accessibilityRole="button"
            accessibilityState={{ selected: ranked }}
            accessibilityLabel={`${response.text} ${hint}`}
            onPress={() => onToggle(response.id)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: ranked ? palette.tintSoft : palette.surface, borderColor: ranked ? palette.tint : palette.hair },
              pressed && partStyles.pressed,
            ]}>
            <Badge rank={rank} />
            <Text style={[styles.cardText, { color: palette.text }]}>{response.text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A most-and-least scenario: each card has a Most and a Least button, one mark per card. */
export function MostLeastCards({
  item,
  most,
  least,
  onMark,
}: {
  item: CappMostLeastItem;
  most: string | null;
  least: string | null;
  onMark: (which: 'most' | 'least', id: string) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.stack}>
      {item.responses.map((response) => {
        const isMost = most === response.id;
        const isLeast = least === response.id;
        return (
          <View
            key={response.id}
            style={[
              styles.mlCard,
              {
                backgroundColor: isMost || isLeast ? palette.tintSoft : palette.surface,
                borderColor: isMost || isLeast ? palette.tint : palette.hair,
              },
            ]}>
            <Text style={[styles.cardText, { color: palette.text }]}>{response.text}</Text>
            <View style={styles.mlButtons}>
              {(['most', 'least'] as const).map((which) => {
                const on = which === 'most' ? isMost : isLeast;
                const label = which === 'most' ? 'Most likely' : 'Least likely';
                return (
                  <Pressable
                    key={which}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${label}: ${response.text}`}
                    onPress={() => onMark(which, response.id)}
                    style={({ pressed }) => [
                      styles.mlButton,
                      on ? { backgroundColor: palette.tint } : { backgroundColor: palette.raised },
                      pressed && partStyles.pressed,
                    ]}>
                    <Text style={[styles.mlLabel, { color: on ? palette.onTint : palette.text }]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const THUMB = 28;
const STEP = 5;

/** The slider position under a finger, on the UI thread. Same sum as sliderValueAt. */
function positionAt(x: number, width: number): number {
  'worklet';
  if (!(width > 0)) return CAPP_SLIDER_START;
  return Math.max(0, Math.min(CAPP_SLIDER_MAX, Math.round((x / width) * CAPP_SLIDER_MAX)));
}

/**
 * The slider between two statements, 0 to 100, starting in the middle. It must be moved
 * before the item can be confirmed, as Cappfinity's must. The thumb follows the finger on
 * the UI thread; a tap on the track moves it there; a screen reader swipes it up and down in
 * steps of five. Only the end of a drag reaches the screen. Keyed by item, so every pair
 * starts back in the middle.
 */
export function CappSlider({
  item,
  value,
  moved,
  onChange,
}: {
  item: CappSliderItem;
  value: number;
  moved: boolean;
  onChange: (value: number) => void;
}) {
  const palette = usePalette();
  const width = useSharedValue(0);
  const position = useSharedValue(value);
  const touched = useSharedValue(moved ? 1 : 0);
  const [measured, setMeasured] = useState(false);

  const commit = (next: number) => {
    position.set(next);
    touched.set(1);
    onChange(next);
  };

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-16, 16],
    onUpdate: (event) => {
      'worklet';
      position.set(positionAt(event.x, width.get()));
      touched.set(1);
    },
    onDeactivate: (event) => {
      'worklet';
      scheduleOnRN(commit, positionAt(event.x, width.get()));
    },
  });
  const tap = useTapGesture({
    onActivate: (event) => {
      'worklet';
      scheduleOnRN(commit, positionAt(event.x, width.get()));
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (position.get() / CAPP_SLIDER_MAX) * width.get() - THUMB / 2 }],
    backgroundColor: touched.get() ? palette.tint : palette.surface,
  }));

  const onAction = (event: AccessibilityActionEvent) => {
    const name = event.nativeEvent.actionName;
    const delta = name === 'increment' ? STEP : name === 'decrement' ? -STEP : 0;
    if (delta) commit(Math.max(0, Math.min(CAPP_SLIDER_MAX, value + delta)));
  };

  return (
    <View style={[styles.sliderCard, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
      <View style={styles.statements}>
        <Text style={[styles.statement, { color: palette.text }]}>{item.left}</Text>
        <Text style={[styles.statement, styles.right, { color: palette.text }]}>{item.right}</Text>
      </View>
      <GestureDetector gesture={gesture}>
        <View
          style={styles.sliderTouch}
          onLayout={(event) => {
            width.set(event.nativeEvent.layout.width);
            setMeasured(true);
          }}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Which statement is more like you: the left end is the first statement, the right end the second"
          accessibilityValue={{ min: 0, max: CAPP_SLIDER_MAX, now: value, text: sliderValueText(value) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={onAction}>
          <View pointerEvents="none" style={[styles.sliderTrack, { backgroundColor: palette.raised }]} />
          <View pointerEvents="none" style={[styles.sliderMid, { backgroundColor: palette.border }]} />
          {measured ? (
            <Animated.View pointerEvents="none" style={[styles.thumb, { borderColor: palette.tint }, thumbStyle]} />
          ) : null}
        </View>
      </GestureDetector>
    </View>
  );
}

/** One of five options, tapped to choose it and tapped again to let it go. */
export function PickOptions({
  options,
  pick,
  onPick,
}: {
  options: string[];
  pick: string | null;
  onPick: (option: string | null) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.stack}>
      {options.map((option, index) => {
        const chosen = pick === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            accessibilityLabel={`Option ${index + 1}: ${option}`}
            onPress={() => onPick(chosen ? null : option)}
            style={({ pressed }) => [
              styles.option,
              { backgroundColor: chosen ? palette.tintSoft : palette.surface, borderColor: chosen ? palette.tint : palette.hair },
              pressed && partStyles.pressed,
            ]}>
            <Text style={[styles.optionNumber, { color: palette.faint }]}>{index + 1}</Text>
            <Text style={[styles.optionText, Tabular, { color: chosen ? palette.tint : palette.text }]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The typed answer: the box with its prefix and suffix, then the app's own number pad. */
export function TypedAnswer({
  item,
  typed,
  onKey,
  onEnter,
}: {
  item: CappTypeItem;
  typed: string;
  onKey: (key: Exclude<PadKey, '/'>) => void;
  onEnter: () => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.stack}>
      <View style={styles.typedRow}>
        {item.prefix ? <Text style={[styles.affix, { color: palette.text }]}>{item.prefix}</Text> : null}
        <View
          style={[styles.typedBox, { backgroundColor: palette.surface, borderColor: palette.tint }]}
          accessible
          accessibilityLabel={`Your answer: ${typed || 'empty'}`}>
          <Text style={[styles.typedText, Tabular, { color: typed ? palette.text : palette.faint }]}>
            {typed || '?'}
          </Text>
        </View>
        {item.suffix ? <Text style={[styles.affix, { color: palette.text }]}>{item.suffix}</Text> : null}
      </View>
      <Text style={[partStyles.note, { color: palette.textSecondary }]}>{typedHint(item)}</Text>
      <NumberPad
        fraction={false}
        canSubmit={/\d/.test(typed)}
        onEnter={onEnter}
        onKey={(key) => {
          if (key !== '/') onKey(key);
        }}
      />
    </View>
  );
}

/** A rank-the-rows item's rows, tapped in order like the response cards. */
export function RowChips({
  labels,
  order,
  onToggle,
}: {
  labels: string[];
  order: string[];
  onToggle: (row: string) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.chips}>
      {labels.map((row) => {
        const rank = order.indexOf(row);
        const ranked = rank >= 0;
        return (
          <Pressable
            key={row}
            accessibilityRole="button"
            accessibilityState={{ selected: ranked }}
            accessibilityLabel={`${row}${ranked ? `, ranked ${rank + 1}. Tap to remove the rank.` : order.length < labels.length ? `. Tap to rank it ${order.length + 1}.` : ''}`}
            onPress={() => onToggle(row)}
            style={({ pressed }) => [
              styles.chip,
              { backgroundColor: ranked ? palette.tintSoft : palette.surface, borderColor: ranked ? palette.tint : palette.hair },
              pressed && partStyles.pressed,
            ]}>
            <Badge rank={rank} />
            <Text style={[styles.chipText, { color: palette.text }]}>{row}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* -------------------------------------------------------------------------
 * The result.
 * ---------------------------------------------------------------------- */

/** One trait of the behavioural readout: the two poles, where you sat and whether you agreed. */
export function TraitLine({ readout }: { readout: CappTraitReadout }) {
  const palette = usePalette();
  const agreement =
    readout.gap === null
      ? ''
      : readout.consistent
        ? ', and your two answers agreed'
        : `, but your two answers were ${Math.round(readout.gap)} points apart`;
  return (
    <View style={styles.trait}>
      <Text style={[partStyles.body, { color: palette.text }]}>
        <Text style={styles.semibold}>{readout.trait.poleA}</Text>
        <Text style={{ color: palette.textSecondary }}> or </Text>
        <Text style={styles.semibold}>{readout.trait.poleB}</Text>
      </Text>
      <Text style={[partStyles.note, { color: palette.textSecondary }]}>
        {describePosition(readout)}
        {agreement}
      </Text>
    </View>
  );
}

export type CappReview = {
  item: CappItem;
  /** What was submitted, or null when it was skipped. */
  answer: string | null;
  points: number;
  seconds: number;
};

/** One scored item short of full marks, with the key and why, as the site's review shows it. */
export function ReviewEntry({ entry }: { entry: CappReview }) {
  const palette = usePalette();
  const { item, answer, points, seconds } = entry;
  const heading = answer === null ? `Skipped after ${seconds}s.` : `${points} of ${CAPP_POINTS_PER_ITEM}, ${seconds}s.`;
  const headingText = <Text style={[styles.reviewHeading, { color: palette.text }]}>{heading}</Text>;

  if (item.kind === 'rank' || item.kind === 'mostLeast') {
    const notes = situationalNotes(item, answer);
    return (
      <View style={styles.reviewEntry}>
        <Text style={[partStyles.note, { color: palette.textSecondary }]}>{item.scenario}</Text>
        {headingText}
        {item.key.map((id, rank) => (
          <View
            key={id}
            style={styles.keyLine}
            accessible
            accessibilityLabel={`${describeLikelihood(rank, item.key.length)}: ${cappResponseText(item, id)}${notes[rank] ? `, ${notes[rank]}` : ''}`}>
            <Text style={[styles.keyRank, Tabular, { color: palette.tint }]}>{rank + 1}</Text>
            <Text style={[partStyles.note, styles.flex, { color: palette.text }]}>
              {cappResponseText(item, id)}
              {notes[rank] ? <Text style={{ color: palette.textSecondary }}> ({notes[rank]})</Text> : null}
            </Text>
          </View>
        ))}
        <Text style={[partStyles.note, { color: palette.textSecondary }]}>{item.rationale}</Text>
      </View>
    );
  }

  if (item.kind === 'pick' || item.kind === 'type') {
    const yours = answer === null ? null : item.kind === 'type' ? `${item.prefix}${answer}${item.suffix}` : answer;
    return (
      <View style={styles.reviewEntry}>
        <NumericalTableView table={item.problem.table} compact />
        <Text style={[partStyles.note, { color: palette.textSecondary }]}>{item.problem.question}</Text>
        {headingText}
        <Text style={[partStyles.note, { color: palette.text }]}>
          Answer: <Text style={[styles.semibold, Tabular]}>{item.problem.answer}</Text>
          {yours !== null ? <Text style={{ color: palette.textSecondary }}> (you answered {yours})</Text> : null}
        </Text>
        <Text style={[partStyles.note, { color: palette.textSecondary }]}>{item.problem.explanation}</Text>
      </View>
    );
  }

  // Sliders never reach the review: they carry no points to fall short of.
  if (item.kind !== 'rankRows') return null;
  const yours = answer ? answer.split(CAPP_SEPARATOR) : null;
  return (
    <View style={styles.reviewEntry}>
      <NumericalTableView table={item.table} compact />
      <Text style={[partStyles.note, { color: palette.textSecondary }]}>{item.question}</Text>
      {headingText}
      {item.key.map((label, rank) => {
        const position = yours ? yours.indexOf(label) + 1 : 0;
        return (
          <View key={label} style={styles.keyLine}>
            <Text style={[styles.keyRank, Tabular, { color: palette.tint }]}>{rank + 1}</Text>
            <Text style={[partStyles.note, styles.flex, { color: palette.text }]}>
              {label} <Text style={[Tabular, { color: palette.textSecondary }]}>{item.figures[label]}</Text>
              {position > 0 && position !== rank + 1 ? (
                <Text style={{ color: palette.textSecondary }}> (you had it {ordinal(position)})</Text>
              ) : null}
            </Text>
          </View>
        );
      })}
      <Text style={[partStyles.note, { color: palette.textSecondary }]}>{item.explanation}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  stack: {
    gap: Spacing.two,
  },
  card: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  mlCard: {
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mlButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  mlButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  mlLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  sliderCard: {
    gap: Spacing.four,
    padding: Spacing.four,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statements: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
  statement: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  right: {
    textAlign: 'right',
  },
  sliderTouch: {
    height: 44,
    justifyContent: 'center',
    marginHorizontal: THUMB / 2,
  },
  sliderTrack: {
    height: 6,
    borderRadius: 3,
  },
  sliderMid: {
    position: 'absolute',
    left: '50%',
    width: 2,
    height: 14,
    marginLeft: -1,
    borderRadius: 1,
  },
  thumb: {
    position: 'absolute',
    left: 0,
    top: (44 - THUMB) / 2,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 2,
  },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  optionNumber: {
    width: 14,
    fontSize: 12,
    fontWeight: '600',
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  typedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  affix: {
    fontSize: 22,
    fontWeight: '600',
  },
  typedBox: {
    flex: 1,
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.small,
    borderWidth: 2,
  },
  typedText: {
    fontSize: 26,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.four,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    fontSize: 15,
    fontWeight: '500',
  },
  trait: {
    gap: 2,
  },
  semibold: {
    fontWeight: '600',
  },
  reviewEntry: {
    gap: Spacing.two,
  },
  reviewHeading: {
    fontSize: 13,
    fontWeight: '600',
  },
  keyLine: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  keyRank: {
    width: 14,
    fontSize: 13,
    fontWeight: '700',
  },
});
