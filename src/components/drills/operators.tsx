import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ItemRunShell, RunStatus, type ItemRun } from '@/components/drills/inductive-shell';
import { ShapeArt } from '@/components/drills/inductive-tile';
import { Text } from '@/components/text';
import { MonoFont, Radius, Readable, Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import {
  OPERATORS_REVEAL_MS,
  OPERATOR_ASK_PROMPT,
  answerOperatorsLadder,
  operatorsDetail,
  operatorsNote,
  startOperatorsLadder,
} from '@/lib/drills/operators';
import {
  MAX_OPERATOR_LEVEL,
  OPERATOR_DURATION,
  cellName,
  decodeRow,
  generateOperatorSession,
  type Cell,
  type OperatorPuzzle,
} from '@/lib/drills/site/operators-puzzle';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

export function OperatorsDrill() {
  return (
    <ItemRunShell
      slug="operators"
      intro="Shapes run through operators. Find the missing part."
      rules={[
        `${OPERATOR_DURATION / 60} minutes. The panel says what each operator does to the row.`,
        `Your score is the deepest of ${MAX_OPERATOR_LEVEL} levels solved. Right moves you up a level, wrong drops one.`,
        'Letters reshuffle every question. Later questions hide an operator or the top row.',
      ]}
      example={<Example />}
      resultLabel="Deepest level"
      outOf={MAX_OPERATOR_LEVEL}>
      {(run) => <Board run={run} />}
    </ItemRunShell>
  );
}

/** Where a shape sits in its cell, sized so a circle, a square and a triangle look alike. */
const CELL_SLOTS = {
  circle: { x: 50, y: 50, r: 31 },
  square: { x: 50, y: 50, r: 36 },
  triangle: { x: 50, y: 58, r: 38 },
} as const;

/** One shape of a row: solid or an outline, in the text colour. */
function CellShape({ cell, size }: { cell: Cell; size: number }) {
  const palette = usePalette();
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <ShapeArt
        shape={cell.kind}
        slot={CELL_SLOTS[cell.kind]}
        color={palette.text}
        size={size}
        stroke={cell.fill === 'hollow' ? 10 : 0}
      />
    </View>
  );
}

const ROW_CELL = 52;

/** One row of shapes, or four blanks when this is the row to supply. */
function ShapeRow({ encoded, label }: { encoded: string | null; label: string }) {
  const palette = usePalette();
  const cells = encoded ? decodeRow(encoded) : null;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={cells ? `${label}: ${cells.map(cellName).join(', ')}` : `${label}, the one to find`}>
      {(cells ?? [null, null, null, null]).map((cell, index) => (
        <View
          key={index}
          style={[styles.rowCell, { backgroundColor: cell ? palette.muted : palette.tintSoft }]}>
          {cell ? (
            <CellShape cell={cell} size={ROW_CELL - 12} />
          ) : (
            <Text style={[styles.gap, { color: palette.tint }]}>?</Text>
          )}
        </View>
      ))}
    </View>
  );
}

/** The arrow between two rows, carrying a named operator or the gap. */
function OperatorArrow({ letter }: { letter: string | null }) {
  const palette = usePalette();
  return (
    <View
      style={styles.arrow}
      accessible
      accessibilityLabel={letter ? `Then operator ${letter}` : 'Then the missing operator'}>
      <Text style={[styles.arrowGlyph, { color: palette.textSecondary }]}>↓</Text>
      <View style={[styles.letterChip, { backgroundColor: letter ? palette.muted : palette.tintSoft }]}>
        <Text style={[styles.letter, { color: letter ? palette.text : palette.tint }]}>{letter ?? '?'}</Text>
      </View>
    </View>
  );
}

function Example() {
  const palette = usePalette();
  return (
    <View style={[styles.example, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.exampleCaption, { color: palette.textSecondary }]}>EXAMPLE</Text>
      <Text style={[styles.legendText, { color: palette.textSecondary }]}>
        <Text style={[styles.legendLetter, { color: palette.text }]}>B </Text>
        reverses the order of the shapes.
      </Text>
      <View style={styles.flow}>
        <ShapeRow encoded="cs-sh-ts-ch" label="Example input row" />
        <OperatorArrow letter="B" />
        <ShapeRow encoded="ch-ts-sh-cs" label="Example output row" />
      </View>
    </View>
  );
}

