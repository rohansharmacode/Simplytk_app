import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { RunShell, RunStatus, formatClock, useCountdown, useTally, type RunResult } from '@/components/drills/run-shell';
import { VectorArt } from '@/components/drills/vector';
import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { gridGapShapes } from '@/lib/drills/figures';
import {
  generateGridGapPuzzle,
  GRID_GAP_DURATION,
  GRID_GAP_START_LEVEL,
  MAX_GRID_GAP_LEVEL,
  nextGridGapLevel,
  shapeName,
  tallyGridGapScore,
  type GridCell,
  type GridGapPuzzle,
} from '@/lib/drills/grid-gap';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/** How long a pick shows, the right shape lit, before the next grid. */
const REVEAL_MS = 550;

/** The site's example: the gap is read straight off its column. */
const EXAMPLE_CELLS: GridCell[][] = [
  ['triangle', null, 'cross', null],
  [null, null, null, null],
  ['circle', 'triangle', 'star', 'cross'],
  ['cross', null, 'triangle', 'circle'],
];
const EXAMPLE_GAP = { row: 1, col: 2 };

export function GridGapDrill() {
  const palette = usePalette();
  return (
    <RunShell
      slug="grid-gap"
      intro={`No shape repeats in a row or column. Fill the question mark. Six minutes, ${MAX_GRID_GAP_LEVEL} levels.`}
      rules={[
        '+1 right, -1 wrong, never below 0.',
        'Right moves you up a level, wrong moves you down.',
        'Tap a blank square to pencil in working; only the answer counts.',
      ]}
      example={
        <>
          <Grid cells={EXAMPLE_CELLS} gap={EXAMPLE_GAP} compact />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            The third column already has a cross, star and triangle, so the gap is a circle.
          </Text>
        </>
      }
      resultLabel="Points">
      {({ finish }) => <Board onFinish={finish} />}
    </RunShell>
  );
}

