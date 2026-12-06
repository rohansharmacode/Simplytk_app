import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  displayOrder,
  fillParts,
  parseNumericInput,
  type ChoiceExercise,
  type ClassifyExercise,
  type Exercise,
  type ExerciseAnswer,
  type FillExercise,
  type MatchExercise,
  type NumericExercise,
  type OrderExercise,
  type TrueFalseExercise,
} from '@/lib/learn';

/**
 * One view per exercise kind, as on simplytk.com/learn. Each is controlled: it gets the
 * exercise, the answer so far and whether it has been checked, and reports a new answer.
 * Nothing here marks anything; the player does, so the view and the verdict agree.
 * The player keys each view on the exercise and the attempt, so its own state starts fresh.
 */

type TileState = 'right' | 'wrong' | 'dim';

type ViewProps<E extends Exercise, K extends ExerciseAnswer['kind']> = {
  exercise: E;
  answer: Extract<ExerciseAnswer, { kind: K }> | null;
  checked: boolean;
  /** The player's verdict once checked. */
  correct?: boolean;
  onChange: (answer: ExerciseAnswer | null) => void;
  onSubmit?: () => void;
};

/** A tappable answer: a flat block, blue when picked, green or red once checked. */
export function LearnTile({
  children,
  label,
  selected,
  state,
  disabled,
  onPress,
  compact,
  role = 'button',
  style,
}: {
  children: ReactNode;
  label: string;
  selected?: boolean;
  state?: TileState;
  disabled?: boolean;
  onPress?: () => void;
  compact?: boolean;
  role?: 'button' | 'radio';
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const background =
    state === 'right'
      ? palette.successSoft
      : state === 'wrong'
        ? palette.dangerSoft
        : selected && !state
          ? palette.tintSoft
          : palette.raised;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled, checked: role === 'radio' ? !!selected : undefined }}
      accessibilityHint={state === 'right' ? 'Correct' : state === 'wrong' ? 'Incorrect' : undefined}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        compact && styles.tileCompact,
        { backgroundColor: background },
        state === 'dim' && styles.dim,
        pressed && styles.pressed,
        style,
      ]}>
      {children}
    </Pressable>
  );
}

/** The colour of a tile's text for its state. */
function useTileText(selected: boolean, state: TileState | undefined): string {
  const palette = usePalette();
  if (state === 'right') return palette.success;
  if (state === 'wrong') return palette.danger;
  if (selected && !state) return palette.tint;
  return palette.text;
}

function TileText({ children, selected, state, compact }: { children: string; selected: boolean; state?: TileState; compact?: boolean }) {
  const color = useTileText(selected, state);
  return <Text style={[compact ? styles.tileTextCompact : styles.tileText, { color }]}>{children}</Text>;
}

function verdictState(isRight: boolean, picked: boolean, checked: boolean): TileState | undefined {
  if (!checked) return undefined;
  return isRight ? 'right' : picked ? 'wrong' : 'dim';
}

export function ChoiceView({ exercise, answer, checked, onChange }: ViewProps<ChoiceExercise, 'choice'>) {
  const palette = usePalette();
  const order = useMemo(() => displayOrder(exercise.id, exercise.options.length), [exercise.id, exercise.options.length]);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Answers" style={styles.stack}>
      {order.map((optionIndex, position) => {
        const picked = answer?.option === optionIndex;
        const state = verdictState(optionIndex === exercise.answer, picked, checked);
        return (
          <LearnTile
            key={optionIndex}
            role="radio"
            label={exercise.options[optionIndex]}
            selected={picked}
            state={state}
            disabled={checked}
            onPress={() => onChange(picked ? null : { kind: 'choice', option: optionIndex })}>
            <View style={styles.numbered}>
              <Text style={[styles.number, Tabular, { color: picked || state ? palette.textSecondary : palette.faint }]}>
                {position + 1}
              </Text>
              <View style={styles.flex}>
                <TileText selected={picked} state={state}>
                  {exercise.options[optionIndex]}
                </TileText>
              </View>
            </View>
          </LearnTile>
        );
      })}
    </View>
  );
}

export function TrueFalseView({ exercise, answer, checked, onChange }: ViewProps<TrueFalseExercise, 'truefalse'>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="True or false" style={styles.pair}>
      {[true, false].map((value) => {
        const picked = answer?.value === value;
        const state = verdictState(value === exercise.answer, picked, checked);
        return (
          <TrueFalseTile
            key={String(value)}
            value={value}
            picked={picked}
            state={state}
            disabled={checked}
            onPress={() => onChange(picked ? null : { kind: 'truefalse', value })}
          />
        );
      })}
    </View>
  );
}

