import { SymbolView } from 'expo-symbols';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  displayOrder,
  hashSeed,
  parseNumericInput,
  seededRandom,
  type ChoiceExercise,
  type ClassifyExercise,
  type Exercise,
  type ExerciseAnswer,
  type FillExercise,
  type MatchExercise,
  type NumericExercise,
  type OrderExercise,
  type TrueFalseExercise,
} from '@/lib/learn/engine';

/**
 * One view per exercise kind, as on simplytk.com/learn (components/learn/exercise-views.tsx).
 * Each is controlled: it shows the answer it is given and reports a new one. The player
 * marks it with markExercise, so the view and the verdict never disagree. Display order is
 * shuffled from a seed on the exercise id, the same seed the site uses.
 */

type ViewProps<E extends Exercise, A extends ExerciseAnswer> = {
  exercise: E;
  answer: A | null;
  checked: boolean;
  correct?: boolean;
  onChange: (answer: A | null) => void;
  onSubmit?: () => void;
};

function useOrder(id: string, count: number, salt = ''): number[] {
  return useMemo(() => displayOrder(count, seededRandom(hashSeed(`${id}:${salt}`))), [id, count, salt]);
}

type TileState = 'right' | 'wrong' | 'dim' | undefined;

/** An answer tile: grey, blue once picked, green or red once checked. */
export function Tile({
  children,
  label,
  selected,
  state,
  disabled,
  onPress,
  compact,
  style,
  role = 'button',
}: {
  children: ReactNode;
  label: string;
  selected?: boolean;
  state?: TileState;
  disabled?: boolean;
  onPress?: () => void;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  role?: 'button' | 'radio' | 'checkbox';
}) {
  const palette = usePalette();
  const fill =
    state === 'right'
      ? palette.successSoft
      : state === 'wrong'
        ? palette.dangerSoft
        : selected
          ? palette.tintSoft
          : palette.raised;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled, checked: role === 'button' ? undefined : !!selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        compact && styles.tileCompact,
        { backgroundColor: fill },
        state === 'dim' && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.97 }] },
        style,
      ]}>
      {children}
    </Pressable>
  );
}

/** The colour of text on a tile in a given state. */
function useTileInk(selected: boolean, state: TileState) {
  const palette = usePalette();
  if (state === 'right') return palette.success;
  if (state === 'wrong') return palette.danger;
  if (selected) return palette.tint;
  return palette.text;
}

function TileText({ children, selected = false, state }: { children: ReactNode; selected?: boolean; state?: TileState }) {
  const ink = useTileInk(selected, state);
  return <Text style={[styles.tileText, { color: ink }]}>{children}</Text>;
}

function verdict(checked: boolean, right: boolean, picked: boolean): TileState {
  if (!checked) return undefined;
  return right ? 'right' : picked ? 'wrong' : 'dim';
}

function ChoiceView({ exercise, answer, checked, onChange }: ViewProps<ChoiceExercise, Extract<ExerciseAnswer, { kind: 'choice' }>>) {
  const palette = usePalette();
  const order = useOrder(exercise.id, exercise.options.length);
  return (
    <View style={styles.stack} accessibilityRole="radiogroup" accessibilityLabel="Answers">
      {order.map((optionIndex, position) => {
        const picked = answer?.option === optionIndex;
        const state = verdict(checked, optionIndex === exercise.answer, picked);
        return (
          <Tile
            key={optionIndex}
            role="radio"
            label={exercise.options[optionIndex]}
            selected={picked}
            state={state}
            disabled={checked}
            onPress={() => onChange(picked ? null : { kind: 'choice', option: optionIndex })}>
            <View style={styles.numbered}>
              <Text style={[styles.number, Tabular, { color: palette.textSecondary }]}>{position + 1}</Text>
              <View style={styles.flex}>
                <TileText selected={picked} state={state}>
                  {exercise.options[optionIndex]}
                </TileText>
              </View>
            </View>
          </Tile>
        );
      })}
    </View>
  );
}

