import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import { describePeg, PYMETRICS, tapTower, towersMessage, towersReadout, type TowersResult } from '@/lib/drills/pymetrics';
import {
  scoreTowers,
  TOWER_COLOURS,
  TOWER_PEG_CAPACITIES,
  TOWERS_PUZZLES,
  TOWERS_SECONDS,
  type TowerState,
} from '@/lib/drills/site/pymetrics-games';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import {
  Feedback,
  GAME_COLOURS,
  gameStyles,
  Prompt,
  StatusRow,
  wholeSeconds,
  type PymetricsGameProps,
} from './pymetrics-shared';

/** Towers: the Tower of London, six puzzles, three points for the fewest moves. */
export function PymetricsTowers({ session, onDone }: PymetricsGameProps) {
  const palette = usePalette();
  const puzzles = session.towers;
  const [index, setIndex] = useState(0);
  const [board, setBoard] = useState<TowerState>(puzzles[0].start);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [points, setPoints] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [settled, setSettled] = useState(false);
  const results = useRef<TowersResult[]>([]);
  const startedAt = useRef(0);
  const firstMoveMs = useRef<number | null>(null);
  const puzzle = puzzles[index];

  const settle = (solved: boolean, used: number) => {
    if (settled) return;
    const earned = scoreTowers(used, puzzle.optimal, solved);
    results.current.push({
      solved,
      optimal: solved && used <= puzzle.optimal,
      firstMoveMs: firstMoveMs.current,
    });
    setPoints((total) => total + earned);
    setSelected(null);
    setMessage(towersMessage(solved, used, puzzle.optimal, earned));
    setSettled(true);
    if (solved) hapticCorrect();
  };

  const left = useCountdown({ ms: TOWERS_SECONDS * 1000, active: !settled, resetKey: index }, () => settle(false, moves));

  useEffect(() => {
    startedAt.current = Date.now();
    firstMoveMs.current = null;
  }, [index]);

  // The solved or timed out board stays a moment, then the next puzzle or the readout.
  const next = useEffectEvent(() => {
    if (index + 1 >= puzzles.length) {
      onDone(points, towersReadout(results.current, puzzles.length));
      return;
    }
    setIndex(index + 1);
    setBoard(puzzles[index + 1].start);
    setMoves(0);
    setMessage(null);
    setSettled(false);
  });
  useEffect(() => {
    if (!settled) return;
    const timer = setTimeout(next, PYMETRICS.revealMs);
    return () => clearTimeout(timer);
  }, [settled]);

  const onPeg = (peg: number) => {
    if (settled) return;
    const tap = tapTower(board, selected, peg, puzzle.target);
    if (tap.kind === 'select') {
      setSelected(tap.peg);
      setMessage(null);
    } else if (tap.kind === 'deselect') {
      setSelected(null);
    } else if (tap.kind === 'refused') {
      hapticWrong();
      setMessage(tap.message);
    } else {
      if (firstMoveMs.current == null) firstMoveMs.current = Date.now() - startedAt.current;
      const used = moves + 1;
      setMoves(used);
      setBoard(tap.state);
      setSelected(null);
      setMessage(null);
      if (tap.solved) settle(true, used);
    }
  };

  return (
    <View style={gameStyles.game}>
      <Prompt>Match the target in as few moves as you can. Pegs hold 5, 3 and 2.</Prompt>
      <View style={[styles.target, { backgroundColor: palette.tintSoft }]}>
        <Text style={[gameStyles.label, { color: palette.textSecondary }]}>TARGET</Text>
        <TowerBoard state={puzzle.target} compact label="Target arrangement" />
      </View>
      <TowerBoard state={board} selected={selected} onPeg={onPeg} label="Your board" />
      <StatusRow
        left={`${index + 1}/${TOWERS_PUZZLES} · ${moves} of ${puzzle.optimal} moves · ${points} points`}
        clock={wholeSeconds(left)}
      />
      <Feedback
        text={
          message ??
          (selected !== null ? `Holding the top disc of peg ${selected + 1}.` : 'Tap a peg to lift its top disc.')
        }
      />
    </View>
  );
}

/**
 * Three pegs and their discs. Each peg is a button that lifts or drops the top disc when
 * `onPeg` is given; otherwise it's a picture, which is how the target shows.
 */
function TowerBoard({
  state,
  selected = null,
  onPeg,
  compact = false,
  label,
}: {
  state: TowerState;
  selected?: number | null;
  onPeg?: (peg: number) => void;
  compact?: boolean;
  label: string;
}) {
  const palette = usePalette();
  const discHeight = compact ? 12 : 22;
  const discGap = compact ? 3 : 4;
  return (
    <View accessibilityLabel={label} style={styles.board}>
      {state.map((peg, index) => {
        const capacity = TOWER_PEG_CAPACITIES[index];
        const isSelected = selected === index;
        const stack = (
          <>
            <View style={[styles.stack, { height: capacity * (discHeight + discGap) + discGap * 2, gap: discGap }]}>
              <View style={[styles.rod, { backgroundColor: palette.border }]} />
              {peg.map((disc, position) => (
                <View
                  key={disc}
                  style={[
                    styles.disc,
                    {
                      width: compact ? 36 : 56,
                      height: discHeight,
                      backgroundColor: GAME_COLOURS[TOWER_COLOURS[disc] as keyof typeof GAME_COLOURS],
                    },
                    // The held disc lifts off its peg.
                    isSelected && position === peg.length - 1 && styles.lifted,
                  ]}
                />
              ))}
            </View>
            <View style={[styles.base, { width: compact ? 44 : 68, backgroundColor: palette.faint }]} />
          </>
        );
        if (!onPeg) {
          return (
            <View
              key={index}
              accessible
              accessibilityRole="image"
              accessibilityLabel={`Peg ${index + 1}: ${describePeg(peg, TOWER_COLOURS)}`}
              style={styles.peg}>
              {stack}
            </View>
          );
        }
        return (
          <Pressable
            key={index}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`Peg ${index + 1}, holds ${capacity}: ${describePeg(peg, TOWER_COLOURS)}${
              isSelected ? '. Selected, pick a peg to drop on' : ''
            }`}
            onPress={() => onPeg(index)}
            style={({ pressed }) => [
              styles.peg,
              styles.pegButton,
              isSelected && { backgroundColor: palette.tintSoft },
              pressed && !isSelected && { backgroundColor: palette.muted },
            ]}>
            {stack}
            <Text style={[styles.pegNumber, { color: palette.textSecondary }]}>{index + 1}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  target: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.small,
  },
  board: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  peg: {
    flex: 1,
    maxWidth: 112,
    alignItems: 'center',
  },
  pegButton: {
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
    borderRadius: Radius.small,
  },
  stack: {
    alignSelf: 'stretch',
    flexDirection: 'column-reverse',
    alignItems: 'center',
  },
  rod: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 4,
    borderRadius: 2,
  },
  disc: {
    borderRadius: Radius.pill,
  },
  lifted: {
    transform: [{ translateY: -6 }],
  },
  base: {
    height: 6,
    marginTop: 2,
    borderRadius: 3,
  },
  pegNumber: {
    marginTop: Spacing.one,
    fontSize: 12,
    fontWeight: '600',
  },
});
