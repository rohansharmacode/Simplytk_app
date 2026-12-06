import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ReviewCard, ReviewHeading, RunShell, RunStatus, SkipRow, formatClock, useCountdown, useTally, type RunResult } from '@/components/drills/run-shell';
import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { corridorsFor, pieceColour, solutionMoves, solutionStep } from '@/lib/drills/motion-board';
import {
  applyMove,
  describeMove,
  describePiece,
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
} from '@/lib/drills/motion-puzzle';
import { hapticCorrect } from '@/lib/haptics';

/** How long the solved board stays on screen before the next puzzle, as on the site. */
const REVEAL_MS = 700;

/** The site's example: block down, then ball right. */
const EXAMPLE_PUZZLE: MotionPuzzle = {
  size: 6,
  walls: [{ row: 2, col: 0 }],
  target: { row: 0, col: 5 },
  pieces: [
    { kind: 'ball', row: 0, col: 0, height: 1, width: 1 },
    { kind: 'block', row: 0, col: 2, height: 2, width: 1 },
  ],
  optimal: 2,
  solution: ['1D1', '0R5'],
};

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const movesWord = (n: number) => `${n} ${n === 1 ? 'move' : 'moves'}`;

type Reviewed = { puzzle: MotionPuzzle; moves: number | null };