function TrueFalseTile({
  value,
  picked,
  state,
  disabled,
  onPress,
}: {
  value: boolean;
  picked: boolean;
  state?: TileState;
  disabled: boolean;
  onPress: () => void;
}) {
  const color = useTileText(picked, state);
  const label = value ? 'True' : 'False';
  return (
    <LearnTile role="radio" label={label} selected={picked} state={state} disabled={disabled} onPress={onPress} style={styles.flex}>
      <View style={styles.trueFalse}>
        <SymbolView
          name={value ? { ios: 'checkmark', android: 'check', web: 'check' } : { ios: 'xmark', android: 'close', web: 'close' }}
          tintColor={color}
          size={18}
          weight="semibold"
        />
        <Text style={[styles.trueFalseText, { color }]}>{label}</Text>
      </View>
    </LearnTile>
  );
}

export function FillView({ exercise, answer, checked, onChange }: ViewProps<FillExercise, 'fill'>) {
  const palette = usePalette();
  const order = useMemo(() => displayOrder(exercise.id, exercise.options.length), [exercise.id, exercise.options.length]);
  const { before, after } = fillParts(exercise.prompt);
  const filled = answer ? exercise.options[answer.option] : null;
  const right = answer?.option === exercise.answer;
  const gapColor = !filled ? palette.faint : !checked ? palette.tint : right ? palette.success : palette.danger;
  const gapFill = !filled ? palette.raised : !checked ? palette.tintSoft : right ? palette.successSoft : palette.dangerSoft;
  return (
    <View style={styles.fill}>
      <Text
        accessibilityRole="header"
        accessibilityLabel={`${before}${filled ? filled : 'blank'}${after}`}
        style={[styles.sentence, { color: palette.text }]}>
        {before}
        <Text
          style={[
            styles.gap,
            { color: gapColor, backgroundColor: gapFill },
            checked && !right && filled ? styles.struck : null,
          ]}>
          {filled ? ` ${filled} ` : '          '}
        </Text>
        {checked && !right ? (
          <Text style={[styles.gap, { color: palette.success, backgroundColor: palette.successSoft }]}>
            {` ${exercise.options[exercise.answer]} `}
          </Text>
        ) : null}
        {after}
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Words" style={styles.words}>
        {order.map((optionIndex) => {
          const picked = answer?.option === optionIndex;
          const state = verdictState(optionIndex === exercise.answer, picked, checked);
          return (
            <LearnTile
              key={optionIndex}
              role="radio"
              compact
              label={exercise.options[optionIndex]}
              selected={picked}
              state={state}
              disabled={checked}
              onPress={() => onChange(picked ? null : { kind: 'fill', option: optionIndex })}>
              <TileText compact selected={picked} state={state}>
                {exercise.options[optionIndex]}
              </TileText>
            </LearnTile>
          );
        })}
      </View>
    </View>
  );
}

export function NumericView({ exercise, checked, correct, onChange, onSubmit }: ViewProps<NumericExercise, 'numeric'>) {
  const palette = usePalette();
  const [raw, setRaw] = useState('');
  const right = checked && correct === true;
  const color = !checked ? palette.text : right ? palette.success : palette.danger;
  const fill = !checked ? palette.raised : right ? palette.successSoft : palette.dangerSoft;
  return (
    <View style={styles.stack}>
      <View style={[styles.numberBox, { backgroundColor: fill }]}>
        <TextInput
          accessibilityLabel="Your answer"
          accessibilityHint={exercise.unit ? `In ${exercise.unit}` : undefined}
          autoFocus
          editable={!checked}
          value={raw}
          placeholder="Type a number"
          placeholderTextColor={palette.faint}
          // iOS's decimal pad has no minus sign; this keyboard has both.
          keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
          returnKeyType="done"
          autoCorrect={false}
          autoComplete="off"
          submitBehavior="submit"
          onSubmitEditing={onSubmit}
          onChangeText={(text) => {
            setRaw(text);
            const value = parseNumericInput(text);
            onChange(value === null && text.trim() === '' ? null : { kind: 'numeric', value });
          }}
          style={[styles.numberInput, Tabular, { color }]}
        />
        {exercise.unit ? <Text style={[styles.unit, { color: palette.textSecondary }]}>{exercise.unit}</Text> : null}
      </View>
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {exercise.tolerance ? 'Close counts: a small rounding difference is fine.' : 'Negative numbers take a minus sign.'}
      </Text>
    </View>
  );
}

