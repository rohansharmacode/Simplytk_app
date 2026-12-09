import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MotionBoard } from '@/components/drills/motion-board';
import { RunSection, RunShell, RunStatus, type Run } from '@/components/drills/motion-shell';
import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  countdownClock,
  isOptimalSolve,
  MOTION_EXAMPLE,
  MOTION_EXAMPLE_NOTE,
  MOTION_REVEAL_MS,
  motionSummary,
  movesLabel,
  replaySolution,
  replayStatus,
  reviewSummary,
  solutionMoves,
} from '@/lib/drills/motion';
import {
  applyMove,
  describeMove,
  generateMotionSession,
  isSolved,
  MOTION_DURATION,
  MOTION_MAX_TOKENS,
  MOTION_OPTIMAL_BONUS,
  MOTION_PUZZLE_COUNT,
  MOTION_SOLVE_POINTS,
  moveToken,
  scoreMotionAnswer,
  startPositions,
  TOKEN_SEPARATOR,
  type MotionMove,
  type MotionPuzzle,
  type Positions,
} from '@/lib/drills/site/motion-puzzle';
import { hapticCorrect } from '@/lib/haptics';

/** The board's side: the screen's width less its margins, capped for tablets. */
function useBoardSize(): number {
  const { width } = useWindowDimensions();
  return Math.floor(Math.min(width - Spacing.four * 2, 420));
}

export function MotionDrill() {
  return (
    <RunShell
      slug="motion"
      intro={`Slide the ball onto the exit. ${MOTION_SOLVE_POINTS} points a puzzle, ${MOTION_OPTIMAL_BONUS} more in the fewest moves. No reset; a skip is final.`}
      rules={[
        `${MOTION_DURATION / 60} minutes, up to ${MOTION_PUZZLE_COUNT} puzzles, all the same kind of hard.`,
        'One slide of one piece is a move, however far. Tap a piece, then a dot, or drag it.',
        'The fewest moves is not shown until the end, so plan the route first.',
      ]}
      resultLabel="Points"
      example={<Example />}>
      {(run) => <MotionRun run={run} />}
    </RunShell>
  );
}