function Board({ onFinish }: { onFinish: (result: RunResult) => void }) {
  const palette = usePalette();
  const [level, setLevel] = useState(GRID_GAP_START_LEVEL);
  // Drawn one at a time at the rung the answers reach, from the site's generator.
  const [puzzle, setPuzzle] = useState<GridGapPuzzle>(() => generateGridGapPuzzle(GRID_GAP_START_LEVEL));
  const [picked, setPicked] = useState<string | null>(null);
  const [marks, setMarks] = useState<Record<string, string | undefined>>({});
  const [tally, tallyRef, updateTally] = useTally({ score: 0, solved: 0, missed: 0, level: GRID_GAP_START_LEVEL });
  const over = useRef(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const end = () => {
    if (over.current) return;
    over.current = true;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const { score, solved, missed, level: reached } = tallyRef.current;
    onFinish({
      value: score,
      detail: `${solved} right · ${missed} wrong · level ${reached}${
        reached >= 6 ? '. You reached the five by five grids, where most runs stop.' : ''
      }`,
    });
  };
  const left = useCountdown(GRID_GAP_DURATION, end);
  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
  }, []);

  const mark = (row: number, col: number) => {
    if (picked !== null) return;
    const key = `${row},${col}`;
    setMarks((current) => {
      const now = current[key];
      const at = now ? puzzle.shapes.indexOf(now) : -1;
      const next = at + 1 < puzzle.shapes.length ? puzzle.shapes[at + 1] : undefined;
      return { ...current, [key]: next };
    });
  };

  const pick = (shape: string) => {
    if (picked !== null || over.current) return;
    const correct = shape === puzzle.answer;
    if (correct) hapticCorrect();
    else hapticWrong();
    updateTally((t) => ({
      score: tallyGridGapScore(t.score, correct),
      solved: t.solved + (correct ? 1 : 0),
      missed: t.missed + (correct ? 0 : 1),
      level: nextGridGapLevel(t.level, correct),
    }));
    const nextLevel = tallyRef.current.level;
    setPicked(shape);
    advanceTimer.current = setTimeout(() => {
      if (over.current) return;
      setLevel(nextLevel);
      setPuzzle(generateGridGapPuzzle(nextLevel));
      setPicked(null);
      setMarks({});
    }, REVEAL_MS);
  };

  return (
    <>
      <RunStatus progress={`Level ${level} / ${MAX_GRID_GAP_LEVEL} · ${tally.score} pts`} clock={formatClock(left)} />
      <Grid cells={puzzle.cells} gap={puzzle.gap} marks={marks} onMark={mark} />
      <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
        The shapes in this grid are {puzzle.shapes.map(shapeName).join(', ')}.
      </Text>
      <View style={styles.options} accessibilityLabel="Options">
        {puzzle.shapes.map((shape) => {
          const showRight = picked !== null && shape === puzzle.answer;
          const isPicked = picked === shape;
          return (
            <Pressable
              key={shape}
              accessibilityRole="button"
              accessibilityLabel={shapeName(shape)}
              accessibilityState={{ disabled: picked !== null, selected: isPicked }}
              disabled={picked !== null}
              onPress={() => pick(shape)}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: showRight
                    ? palette.tintSoft
                    : isPicked
                      ? palette.dangerSoft
                      : pressed
                        ? palette.tintSoft
                        : palette.muted,
                  opacity: picked !== null && !showRight && !isPicked ? 0.5 : 1,
                },
                pressed && { transform: [{ scale: 0.97 }] },
              ]}>
              <VectorArt shapes={gridGapShapes(shape)} size={40} />
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

/**
 * The grid: given squares, blanks you can pencil a shape into, and the gap. Tapping a blank
 * cycles it through the grid's shapes and back to blank, as Aon's test lets you do.
 */
function Grid({
  cells,
  gap,
  marks,
  onMark,
  compact = false,
}: {
  cells: readonly (readonly GridCell[])[];
  gap: { row: number; col: number };
  marks?: Readonly<Record<string, string | undefined>>;
  onMark?: (row: number, col: number) => void;
  compact?: boolean;
}) {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const size = cells.length;
  const spacing = Spacing.two;
  const available = compact ? 200 : Math.min(width - Spacing.four * 2, 380);
  const square = Math.floor((available - spacing * (size - 1)) / size);
  const pad = Math.round(square * 0.14);
  return (
    <View style={[styles.grid, { gap: spacing }]} accessibilityLabel={`A ${size} by ${size} grid`}>
      {cells.map((row, r) => (
        <View key={r} style={[styles.gridRow, { gap: spacing }]}>
          {row.map((cell, c) => {
            const place = `Row ${r + 1}, column ${c + 1}`;
            const box = { width: square, height: square, padding: pad };
            if (r === gap.row && c === gap.col) {
              return (
                <View
                  key={c}
                  style={[styles.square, box, { backgroundColor: palette.tintSoft }]}
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={`${place}, the question mark`}>
                  <Text style={[styles.question, { color: palette.tint, fontSize: square * 0.4 }]}>?</Text>
                </View>
              );
            }
            if (cell !== null) {
              return (
                <View
                  key={c}
                  style={[styles.square, box, { backgroundColor: palette.muted }]}
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={`${place}, ${shapeName(cell)}`}>
                  <VectorArt shapes={gridGapShapes(cell)} size={square - pad * 2} />
                </View>
              );
            }
            const mark = marks?.[`${r},${c}`];
            if (!onMark) {
              return (
                <View
                  key={c}
                  style={[styles.square, box, { backgroundColor: palette.raised, opacity: 0.6 }]}
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={`${place}, blank`}
                />
              );
            }
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={
                  mark
                    ? `${place}, your working says ${shapeName(mark)}. Tap to change it.`
                    : `${place}, blank. Tap to pencil in a shape as working.`
                }
                onPress={() => onMark(r, c)}
                style={[styles.square, box, styles.blank, { borderColor: palette.border }]}>
                {mark ? (
                  <View style={styles.pencil}>
                    <VectorArt shapes={gridGapShapes(mark)} size={square - pad * 2} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  centered: {
    textAlign: 'center',
  },
  grid: {
    alignSelf: 'center',
  },
  gridRow: {
    flexDirection: 'row',
  },
  square: {
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blank: {
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  pencil: {
    opacity: 0.6,
  },
  question: {
    fontWeight: '700',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  option: {
    width: 60,
    height: 60,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