function TrueFalseView({ exercise, answer, checked, onChange }: ViewProps<TrueFalseExercise, Extract<ExerciseAnswer, { kind: 'truefalse' }>>) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="True or false">
      {[true, false].map((value) => {
        const picked = answer?.value === value;
        const state = verdict(checked, value === exercise.answer, picked);
        return (
          <Tile
            key={String(value)}
            role="radio"
            label={value ? 'True' : 'False'}
            selected={picked}
            state={state}
            disabled={checked}
            onPress={() => onChange(picked ? null : { kind: 'truefalse', value })}
            style={styles.half}>
            <View style={styles.centred}>
              <TileText selected={picked} state={state}>
                {value ? 'True' : 'False'}
              </TileText>
            </View>
          </Tile>
        );
      })}
    </View>
  );
}

function FillView({ exercise, answer, checked, onChange }: ViewProps<FillExercise, Extract<ExerciseAnswer, { kind: 'fill' }>>) {
  const palette = usePalette();
  const order = useOrder(exercise.id, exercise.options.length);
  const [before, after = ''] = exercise.prompt.split('___');
  const filled = answer ? exercise.options[answer.option] : null;
  const right = answer?.option === exercise.answer;
  const gapColor = !filled ? palette.raised : !checked ? palette.tintSoft : right ? palette.successSoft : palette.dangerSoft;
  const gapInk = !checked ? palette.tint : right ? palette.success : palette.danger;
  return (
    <View style={styles.stack}>
      <Text style={[styles.sentence, { color: palette.text }]} accessibilityLabel={exercise.prompt.replace('___', filled ? filled : 'blank')}>
        {before}
        <Text
          style={[
            { backgroundColor: gapColor, color: filled ? gapInk : 'transparent' },
            checked && !right && { textDecorationLine: 'line-through' },
          ]}>
          {filled ? ` ${filled} ` : '          '}
        </Text>
        {checked && !right ? (
          <Text style={{ backgroundColor: palette.successSoft, color: palette.success }}>
            {` ${exercise.options[exercise.answer]} `}
          </Text>
        ) : null}
        {after}
      </Text>
      <View style={styles.wrap} accessibilityLabel="Words">
        {order.map((optionIndex) => {
          const picked = answer?.option === optionIndex;
          const state = verdict(checked, optionIndex === exercise.answer, picked);
          return (
            <Tile
              key={optionIndex}
              compact
              role="radio"
              label={exercise.options[optionIndex]}
              selected={picked}
              state={state}
              disabled={checked}
              onPress={() => onChange(picked ? null : { kind: 'fill', option: optionIndex })}>
              <TileText selected={picked} state={state}>
                {exercise.options[optionIndex]}
              </TileText>
            </Tile>
          );
        })}
      </View>
    </View>
  );
}

function NumericView({
  exercise,
  checked,
  correct,
  onChange,
  onSubmit,
}: ViewProps<NumericExercise, Extract<ExerciseAnswer, { kind: 'numeric' }>>) {
  const palette = usePalette();
  // The player remounts this view for every exercise, so the box starts empty each time.
  const [raw, setRaw] = useState('');
  const right = checked && correct === true;
  const fill = !checked ? palette.raised : right ? palette.successSoft : palette.dangerSoft;
  const ink = !checked ? palette.text : right ? palette.success : palette.danger;
  return (
    <View style={styles.stack}>
      <View style={[styles.numeric, { backgroundColor: fill }]}>
        <TextInput
          accessibilityLabel="Your answer"
          autoFocus
          editable={!checked}
          value={raw}
          placeholder="Type a number"
          placeholderTextColor={palette.faint}
          keyboardType="numbers-and-punctuation"
          returnKeyType="done"
          autoCorrect={false}
          onChangeText={(text) => {
            setRaw(text);
            const value = parseNumericInput(text);
            onChange(value === null && text.trim() === '' ? null : { kind: 'numeric', value });
          }}
          onSubmitEditing={onSubmit}
          style={[styles.numericInput, Tabular, { color: ink }]}
        />
        {exercise.unit ? <Text style={[styles.unit, { color: palette.textSecondary }]}>{exercise.unit}</Text> : null}
      </View>
      <Text style={[styles.hint, { color: palette.textSecondary }]}>
        {exercise.tolerance ? 'Close counts: a small rounding difference is fine.' : 'Negative numbers take a minus sign.'}
      </Text>
    </View>
  );
}