function Example() {
  const palette = usePalette();
  return (
    <View style={[styles.example, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <MotionBoard
        puzzle={MOTION_EXAMPLE}
        positions={startPositions(MOTION_EXAMPLE)}
        size={132}
        onMove={null}
        label="Example puzzle"
      />
      <Text style={[styles.note, styles.flex, { color: palette.textSecondary }]}>{MOTION_EXAMPLE_NOTE}</Text>
    </View>
  );
}

type ReviewItem = { puzzle: MotionPuzzle; moves: number | null };

type Tally = { score: number; solved: number; optimal: number; skipped: number };

function MotionRun({ run }: { run: Run }) {
  const palette = usePalette();
  const size = useBoardSize();
  const [puzzles] = useState(() => generateMotionSession(Math.random));
  const [index, setIndex] = useState(0);
  const puzzle = puzzles[index];
  const [positions, setPositions] = useState<Positions>(() => (puzzle ? startPositions(puzzle) : []));
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [tally, setTally] = useState<Tally>({ score: 0, solved: 0, optimal: 0, skipped: 0 });
  const [remaining, setRemaining] = useState(MOTION_DURATION);

  // What the handlers need between renders: the move log, the board, and the review so far.
  const game = useRef({
    index: 0,
    positions: puzzle ? startPositions(puzzle) : ([] as Positions),
    tokens: [] as string[],
    settled: false,
    tally: { score: 0, solved: 0, optimal: 0, skipped: 0 } as Tally,
    review: [] as ReviewItem[],
    over: false,
  });
  const [endsAt] = useState(() => Date.now() + MOTION_DURATION * 1000);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);

  const end = () => {
    const g = game.current;
    if (g.over) return;
    g.over = true;
    if (advance.current) clearTimeout(advance.current);
    run.finish({
      value: g.tally.score,
      detail: motionSummary(g.tally.solved, g.tally.optimal, g.tally.skipped),
      extra: g.review.length ? <Review items={g.review} /> : undefined,
    });
  };
  const timeUp = useEffectEvent(end);

  useEffect(() => {
    const timer = setInterval(() => {
      const left = (endsAt - Date.now()) / 1000;
      setRemaining(left);
      if (left <= 0) {
        clearInterval(timer);
        timeUp();
      }
    }, 250);
    return () => {
      clearInterval(timer);
      if (advance.current) clearTimeout(advance.current);
    };
  }, [endsAt]);

  // An empty bank (it never is) ends the run at once rather than showing nothing.
  useEffect(() => {
    if (!puzzles.length) timeUp();
  }, [puzzles]);

  const serveNext = () => {
    const g = game.current;
    if (g.over) return;
    g.index += 1;
    g.tokens = [];
    g.settled = false;
    const next = puzzles[g.index];
    if (!next) {
      end();
      return;
    }
    g.positions = startPositions(next);
    setIndex(g.index);
    setPositions(g.positions);
    setMoves(0);
    setSelected(null);
  };

  const move = (played: MotionMove): boolean => {
    const g = game.current;
    const current = puzzles[g.index];
    // A move after time is up but before the next clock tick does not count.
    if (!current || g.settled || g.over || Date.now() >= endsAt) return false;
    if (g.tokens.length >= MOTION_MAX_TOKENS) return false;
    const next = applyMove(current, g.positions, played);
    if (!next) return false;
    g.tokens.push(moveToken(played));
    g.positions = next;
    setPositions(next);
    setMoves(g.tokens.length);
    setSelected(null);
    if (!isSolved(current, next)) return true;

    // Solved: scored with the site's own function, then the board holds for a moment.
    g.settled = true;
    const earned = scoreMotionAnswer(current, g.tokens.join(TOKEN_SEPARATOR));
    const optimal = isOptimalSolve(earned);
    g.tally = {
      ...g.tally,
      score: g.tally.score + earned,
      solved: g.tally.solved + 1,
      optimal: g.tally.optimal + (optimal ? 1 : 0),
    };
    if (!optimal) g.review = [...g.review, { puzzle: current, moves: g.tokens.length }];
    setTally(g.tally);
    hapticCorrect();
    advance.current = setTimeout(serveNext, MOTION_REVEAL_MS);
    return true;
  };

  const skip = () => {
    const g = game.current;
    const current = puzzles[g.index];
    // A second tap before the next puzzle has drawn must not skip that one unseen.
    if (!current || g.settled || g.over || g.index !== index || Date.now() >= endsAt) return;
    g.tally = { ...g.tally, skipped: g.tally.skipped + 1 };
    g.review = [...g.review, { puzzle: current, moves: null }];
    setTally(g.tally);
    serveNext();
  };

  if (!puzzle) return null;
  const solved = isSolved(puzzle, positions);

  return (
    <View style={styles.flex}>
      <RunStatus
        label={`${index + 1} / ${puzzles.length} · ${tally.score} pts`}
        value={countdownClock(remaining)}
        valueLabel="Time left"
        fraction={remaining / MOTION_DURATION}
      />
      <View style={styles.play}>
        <Text style={[styles.moves, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
          {solved
            ? `Solved in ${movesLabel(moves)}.`
            : moves >= MOTION_MAX_TOKENS
              ? 'Move limit reached. Skip it.'
              : movesLabel(moves)}
        </Text>
        <MotionBoard
          key={index}
          puzzle={puzzle}
          positions={positions}
          size={size}
          onMove={solved ? null : move}
          selected={selected}
          onSelect={setSelected}
          label={`Puzzle ${index + 1}`}
        />
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: solved }}
            disabled={solved}
            onPress={skip}
            hitSlop={8}
            style={({ pressed }) => [
              styles.skip,
              { opacity: solved ? 0.5 : 1 },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <Text style={[styles.skipLabel, { color: palette.tint }]}>Skip</Text>
          </Pressable>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {tally.solved} solved · {tally.skipped} skipped
          </Text>
        </View>
      </View>
    </View>
  );
}

function Review({ items }: { items: ReviewItem[] }) {
  return (
    <RunSection title="Worth another look" note="Replay with no clock, or reveal the solution.">
      {items.map((item, index) => (
        <ReviewReplay key={index} puzzle={item.puzzle} index={index} usedMoves={item.moves} />
      ))}
    </RunSection>
  );
}

/**
 * One skipped or long-way puzzle from the run, playable again with no clock, with a start
 * over, then its shortest solution one move at a time. Nothing here is scored.
 */
function ReviewReplay({ puzzle, index, usedMoves }: { puzzle: MotionPuzzle; index: number; usedMoves: number | null }) {
  const palette = usePalette();
  const size = useBoardSize() - Spacing.four * 2;
  const [mode, setMode] = useState<'idle' | 'play' | 'reveal'>('idle');
  const [positions, setPositions] = useState<Positions>(() => startPositions(puzzle));
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [step, setStep] = useState(0);
  const solution = useMemo(() => solutionMoves(puzzle), [puzzle]);
  const solved = isSolved(puzzle, positions);

  const tryAgain = () => {
    setMode('play');
    setPositions(startPositions(puzzle));
    setMoves(0);
    setSelected(null);
  };
  const showStep = (count: number) => {
    const shown = replaySolution(puzzle, solution, count);
    setPositions(shown.positions);
    setStep(shown.applied);
  };
  const reveal = () => {
    setMode('reveal');
    setSelected(null);
    showStep(0);
  };
  const play = (played: MotionMove): boolean => {
    if (mode !== 'play' || solved) return false;
    const next = applyMove(puzzle, positions, played);
    if (!next) return false;
    setPositions(next);
    setMoves((count) => count + 1);
    return true;
  };

  const status =
    mode === 'play'
      ? replayStatus(puzzle, moves, solved)
      : mode === 'reveal'
        ? step === 0
          ? 'The starting layout. Step through the solution with Next move.'
          : `Move ${step} of ${solution.length}: ${describeMove(puzzle, solution[step - 1])}`
        : null;

  return (
    <View style={[styles.reviewCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={mode === 'idle' ? styles.reviewRow : styles.reviewColumn}>
        <MotionBoard
          puzzle={puzzle}
          positions={positions}
          size={mode === 'idle' ? 112 : size}
          onMove={mode === 'play' && !solved ? play : null}
          selected={selected}
          onSelect={setSelected}
          drag={false}
          label={`Review puzzle ${index + 1}`}
        />
        <View style={[styles.reviewText, mode === 'idle' && styles.flex]}>
          <Text style={[styles.body, { color: palette.text }]}>{reviewSummary(puzzle, usedMoves)}</Text>
          {status ? (
            <Text style={[styles.note, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
              {status}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.reviewActions}>
        {mode === 'play' ? (
          <TextButton label="Start over" onPress={tryAgain} disabled={moves === 0} />
        ) : (
          <Button label={mode === 'idle' ? 'Try it yourself' : 'Try it again'} onPress={tryAgain} variant="secondary" />
        )}
        {mode === 'reveal' ? (
          <>
            <Button label="Next move" onPress={() => showStep(step + 1)} disabled={step >= solution.length} />
            <TextButton label="Back" onPress={() => showStep(step - 1)} disabled={step === 0} />
          </>
        ) : (
          <TextButton label="Reveal solution" onPress={reveal} />
        )}
      </View>
      {mode === 'reveal' ? (
        <View style={styles.steps}>
          {solution.map((played, at) => (
            <Text
              key={at}
              style={[
                styles.note,
                { color: at <= step - 1 ? palette.text : palette.textSecondary },
                at === step && styles.current,
              ]}>
              {at + 1}. {describeMove(puzzle, played)}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function TextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.textButton,
        { opacity: disabled ? 0.5 : 1 },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.skipLabel, { color: palette.tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  example: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
    padding: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  play: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  moves: {
    fontSize: 15,
    textAlign: 'center',
    ...Tabular,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skip: {
    minHeight: 44,
    minWidth: 64,
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
    ...Tabular,
  },
  current: {
    fontWeight: '700',
  },
  reviewCard: {
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  reviewColumn: {
    gap: Spacing.three,
  },
  reviewText: {
    gap: Spacing.one,
  },
  reviewActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three,
  },
  textButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  steps: {
    gap: Spacing.one,
  },
});