export function OrderView({ exercise, answer, checked, onChange }: ViewProps<OrderExercise, 'order'>) {
  const palette = usePalette();
  const order = useMemo(() => displayOrder(exercise.id, exercise.steps.length), [exercise.id, exercise.steps.length]);
  const chosen = answer?.order ?? [];
  const remaining = order.filter((index) => !chosen.includes(index));
  const set = (next: number[]) => onChange(next.length === 0 ? null : { kind: 'order', order: next });
  return (
    <View style={styles.sections}>
      <View accessibilityLabel="Your order" style={styles.stack}>
        {chosen.length === 0 ? (
          <View style={[styles.placeholder, { borderColor: palette.hair }]}>
            <Text style={[styles.note, { color: palette.textSecondary }]}>Tap the steps below in the right order.</Text>
          </View>
        ) : null}
        {chosen.map((stepIndex, position) => {
          const state: TileState | undefined = checked ? (stepIndex === position ? 'right' : 'wrong') : undefined;
          return (
            <LearnTile
              key={stepIndex}
              compact
              label={`Step ${position + 1}: ${exercise.steps[stepIndex]}`}
              selected={!checked}
              state={state}
              disabled={checked}
              onPress={() => set(chosen.filter((index) => index !== stepIndex))}>
              <View style={styles.numbered}>
                <Text style={[styles.number, Tabular, { color: palette.textSecondary }]}>{position + 1}</Text>
                <View style={styles.flex}>
                  <TileText compact selected={!checked} state={state}>
                    {exercise.steps[stepIndex]}
                  </TileText>
                </View>
              </View>
            </LearnTile>
          );
        })}
      </View>
      {remaining.length ? (
        <View accessibilityLabel="Steps to place" style={styles.stack}>
          {remaining.map((stepIndex) => (
            <LearnTile
              key={stepIndex}
              compact
              label={exercise.steps[stepIndex]}
              disabled={checked}
              onPress={() => set([...chosen, stepIndex])}>
              <TileText compact selected={false}>
                {exercise.steps[stepIndex]}
              </TileText>
            </LearnTile>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Pairs lock once matched right; a wrong pair flashes red and stays in the answer, so one
 * slip marks the exercise as missed even though the student goes on to finish it.
 */
export function MatchView({ exercise, answer, checked, onChange }: ViewProps<MatchExercise, 'match'>) {
  const count = exercise.pairs.length;
  const leftOrder = useMemo(() => displayOrder(exercise.id, count, 'left'), [exercise.id, count]);
  const rightOrder = useMemo(() => displayOrder(exercise.id, count, 'right'), [exercise.id, count]);
  const [picked, setPicked] = useState<{ side: 'left' | 'right'; index: number } | null>(null);
  const [flash, setFlash] = useState<{ left: number; right: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const attempts = answer?.pairs ?? [];
  const matched = new Set(attempts.filter(([l, r]) => l === r).map(([l]) => l));

  const tap = (side: 'left' | 'right', index: number) => {
    if (checked || matched.has(index)) return;
    if (!picked || picked.side === side) {
      setPicked(picked?.index === index && picked.side === side ? null : { side, index });
      return;
    }
    const left = side === 'left' ? index : picked.index;
    const right = side === 'right' ? index : picked.index;
    onChange({ kind: 'match', pairs: [...attempts, [left, right]] });
    setPicked(null);
    if (left !== right) {
      setFlash({ left, right });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setFlash(null), 450);
    }
  };

  const column = (side: 'left' | 'right', order: number[]) => (
    <View accessibilityLabel={side === 'left' ? 'Terms' : 'Meanings'} style={[styles.stack, styles.flex]}>
      {order.map((index) => {
        const isMatched = matched.has(index);
        const isPicked = picked?.side === side && picked.index === index;
        const isFlash = !!flash && (side === 'left' ? flash.left : flash.right) === index;
        const state: TileState | undefined = isMatched ? 'right' : isFlash ? 'wrong' : undefined;
        const text = exercise.pairs[index][side === 'left' ? 0 : 1];
        return (
          <LearnTile
            key={index}
            compact
            label={isMatched ? `${text}, matched` : text}
            selected={isPicked}
            state={state}
            disabled={checked || isMatched}
            onPress={() => tap(side, index)}
            style={styles.matchTile}>
            <TileText compact selected={isPicked} state={state}>
              {text}
            </TileText>
          </LearnTile>
        );
      })}
    </View>
  );

  return (
    <View style={styles.pair}>
      {column('left', leftOrder)}
      {column('right', rightOrder)}
    </View>
  );
}

/** Each item with its two buckets as buttons under it: room for long text on a phone. */
export function ClassifyView({ exercise, answer, checked, onChange }: ViewProps<ClassifyExercise, 'classify'>) {
  const palette = usePalette();
  const order = useMemo(() => displayOrder(exercise.id, exercise.items.length), [exercise.id, exercise.items.length]);
  const buckets = answer?.buckets ?? exercise.items.map(() => -1);
  const set = (itemIndex: number, bucket: number) => {
    const next = [...buckets];
    next[itemIndex] = next[itemIndex] === bucket ? -1 : bucket;
    onChange(next.every((value) => value === -1) ? null : { kind: 'classify', buckets: next });
  };
  return (
    <View style={styles.sections}>
      {order.map((itemIndex) => {
        const item = exercise.items[itemIndex];
        return (
          <View key={itemIndex} style={styles.stack}>
            <Text style={[styles.itemText, { color: palette.text }]}>{item.text}</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel={item.text} style={styles.pair}>
              {([0, 1] as const).map((bucket) => {
                const picked = buckets[itemIndex] === bucket;
                const state = verdictState(bucket === item.bucket, picked, checked);
                return (
                  <LearnTile
                    key={bucket}
                    role="radio"
                    compact
                    label={`${item.text}: ${exercise.buckets[bucket]}`}
                    selected={picked}
                    state={state}
                    disabled={checked}
                    onPress={() => set(itemIndex, bucket)}
                    style={styles.flex}>
                    <TileText compact selected={picked} state={state}>
                      {exercise.buckets[bucket]}
                    </TileText>
                  </LearnTile>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** The view for the exercise's kind. */
export function ExerciseView({
  exercise,
  answer,
  checked,
  correct,
  onChange,
  onSubmit,
}: {
  exercise: Exercise;
  answer: ExerciseAnswer | null;
  checked: boolean;
  correct?: boolean;
  onChange: (answer: ExerciseAnswer | null) => void;
  onSubmit: () => void;
}) {
  const shared = { checked, correct, onChange, onSubmit };
  switch (exercise.kind) {
    case 'choice':
      return <ChoiceView exercise={exercise} answer={answer?.kind === 'choice' ? answer : null} {...shared} />;
    case 'truefalse':
      return <TrueFalseView exercise={exercise} answer={answer?.kind === 'truefalse' ? answer : null} {...shared} />;
    case 'fill':
      return <FillView exercise={exercise} answer={answer?.kind === 'fill' ? answer : null} {...shared} />;
    case 'numeric':
      return <NumericView exercise={exercise} answer={answer?.kind === 'numeric' ? answer : null} {...shared} />;
    case 'order':
      return <OrderView exercise={exercise} answer={answer?.kind === 'order' ? answer : null} {...shared} />;
    case 'match':
      return <MatchView exercise={exercise} answer={answer?.kind === 'match' ? answer : null} {...shared} />;
    case 'classify':
      return <ClassifyView exercise={exercise} answer={answer?.kind === 'classify' ? answer : null} {...shared} />;
  }
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  stack: {
    gap: Spacing.two,
  },
  sections: {
    gap: Spacing.five,
  },
  pair: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tile: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.four,
    paddingVertical: 14,
    minHeight: 48,
    justifyContent: 'center',
  },
  tileCompact: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
  },
  dim: {
    opacity: 0.5,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  tileText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
  },
  tileTextCompact: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  numbered: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  number: {
    width: 16,
    fontSize: 14,
    lineHeight: 22,
  },
  trueFalse: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  trueFalseText: {
    fontSize: 18,
    fontWeight: '600',
  },
  fill: {
    gap: Spacing.five,
  },
  sentence: {
    fontSize: 22,
    lineHeight: 36,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  gap: {
    borderRadius: 8,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  words: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  numberBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.four,
    minHeight: 60,
  },
  numberInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '600',
    paddingVertical: Spacing.three,
  },
  unit: {
    fontSize: 18,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  placeholder: {
    borderRadius: Radius.small,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  matchTile: {
    minHeight: 56,
  },
  itemText: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
});