function OrderView({ exercise, answer, checked, onChange }: ViewProps<OrderExercise, Extract<ExerciseAnswer, { kind: 'order' }>>) {
  const palette = usePalette();
  const order = useOrder(exercise.id, exercise.steps.length);
  const chosen = answer?.order ?? [];
  const remaining = order.filter((index) => !chosen.includes(index));
  const set = (next: number[]) => onChange(next.length === 0 ? null : { kind: 'order', order: next });
  return (
    <View style={styles.stackLoose}>
      <View style={styles.stack} accessibilityLabel="Your order">
        {chosen.length === 0 ? (
          <View style={[styles.placeholder, { borderColor: palette.hair }]}>
            <Text style={[styles.hint, { color: palette.textSecondary }]}>Tap the steps below in the right order.</Text>
          </View>
        ) : null}
        {chosen.map((stepIndex, position) => {
          const state: TileState = checked ? (stepIndex === position ? 'right' : 'wrong') : undefined;
          return (
            <Tile
              key={stepIndex}
              compact
              label={`${position + 1}. ${exercise.steps[stepIndex]}. Tap to take it out.`}
              selected={!checked}
              state={state}
              disabled={checked}
              onPress={() => set(chosen.filter((index) => index !== stepIndex))}>
              <View style={styles.numbered}>
                <Text style={[styles.number, Tabular, { color: palette.textSecondary }]}>{position + 1}</Text>
                <View style={styles.flex}>
                  <TileText selected={!checked} state={state}>
                    {exercise.steps[stepIndex]}
                  </TileText>
                </View>
              </View>
            </Tile>
          );
        })}
      </View>
      <View style={styles.stack} accessibilityLabel="Steps to place">
        {remaining.map((stepIndex) => (
          <Tile key={stepIndex} compact label={exercise.steps[stepIndex]} disabled={checked} onPress={() => set([...chosen, stepIndex])}>
            <TileText>{exercise.steps[stepIndex]}</TileText>
          </Tile>
        ))}
      </View>
    </View>
  );
}

/**
 * Pairs lock once matched right; a wrong pairing flashes red and is kept in the answer, so
 * one slip marks the exercise as missed, as on the site.
 */
function MatchView({ exercise, answer, checked, onChange }: ViewProps<MatchExercise, Extract<ExerciseAnswer, { kind: 'match' }>>) {
  const leftOrder = useOrder(exercise.id, exercise.pairs.length, 'left');
  const rightOrder = useOrder(exercise.id, exercise.pairs.length, 'right');
  const [picked, setPicked] = useState<{ side: 'left' | 'right'; index: number } | null>(null);
  const [flash, setFlash] = useState<{ left: number; right: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    <View style={[styles.stack, styles.flex]} accessibilityLabel={side === 'left' ? 'Terms' : 'Meanings'}>
      {order.map((index) => {
        const text = exercise.pairs[index][side === 'left' ? 0 : 1];
        const isMatched = matched.has(index);
        const isPicked = picked?.side === side && picked.index === index;
        const isFlash = !!flash && (side === 'left' ? flash.left : flash.right) === index;
        const state: TileState = isMatched ? 'right' : isFlash ? 'wrong' : undefined;
        return (
          <Tile
            key={index}
            compact
            label={isMatched ? `${text}, matched` : text}
            selected={isPicked}
            state={state}
            disabled={checked || isMatched}
            onPress={() => tap(side, index)}
            style={styles.matchTile}>
            <TileText selected={isPicked} state={state}>
              {text}
            </TileText>
          </Tile>
        );
      })}
    </View>
  );

  return (
    <View style={styles.row}>
      {column('left', leftOrder)}
      {column('right', rightOrder)}
    </View>
  );
}