function Board({ run }: { run: ItemRun }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const [bank] = useState(() => generateOperatorSession());
  const [{ ladder, puzzle }, setState] = useState(() => startOperatorsLadder(bank));
  const [shownLevel, setShownLevel] = useState(ladder.level);
  const [picked, setPicked] = useState<string | null>(null);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finished = useRef(false);
  // Set on a pick and cleared with the next puzzle, so a double tap can't answer twice.
  const busy = useRef(false);

  const end = () => {
    if (finished.current) return;
    finished.current = true;
    if (advance.current) clearTimeout(advance.current);
    run.finish({ score: ladder.deepest, detail: operatorsDetail(ladder.solved), note: operatorsNote(ladder.deepest) });
  };
  const remaining = Math.ceil(useCountdown({ ms: OPERATOR_DURATION * 1000, stepMs: 1000 }, end) / 1000);

  useEffect(
    () => () => {
      if (advance.current) clearTimeout(advance.current);
    },
    [],
  );

  const pick = (option: string, current: OperatorPuzzle) => {
    if (busy.current || finished.current) return;
    busy.current = true;
    const correct = option === current.answer;
    if (correct) hapticCorrect();
    else hapticWrong();
    const next = answerOperatorsLadder(bank, ladder, correct);
    setPicked(option);
    // The ladder (and the best so far) moves now; the next puzzle waits out the reveal.
    setState((state) => ({ ladder: next.ladder, puzzle: state.puzzle }));
    advance.current = setTimeout(() => {
      advance.current = null;
      setState(next);
      setShownLevel(next.ladder.level);
      setPicked(null);
      busy.current = false;
    }, OPERATORS_REVEAL_MS);
  };

  if (!puzzle) return null;

  return (
    <View style={styles.flex}>
      <RunStatus
        items={[
          { label: 'Level', value: `${shownLevel}/${MAX_OPERATOR_LEVEL}` },
          { label: 'Best', value: String(ladder.deepest) },
        ]}
        remaining={remaining}
        total={OPERATOR_DURATION}
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Spacing.six + insets.bottom }, Readable]}>
        <View style={styles.legend} accessibilityLabel="The operators">
          {puzzle.legend.map((entry) => (
            <View key={entry.letter} style={styles.legendRow} accessible accessibilityLabel={`${entry.letter}: ${entry.description}`}>
              <Text style={[styles.legendLetter, { color: palette.text }]}>{entry.letter}</Text>
              <Text style={[styles.legendText, styles.flex, { color: palette.textSecondary }]}>{entry.description}</Text>
            </View>
          ))}
        </View>

        <View style={styles.flow}>
          <ShapeRow encoded={puzzle.input} label="Input row" />
          {puzzle.stages.map((stage, index) => (
            <OperatorArrow key={index} letter={stage} />
          ))}
          <ShapeRow encoded={puzzle.output} label="Output row" />
        </View>

        <Text style={[styles.prompt, { color: palette.text }]}>{OPERATOR_ASK_PROMPT[puzzle.ask]}</Text>

        <View style={styles.options}>
          {puzzle.options.map((option) => {
            const isPicked = picked === option;
            const showRight = picked !== null && option === puzzle.answer;
            const tone = showRight
              ? { backgroundColor: palette.successSoft, borderColor: palette.success }
              : isPicked
                ? { backgroundColor: palette.dangerSoft, borderColor: palette.danger }
                : { backgroundColor: palette.surface, borderColor: palette.border };
            const letter = puzzle.ask === 'operator';
            const label = letter ? `Operator ${option}` : decodeRow(option).map(cellName).join(', ');
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ disabled: picked !== null, selected: isPicked }}
                disabled={picked !== null}
                onPress={() => pick(option, puzzle)}
                style={({ pressed }) => [
                  styles.option,
                  letter ? styles.letterOption : styles.rowOption,
                  tone,
                  pressed && styles.pressed,
                ]}>
                {letter ? (
                  <Text style={[styles.optionLetter, { color: palette.text }]}>{option}</Text>
                ) : (
                  decodeRow(option).map((cell, index) => <CellShape key={index} cell={cell} size={26} />)
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  legend: {
    gap: Spacing.one,
  },
  legendRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  legendLetter: {
    width: 18,
    fontFamily: MonoFont,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  legendText: {
    fontSize: 14,
    lineHeight: 20,
  },
  flow: {
    alignItems: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  rowCell: {
    width: ROW_CELL,
    height: ROW_CELL,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gap: {
    fontSize: 20,
    fontWeight: '700',
  },
  arrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.one,
    paddingLeft: Spacing.two,
  },
  arrowGlyph: {
    fontSize: 18,
  },
  letterChip: {
    minWidth: 32,
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: 8,
    alignItems: 'center',
  },
  letter: {
    fontFamily: MonoFont,
    fontSize: 15,
    fontWeight: '700',
  },
  prompt: {
    fontSize: 16,
    fontWeight: '600',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  option: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
    borderWidth: 1.5,
  },
  letterOption: {
    width: 60,
  },
  rowOption: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: Spacing.three,
  },
  optionLetter: {
    fontFamily: MonoFont,
    fontSize: 20,
    fontWeight: '700',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  example: {
    marginTop: Spacing.two,
    padding: Spacing.four,
    gap: Spacing.two,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  exampleCaption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
});
