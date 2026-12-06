import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnswerTile } from '@/components/drills/answer-tile';
import { DrillShell } from '@/components/drills/drill-shell';
import { Text } from '@/components/text';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  MAX_SWITCH_LEVEL,
  SWITCH_DURATION,
  SWITCH_START_LEVEL,
  generateSwitchSession,
  nextSwitchLevel,
  operatorToString,
  puzzleAt,
  symbolName,
  tallySwitchScore,
  type Operator,
} from '@/lib/drills/switch';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/** How long a picked answer stays on screen before the next puzzle, as on the site. */
const REVEAL_MS = 550;

type Stats = { solved: number; missed: number; level: number };

export function SwitchDrill() {
  const statsRef = useRef<Stats>({ solved: 0, missed: 0, level: SWITCH_START_LEVEL });
  return (
    <DrillShell
      slug="switch"
      intro="Work out which operator rearranged the row, against a clock."
      rules={[
        'Six minutes. Name the operator that rearranged the row. Each digit is where a symbol came from: if the bottom row starts with the symbol that was second on top, the operator starts with a 2.',
        'Right is +1, wrong is -1, no cap. The score never drops below 0.',
        `${MAX_SWITCH_LEVEL} levels. Right moves you up, wrong moves you down. Every level pays the same point.`,
        'Later levels chain two operators and hide the middle row.',
      ]}
      durations={[SWITCH_DURATION]}
      defaultDuration={SWITCH_DURATION}
      summary={() => {
        const { solved, missed, level } = statsRef.current;
        const line = `${solved} right, ${missed} wrong, ended on level ${level}`;
        return level >= 5 ? `${line}. You reached the two operator puzzles. Most runs stop there.` : line;
      }}>
      {(run) => <Board run={run} statsRef={statsRef} />}
    </DrillShell>
  );
}

function Board({
  run,
  statsRef,
}: {
  run: { addPoint: () => void; losePoint: () => void };
  statsRef: { current: Stats };
}) {
  const palette = usePalette();
  // The whole run's puzzles, one bank per level, walked by the ladder as the site does.
  const [bank] = useState(() => generateSwitchSession());
  // Puzzles served per level, the first one already on screen, and the running score.
  const usedRef = useRef<number[]>(bank.map((_, i) => (i === SWITCH_START_LEVEL - 1 ? 1 : 0)));
  const scoreRef = useRef(0);
  const [level, setLevel] = useState(SWITCH_START_LEVEL);
  const [puzzle, setPuzzle] = useState(() => puzzleAt(bank, SWITCH_START_LEVEL, 0)!);
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    statsRef.current = { solved: 0, missed: 0, level: SWITCH_START_LEVEL };
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [statsRef]);

  const answer = operatorToString(puzzle.answer);

  const pick = (option: Operator) => {
    if (picked !== null) return;
    const chosen = operatorToString(option);
    const correct = chosen === answer;
    const next = tallySwitchScore(scoreRef.current, correct);
    // The shell counts right minus wrong; a point is only taken back while there is one.
    if (next > scoreRef.current) run.addPoint();
    else if (next < scoreRef.current) run.losePoint();
    scoreRef.current = next;
    if (correct) hapticCorrect();
    else hapticWrong();
    const nextLevel = nextSwitchLevel(level, correct);
    statsRef.current = {
      solved: statsRef.current.solved + (correct ? 1 : 0),
      missed: statsRef.current.missed + (correct ? 0 : 1),
      level: nextLevel,
    };
    setPicked(chosen);
    timer.current = setTimeout(() => {
      const used = usedRef.current[nextLevel - 1];
      usedRef.current[nextLevel - 1] = used + 1;
      setLevel(nextLevel);
      setPuzzle(puzzleAt(bank, nextLevel, used)!);
      setPicked(null);
    }, REVEAL_MS);
  };

  const middleHidden = puzzle.given !== null;

  return (
    <View style={styles.container}>
      <Text style={[styles.level, { color: palette.textSecondary }]} accessibilityLabel="Level">
        {`LEVEL ${level}/${MAX_SWITCH_LEVEL}`}
      </Text>

      <View style={styles.chain}>
        <SymbolRow symbols={puzzle.input} label="Input row" />
        {middleHidden ? (
          <>
            <StageArrow operator={puzzle.missing === 'second' ? puzzle.given : null} />
            <SymbolRow symbols={null} label="Hidden middle row" />
            <StageArrow operator={puzzle.missing === 'second' ? null : puzzle.given} />
          </>
        ) : (
          <StageArrow operator={null} />
        )}
        <SymbolRow symbols={puzzle.output} label="Output row" />
      </View>

      <Text style={[styles.prompt, { color: palette.text }]}>
        {middleHidden ? 'Which operator fills the gap?' : 'Which operator turns top into bottom?'}
      </Text>

      <View style={styles.options}>
        {puzzle.options.map((option) => {
          const value = operatorToString(option);
          const mark = picked === null ? null : value === answer ? 'right' : picked === value ? 'wrong' : null;
          return (
            <AnswerTile
              key={value}
              label={value.split('').join(' ')}
              mark={mark}
              locked={picked !== null}
              onPress={() => pick(option)}>
              <Text style={[styles.code, { color: palette.text }]}>{value}</Text>
            </AnswerTile>
          );
        })}
      </View>
    </View>
  );
}

/** One row of four symbols, or four question marks when it is the row to imagine. */
function SymbolRow({ symbols, label }: { symbols: string[] | null; label: string }) {
  const palette = usePalette();
  const description = symbols
    ? `${label}: ${symbols.map((symbol, i) => `position ${i + 1}, ${symbolName(symbol)}`).join('; ')}`
    : label;
  return (
    <View style={styles.row} accessible accessibilityLabel={description}>
      {(symbols ?? ['?', '?', '?', '?']).map((symbol, index) => (
        <View
          key={index}
          style={[styles.cell, { backgroundColor: symbols ? palette.raised : palette.tintSoft }]}>
          <Text style={[styles.symbol, { color: symbols ? palette.text : palette.tint }]}>{symbol}</Text>
        </View>
      ))}
    </View>
  );
}

/** The arrow between two rows, with the known operator or the gap to fill. */
function StageArrow({ operator }: { operator: Operator | null }) {
  const palette = usePalette();
  return (
    <View
      style={styles.arrow}
      accessible
      accessibilityLabel={operator ? `Operator ${operator.join(' ')}` : 'Missing operator'}>
      <Text style={[styles.arrowGlyph, { color: palette.textSecondary }]}>↓</Text>
      <View style={[styles.badge, { backgroundColor: operator ? palette.raised : palette.tintSoft }]}>
        <Text style={[styles.badgeText, { color: operator ? palette.text : palette.tint }]}>
          {operator ? operatorToString(operator) : '????'}
        </Text>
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
  symbol: {
    fontSize: 26,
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
  badgeText: {
    fontFamily: MonoFont,
    fontSize: 15,
    fontWeight: '600',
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
    fontSize: 20,
    fontWeight: '600',
  },
});
