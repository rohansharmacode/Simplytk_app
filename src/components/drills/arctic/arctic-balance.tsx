import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import { roundPoints, roundsReadout } from '@/lib/drills/arctic-shores-style-tasks';
import {
  ARCTIC_CEILINGS,
  BALANCE_MAX_PER_SHAPE,
  BALANCE_ROUNDS,
  BALANCE_SECONDS,
  BALANCE_SHAPES,
  describePan,
  samePan,
  type PanCounts,
} from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Glyph } from './arctic-shapes';
import {
  EmptyTask,
  Option,
  TaskMessage,
  TaskPrompt,
  TaskStatus,
  useTaskEnd,
  useTimeouts,
  type ArcticTaskProps,
} from './arctic-kit';

const EMPTY: PanCounts = [0, 0, 0];

/** One pan of a scale: its shapes, or a question mark while it is empty. */
function Pan({ counts, empty = false }: { counts: PanCounts; empty?: boolean }) {
  const palette = usePalette();
  return (
    <View style={[styles.pan, { backgroundColor: palette.muted }]}>
      {empty ? (
        <Text style={[styles.question, { color: palette.tint }]}>?</Text>
      ) : (
        BALANCE_SHAPES.flatMap((shape, shapeIndex) =>
          Array.from({ length: counts[shapeIndex] }, (_, i) => (
            <Glyph key={`${shape}-${i}`} kind={shape} size={18} color={palette.text} />
          )),
        )
      )}
    </View>
  );
}

/** Hidden weights: fill the empty pan so the last scale balances. */
export function BalanceTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const rounds = session.balance;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<PanCounts>(EMPTY);
  const [message, setMessage] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const indexRef = useRef(0);
  const correctRef = useRef(0);
  const timedOutRef = useRef(0);
  const lockedRef = useRef(false);

  const finish = () => {
    end(
      roundPoints(correctRef.current, ARCTIC_CEILINGS.balance, BALANCE_ROUNDS),
      roundsReadout(correctRef.current, rounds.length, timedOutRef.current),
    );
  };

  const settle = (pan: PanCounts | null) => {
    if (lockedRef.current || isEnded()) return;
    lockedRef.current = true;
    const at = indexRef.current;
    const answer = rounds[at].answer;
    const right = pan !== null && samePan(pan, answer);
    if (right) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      hapticCorrect();
    } else {
      if (pan === null) timedOutRef.current += 1;
      hapticWrong();
    }
    setMessage(
      right ? 'Balanced.' : `${pan === null ? 'Time. ' : 'Not balanced. '}It needed ${describePan(answer)}.`,
    );
    schedule(() => {
      lockedRef.current = false;
      setChoice(EMPTY);
      setMessage(null);
      if (at + 1 >= rounds.length) {
        finish();
        return;
      }
      indexRef.current = at + 1;
      setIndex(at + 1);
    }, 1200);
  };

  const secondsLeft = Math.ceil(
    useCountdown({ ms: BALANCE_SECONDS * 1000, resetKey: index, active: !ended && rounds.length > 0, stepMs: 1000 }, () => settle(null)) / 1000,
  );

  if (rounds.length === 0) {
    return <EmptyTask onSkip={() => end(0, 'No rounds could be drawn.')} />;
  }

  const round = rounds[Math.min(index, rounds.length - 1)];
  const total = choice[0] + choice[1] + choice[2];
  const setCount = (shapeIndex: number, count: number) =>
    setChoice((current) => {
      const next: PanCounts = [current[0], current[1], current[2]];
      next[shapeIndex] = count;
      return next;
    });

  return (
    <View style={styles.container}>
      <TaskPrompt>Balance the last scale, up to {BALANCE_MAX_PER_SHAPE} of each shape.</TaskPrompt>
      <View style={styles.scales}>
        {round.scales.map((scale, i) => (
          <View
            key={i}
            style={styles.scale}
            accessible
            accessibilityRole="image"
            accessibilityLabel={`Scale ${i + 1}: ${describePan(scale.left)} balances ${describePan(scale.right)}`}>
            <Pan counts={scale.left} />
            <Text style={[styles.equals, { color: palette.text }]}>=</Text>
            <Pan counts={scale.right} />
          </View>
        ))}
        <View
          style={[styles.scale, styles.open, { backgroundColor: palette.tintSoft }]}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`To balance: ${describePan(round.given)} against ${
            total === 0 ? 'the empty pan' : describePan(choice)
          }`}>
          <Pan counts={round.given} />
          <Text style={[styles.equals, { color: palette.text }]}>=</Text>
          <Pan counts={choice} empty={total === 0} />
        </View>
      </View>

      <View style={styles.pickers}>
        {BALANCE_SHAPES.map((shape, shapeIndex) => (
          <View
            key={shape}
            style={styles.picker}
            accessibilityRole="radiogroup"
            accessibilityLabel={`${shape}s on the empty pan`}>
            <Glyph kind={shape} size={24} color={palette.text} />
            <View style={styles.counts}>
              {Array.from({ length: BALANCE_MAX_PER_SHAPE + 1 }, (_, n) => (
                <Option
                  key={n}
                  label={`${n} ${shape}${n === 1 ? '' : 's'}`}
                  selected={choice[shapeIndex] === n}
                  onPress={() => setCount(shapeIndex, n)}>
                  <Text style={[styles.count, { color: palette.text }]}>{n}</Text>
                </Option>
              ))}
            </View>
          </View>
        ))}
      </View>

      <Button label="Balance it" onPress={() => settle(choice)} disabled={total === 0 || message !== null} />
      <TaskStatus seconds={secondsLeft}>
        Round {Math.min(index + 1, BALANCE_ROUNDS)} of {rounds.length} · {correct} right
      </TaskStatus>
      <TaskMessage>{message}</TaskMessage>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  scales: {
    gap: Spacing.two,
  },
  scale: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  open: {
    padding: Spacing.two,
    borderRadius: Radius.small,
  },
  pan: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 10,
  },
  equals: {
    fontSize: 17,
    fontWeight: '700',
  },
  question: {
    fontSize: 18,
    fontWeight: '700',
  },
  pickers: {
    gap: Spacing.two,
  },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  counts: {
    flexDirection: 'row',
    flex: 1,
    gap: Spacing.two,
  },
  count: {
    fontSize: 16,
    fontWeight: '600',
    ...Tabular,
  },
});
