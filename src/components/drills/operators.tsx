import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnswerTile } from '@/components/drills/answer-tile';
import { DrillShell } from '@/components/drills/drill-shell';
import { Text } from '@/components/text';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  MAX_OPERATOR_LEVEL,
  OPERATOR_DURATION,
  OPERATOR_START_LEVEL,
  cellGlyph,
  cellName,
  decodeRow,
  generateOperatorSession,
  nextOperatorLevel,
  operatorPuzzleAt,
  type OperatorPuzzle,
} from '@/lib/drills/operators';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/** How long a picked answer stays on screen before the next puzzle, as on the site. */
const REVEAL_MS = 650;

const ASK_PROMPT: Record<OperatorPuzzle['ask'], string> = {
  output: 'What comes out of the bottom?',
  operator: 'Which operator fills the gap?',
  input: 'Which row went in at the top?',
};

type Stats = { solved: number; deepest: number };

export function OperatorsDrill() {
  const statsRef = useRef<Stats>({ solved: 0, deepest: 0 });
  return (
    <DrillShell
      slug="operators"
      intro="Supply the missing step in a chain of shape operators."
      rules={[
        'Six minutes. Shapes run through operators. Find the missing part: the output, an operator or the input.',
        `Your score is the deepest of the ${MAX_OPERATOR_LEVEL} levels you solve. Right moves you up, wrong drops a level, and the level you reached is yours to keep.`,
        'The panel is redrawn and the letters reshuffle every question, so there is nothing to memorise.',
      ]}
      durations={[OPERATOR_DURATION]}
      defaultDuration={OPERATOR_DURATION}
      summary={() => {
        const { solved, deepest } = statsRef.current;
        const line = `Deepest level, out of ${MAX_OPERATOR_LEVEL}. ${solved} correct.`;
        return deepest >= 7 ? `${line} You solved one backwards. Most runs never get there.` : line;
      }}>
      {({ addPoint }) => <Board onDeeper={addPoint} statsRef={statsRef} />}
    </DrillShell>
  );
}

function Board({ onDeeper, statsRef }: { onDeeper: () => void; statsRef: { current: Stats } }) {
  const palette = usePalette();
  const [bank] = useState(() => generateOperatorSession());
  // Puzzles served per level, the first one already on screen.
  const usedRef = useRef<number[]>(bank.map((_, i) => (i === OPERATOR_START_LEVEL - 1 ? 1 : 0)));
  const [level, setLevel] = useState(OPERATOR_START_LEVEL);
  const [puzzle, setPuzzle] = useState(() => operatorPuzzleAt(bank, OPERATOR_START_LEVEL, 0)!);
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    statsRef.current = { solved: 0, deepest: 0 };
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [statsRef]);

  const pick = (option: string) => {
    if (picked !== null) return;
    const correct = option === puzzle.answer;
    const { solved, deepest } = statsRef.current;
    if (correct) {
      hapticCorrect();
      // The score is the deepest level solved: the shell's count climbs to match it.
      for (let step = deepest; step < level; step++) onDeeper();
      statsRef.current = { solved: solved + 1, deepest: Math.max(deepest, level) };
    } else {
      hapticWrong();
    }
    const nextLevel = nextOperatorLevel(level, correct);
    setPicked(option);
    timer.current = setTimeout(() => {
      const used = usedRef.current[nextLevel - 1];
      usedRef.current[nextLevel - 1] = used + 1;
      setLevel(nextLevel);
      setPuzzle(operatorPuzzleAt(bank, nextLevel, used)!);
      setPicked(null);
    }, REVEAL_MS);
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.level, { color: palette.textSecondary }]} accessibilityLabel="Level">
        {`LEVEL ${level}/${MAX_OPERATOR_LEVEL}`}
      </Text>

      <View style={[styles.legend, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
        {puzzle.legend.map((entry) => (
          <View key={entry.letter} style={styles.legendRow}>
            <Text style={[styles.letter, { color: palette.text }]}>{entry.letter}</Text>
            <Text style={[styles.legendText, { color: palette.textSecondary }]}>{entry.description}</Text>
          </View>
        ))}
      </View>

      <View style={styles.chain}>
        <ShapeRow encoded={puzzle.input} label={puzzle.input ? 'Input row' : 'Missing input row'} />
        {puzzle.stages.map((stage, index) => (
          <OperatorArrow key={index} letter={stage} />
        ))}
        <ShapeRow encoded={puzzle.output} label={puzzle.output ? 'Output row' : 'Missing output row'} />
      </View>

      <Text style={[styles.prompt, { color: palette.text }]}>{ASK_PROMPT[puzzle.ask]}</Text>

      <View style={styles.options}>
        {puzzle.options.map((option) => {
          const mark =
            picked === null ? null : option === puzzle.answer ? 'right' : picked === option ? 'wrong' : null;
          const isLetter = puzzle.ask === 'operator';
          return (
            <AnswerTile
              key={option}
              label={isLetter ? `Operator ${option}` : decodeRow(option).map(cellName).join(', ')}
              mark={mark}
              locked={picked !== null}
              wide={!isLetter}
              onPress={() => pick(option)}>
              {isLetter ? (
                <Text style={[styles.code, { color: palette.text }]}>{option}</Text>
              ) : (
                decodeRow(option).map((cell, index) => (
                  <Text key={index} style={[styles.shape, { color: palette.text }]}>
                    {cellGlyph(cell)}
                  </Text>
                ))
              )}
            </AnswerTile>
          );
        })}
      </View>
    </View>
  );
}

/** One row of shapes, or four blanks when it is the row to supply. */
function ShapeRow({ encoded, label }: { encoded: string | null; label: string }) {
  const palette = usePalette();
  const cells = encoded ? decodeRow(encoded) : null;
  const description = cells
    ? `${label}: ${cells.map((cell, i) => `position ${i + 1}, ${cellName(cell)}`).join('; ')}`
    : label;
  return (
    <View style={styles.row} accessible accessibilityLabel={description}>
      {(cells ?? [null, null, null, null]).map((cell, index) => (
        <View key={index} style={[styles.cell, { backgroundColor: cell ? palette.raised : palette.tintSoft }]}>
          <Text style={[styles.shape, { color: cell ? palette.text : palette.tint }]}>
            {cell ? cellGlyph(cell) : '?'}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** The arrow between two rows, with an operator's letter or the gap. */
function OperatorArrow({ letter }: { letter: string | null }) {
  const palette = usePalette();
  return (
    <View style={styles.arrow} accessible accessibilityLabel={letter ? `Operator ${letter}` : 'Missing operator'}>
      <Text style={[styles.arrowGlyph, { color: palette.textSecondary }]}>↓</Text>
      <View style={[styles.badge, { backgroundColor: letter ? palette.raised : palette.tintSoft }]}>
        <Text style={[styles.code, { color: letter ? palette.text : palette.tint }]}>{letter ?? '?'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  level: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    ...Tabular,
  },
  legend: {
    padding: Spacing.three,
    gap: Spacing.one,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  legendRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  letter: {
    width: 18,
    fontFamily: MonoFont,
    fontSize: 15,
    fontWeight: '700',
  },
  legendText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  chain: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cell: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
  },
  shape: {
    fontSize: 24,
  },
  arrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  arrowGlyph: {
    fontSize: 18,
  },
  badge: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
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
  code: {
    fontFamily: MonoFont,
    fontSize: 18,
    fontWeight: '700',
  },
});