function ClassifyView({ exercise, answer, checked, onChange }: ViewProps<ClassifyExercise, Extract<ExerciseAnswer, { kind: 'classify' }>>) {
  const palette = usePalette();
  const order = useOrder(exercise.id, exercise.items.length);
  const buckets = answer?.buckets ?? exercise.items.map(() => -1);
  const set = (itemIndex: number, bucket: number) => {
    const next = [...buckets];
    next[itemIndex] = next[itemIndex] === bucket ? -1 : bucket;
    onChange(next.every((value) => value === -1) ? null : { kind: 'classify', buckets: next });
  };
  return (
    <View style={styles.stack}>
      {order.map((itemIndex) => {
        const item = exercise.items[itemIndex];
        const chosen = buckets[itemIndex];
        return (
          <View key={itemIndex} style={[styles.classify, { borderColor: palette.hair }]}>
            <Text style={[styles.classifyItem, { color: palette.text }]}>{item.text}</Text>
            <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={item.text}>
              {[0, 1].map((bucket) => {
                const pickedHere = chosen === bucket;
                const state = verdict(checked, bucket === item.bucket, pickedHere);
                return (
                  <Tile
                    key={bucket}
                    compact
                    role="radio"
                    label={`${item.text}: ${exercise.buckets[bucket]}`}
                    selected={pickedHere}
                    state={state}
                    disabled={checked}
                    onPress={() => set(itemIndex, bucket)}
                    style={styles.half}>
                    <View style={styles.bucket}>
                      {pickedHere || state === 'right' ? (
                        <SymbolView
                          name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                          size={14}
                          tintColor={state === 'wrong' ? palette.danger : state === 'right' ? palette.success : palette.tint}
                        />
                      ) : null}
                      <TileText selected={pickedHere} state={state}>
                        {exercise.buckets[bucket]}
                      </TileText>
                    </View>
                  </Tile>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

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
  const typed = <A extends ExerciseAnswer>(kind: A['kind']): A | null => (answer && answer.kind === kind ? (answer as A) : null);
  const common = { checked, onChange: onChange as never };
  switch (exercise.kind) {
    case 'choice':
      return <ChoiceView exercise={exercise} answer={typed('choice')} {...common} />;
    case 'truefalse':
      return <TrueFalseView exercise={exercise} answer={typed('truefalse')} {...common} />;
    case 'fill':
      return <FillView exercise={exercise} answer={typed('fill')} {...common} />;
    case 'numeric':
      return <NumericView exercise={exercise} answer={typed('numeric')} correct={correct} onSubmit={onSubmit} {...common} />;
    case 'order':
      return <OrderView exercise={exercise} answer={typed('order')} {...common} />;
    case 'match':
      return <MatchView exercise={exercise} answer={typed('match')} {...common} />;
    case 'classify':
      return <ClassifyView exercise={exercise} answer={typed('classify')} {...common} />;
  }
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stack: { gap: Spacing.two },
  stackLoose: { gap: Spacing.five },
  row: { flexDirection: 'row', gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  half: { flex: 1 },
  centred: { alignItems: 'center', paddingVertical: Spacing.two },
  tile: {
    minHeight: 48,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.four,
    paddingVertical: 14,
    justifyContent: 'center',
  },
  tileCompact: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 10 },
  tileText: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  numbered: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  number: { width: 16, fontSize: 14, lineHeight: 22 },
  sentence: { fontSize: 22, lineHeight: 36, fontWeight: '600', letterSpacing: -0.3, marginBottom: Spacing.four },
  numeric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.four,
    minHeight: 60,
  },
  numericInput: { flex: 1, fontSize: 24, fontWeight: '600', paddingVertical: Spacing.three },
  unit: { fontSize: 18 },
  hint: { fontSize: 13, lineHeight: 18 },
  placeholder: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.small,
    paddingHorizontal: 14,
    paddingVertical: Spacing.three,
  },
  matchTile: { minHeight: 56 },
  classify: { gap: Spacing.two, paddingVertical: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
  classifyItem: { fontSize: 15, lineHeight: 21, fontWeight: '500' },
  bucket: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