export function MotionDrill() {
  const palette = usePalette();
  return (
    <RunShell
      slug="motion"
      intro={`Slide the ball onto the exit. ${MOTION_SOLVE_POINTS} points a puzzle, ${MOTION_OPTIMAL_BONUS} more in the fewest moves. Six minutes.`}
      rules={[
        'One slide of one piece is a move, however far.',
        'Tap a piece, then the square it should slide to. Tap it again to put it down.',
        'No reset, and a skip is final. Plan the route first.',
      ]}
      example={
        <>
          <MotionBoard
            puzzle={EXAMPLE_PUZZLE}
            positions={startPositions(EXAMPLE_PUZZLE)}
            onMove={null}
            small
            label="Example puzzle"
          />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            Block down, then ball right: two moves, the fewest, for {MOTION_SOLVE_POINTS + MOTION_OPTIMAL_BONUS} points.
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
  const [puzzles] = useState(() => generateMotionSession());
  const [index, setIndex] = useState(0);
  const puzzle = puzzles[index];
  const [positions, setPositions] = useState<Positions>(() => (puzzles[0] ? startPositions(puzzles[0]) : []));
  const [selected, setSelected] = useState<number | null>(null);
  const tokens = useRef<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [tally, tallyRef, updateTally] = useTally({ score: 0, solved: 0, optimal: 0, skipped: 0, reviewed: [] as Reviewed[] });
  const over = useRef(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const end = () => {
    if (over.current) return;
    over.current = true;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const { score, solved, optimal, skipped, reviewed } = tallyRef.current;
    onFinish({
      value: score,
      detail: `${solved} solved · ${optimal} in the fewest moves · ${skipped} skipped`,
      review: reviewed.length > 0 ? <Review reviewed={reviewed} /> : undefined,
    });
  };
  const left = useCountdown(MOTION_DURATION, end);
  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
  }, []);

  const serveNext = () => {
    const next = index + 1;
    tokens.current = [];
    setMoves(0);
    setSelected(null);
    if (!puzzles[next]) {
      end();
      return;
    }
    setIndex(next);
    setPositions(startPositions(puzzles[next]));
  };

  if (!puzzle) return null;
  const solved = isSolved(puzzle, positions);

  const move = (played: MotionMove) => {
    if (solved || over.current || tokens.current.length >= MOTION_MAX_TOKENS) return;
    const next = applyMove(puzzle, positions, played);
    if (!next) return;
    tokens.current.push(moveToken(played));
    setMoves(tokens.current.length);
    setPositions(next);
    setSelected(null);
    if (!isSolved(puzzle, next)) return;
    const earned = scoreMotionAnswer(puzzle, tokens.current.join(TOKEN_SEPARATOR));
    const used = tokens.current.length;
    const best = earned > MOTION_SOLVE_POINTS;
    updateTally((t) => ({
      ...t,
      score: t.score + earned,
      solved: t.solved + 1,
      optimal: t.optimal + (best ? 1 : 0),
      reviewed: best ? t.reviewed : [...t.reviewed, { puzzle, moves: used }],
    }));
    hapticCorrect();
    advanceTimer.current = setTimeout(serveNext, REVEAL_MS);
  };

  const skip = () => {
    if (solved || over.current) return;
    updateTally((t) => ({ ...t, skipped: t.skipped + 1, reviewed: [...t.reviewed, { puzzle, moves: null }] }));
    serveNext();
  };

  return (
    <>
      <RunStatus
        progress={`${index + 1} / ${MOTION_PUZZLE_COUNT} · ${tally.score} pts`}
        clock={formatClock(left)}
      />
      <Text style={[styles.movesLine, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
        {solved
          ? `Solved in ${movesWord(moves)}.`
          : moves >= MOTION_MAX_TOKENS
            ? 'Move limit reached. Skip it.'
            : movesWord(moves)}
      </Text>
      <MotionBoard
        puzzle={puzzle}
        positions={positions}
        onMove={solved ? null : move}
        selected={selected}
        onSelect={setSelected}
        label={`Puzzle ${index + 1}`}
      />
      <SkipRow
        onSkip={skip}
        disabled={solved}
        tally={`${tally.solved} solved · ${tally.skipped} skipped`}
      />
    </>
  );
}

/**
 * The board. Every piece is a button: tap one to pick it up, and each square it can slide to
 * lights up as a button named with the move it makes. Without `onMove` it is a picture.
 */
function MotionBoard({
  puzzle,
  positions,
  onMove,
  selected = null,
  onSelect,
  small = false,
  label,
}: {
  puzzle: MotionPuzzle;
  positions: Positions;
  onMove: ((move: MotionMove) => void) | null;
  selected?: number | null;
  onSelect?: (piece: number | null) => void;
  small?: boolean;
  label: string;
}) {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const side = small ? 160 : Math.min(width - Spacing.four * 2, 380);
  const unit = side / puzzle.size;
  const solved = isSolved(puzzle, positions);
  const corridors = useMemo(
    () => (onMove && selected !== null ? corridorsFor(puzzle, positions, selected) : new Map<string, MotionMove>()),
    [onMove, puzzle, positions, selected],
  );
  const at = (row: number, col: number, height = 1, widthCells = 1) => ({
    left: col * unit,
    top: row * unit,
    width: widthCells * unit,
    height: height * unit,
  });

  return (
    <View
      style={[styles.board, { width: side, height: side, backgroundColor: palette.muted }]}
      accessibilityLabel={label}>
      {Array.from({ length: puzzle.size * puzzle.size }, (_, i) => (
        <View
          key={`grid-${i}`}
          pointerEvents="none"
          style={[
            styles.absolute,
            at(Math.floor(i / puzzle.size), i % puzzle.size),
            { borderColor: palette.border, borderWidth: StyleSheet.hairlineWidth },
          ]}
        />
      ))}
      {puzzle.walls.map((wall) => (
        <View
          key={`wall-${wall.row}-${wall.col}`}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Wall at row ${wall.row + 1}, column ${wall.col + 1}`}
          style={[styles.absolute, at(wall.row, wall.col), { backgroundColor: palette.faint, opacity: 0.6 }]}
        />
      ))}
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Exit at row ${puzzle.target.row + 1}, column ${puzzle.target.col + 1}`}
        style={[styles.absolute, styles.centre, at(puzzle.target.row, puzzle.target.col)]}>
        <View
          style={{
            width: unit * 0.62,
            height: unit * 0.62,
            borderRadius: unit,
            borderWidth: small ? 2 : 3,
            borderColor: solved ? palette.success : palette.text,
            opacity: solved ? 1 : 0.7,
          }}
        />
      </View>
      {puzzle.pieces.map((piece, i) => {
        const cell = positions[i];
        if (!cell) return null;
        const isSelected = selected === i;
        const name = `${capitalise(describePiece(piece))} at row ${cell.row + 1}, column ${cell.col + 1}`;
        const inset = small ? 2 : 3;
        const face = (
          <View
            style={[
              styles.face,
              {
                margin: inset,
                backgroundColor: pieceColour(piece),
                borderRadius: piece.kind === 'ball' ? unit : 6,
                borderWidth: isSelected || (solved && piece.kind === 'ball') ? 2 : 0,
                borderColor: solved && piece.kind === 'ball' ? palette.success : palette.text,
              },
            ]}
          />
        );
        const box = [styles.absolute, at(cell.row, cell.col, piece.height, piece.width)];
        if (!onMove || !onSelect) {
          return (
            <View key={`piece-${i}`} style={box} accessible accessibilityRole="image" accessibilityLabel={name}>
              {face}
            </View>
          );
        }
        return (
          <Pressable
            key={`piece-${i}`}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(isSelected ? null : i)}
            style={({ pressed }) => [box, pressed && { transform: [{ scale: 0.97 }] }]}>
            {face}
          </Pressable>
        );
      })}
      {[...corridors.entries()].map(([k, move]) => {
        const [row, col] = k.split(':').map(Number);
        return (
          <Pressable
            key={`go-${k}`}
            accessibilityRole="button"
            accessibilityLabel={describeMove(puzzle, move)}
            onPress={() => onMove?.(move)}
            style={({ pressed }) => [
              styles.absolute,
              styles.centre,
              at(row, col),
              { backgroundColor: pressed ? palette.tintSoft : 'transparent' },
            ]}>
            <View style={[styles.target, { backgroundColor: palette.tintSoft }]} />
            <View style={[styles.dot, { width: unit * 0.22, height: unit * 0.22, backgroundColor: palette.tint }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** A skipped or long-way puzzle from the run: replay it with no clock, or step through a solution. */
function ReviewReplay({ puzzle, index, usedMoves }: { puzzle: MotionPuzzle; index: number; usedMoves: number | null }) {
  const palette = usePalette();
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
    const shown = solutionStep(puzzle, count);
    setPositions(shown.positions);
    setStep(shown.step);
  };
  const reveal = () => {
    setMode('reveal');
    setSelected(null);
    showStep(0);
  };
  const play = (move: MotionMove) => {
    if (mode !== 'play' || solved) return;
    const next = applyMove(puzzle, positions, move);
    if (!next) return;
    setPositions(next);
    setMoves((count) => count + 1);
    setSelected(null);
  };

  const summary =
    usedMoves === null
      ? `You skipped this one. It can be done in ${puzzle.optimal}.`
      : `You used ${usedMoves}. It can be done in ${puzzle.optimal}.`;
  const status =
    mode === 'play'
      ? solved
        ? moves <= puzzle.optimal
          ? `Solved in ${moves}, the fewest there is.`
          : `Solved in ${moves}. The fewest is ${puzzle.optimal}.`
        : `${movesWord(moves)} so far.`
      : mode === 'reveal'
        ? step === 0
          ? 'The starting layout. Step through the solution with Next move.'
          : `Move ${step} of ${solution.length}: ${describeMove(puzzle, solution[step - 1])}`
        : null;

  return (
    <ReviewCard>
      <Text style={[styles.strong, { color: palette.text }]}>{summary}</Text>
      {status ? (
        <Text style={[styles.note, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
          {status}
        </Text>
      ) : null}
      <MotionBoard
        puzzle={puzzle}
        positions={positions}
        onMove={mode === 'play' && !solved ? play : null}
        selected={selected}
        onSelect={setSelected}
        small={mode === 'idle'}
        label={`Review puzzle ${index + 1}${mode === 'play' ? ', playable' : ''}`}
      />
      <View style={styles.reviewActions}>
        {mode === 'reveal' ? (
          <>
            <View style={styles.flex}>
              <Button label="Next move" onPress={() => showStep(step + 1)} disabled={step >= solution.length} />
            </View>
            <TextAction label="Back" onPress={() => showStep(step - 1)} disabled={step === 0} />
          </>
        ) : mode === 'play' ? (
          <TextAction label="Start over" onPress={tryAgain} disabled={moves === 0} />
        ) : (
          <View style={styles.flex}>
            <Button label="Try it yourself" onPress={tryAgain} />
          </View>
        )}
        {mode === 'reveal' ? (
          <TextAction label="Try it again" onPress={tryAgain} />
        ) : (
          <TextAction label="Reveal solution" onPress={reveal} />
        )}
      </View>
      {mode === 'reveal' ? (
        <View style={styles.solution}>
          {solution.map((move, at) => (
            <Text
              key={at}
              style={[
                styles.note,
                { color: at <= step ? palette.text : palette.textSecondary, fontWeight: at === step ? '600' : '400' },
              ]}>
              {at + 1}. {describeMove(puzzle, move)}
            </Text>
          ))}
        </View>
      ) : null}
    </ReviewCard>
  );
}

function TextAction({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.textAction, { opacity: disabled ? 0.4 : 1 }]}>
      <Text style={[styles.textActionLabel, { color: palette.tint }]}>{label}</Text>
    </Pressable>
  );
}

function Review({ reviewed }: { reviewed: Reviewed[] }) {
  return (
    <>
      <ReviewHeading title="Worth another look" note="Replay with no clock, or reveal the solution." />
      {reviewed.map((entry, index) => (
        <ReviewReplay key={index} puzzle={entry.puzzle} index={index} usedMoves={entry.moves} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  strong: {
    fontSize: 15,
    fontWeight: '600',
  },
  movesLine: {
    fontSize: 14,
    textAlign: 'center',
  },
  board: {
    alignSelf: 'center',
    borderRadius: Radius.small,
    overflow: 'hidden',
  },
  absolute: {
    position: 'absolute',
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  face: {
    flex: 1,
  },
  target: {
    ...StyleSheet.absoluteFill,
  },
  dot: {
    borderRadius: 999,
  },
  reviewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    flexWrap: 'wrap',
  },
  textAction: {
    minHeight: 44,
    justifyContent: 'center',
  },
  textActionLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  solution: {
    gap: 2,
  },
});
