import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { InductiveTileGrid } from '@/components/drills/inductive-tile';
import { Spacing } from '@/constants/theme';
import { roundPoints, roundsReadout } from '@/lib/drills/arctic-shores-style-tasks';
import { ARCTIC_CEILINGS, PATTERNS_COUNT, PATTERNS_SECONDS } from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import {
  EmptyTask,
  TaskMessage,
  TaskPrompt,
  TaskStatus,
  useTaskEnd,
  useTimeouts,
  type ArcticTaskProps,
} from './arctic-kit';
import { useCountdown } from '@/hooks/use-countdown';

/** The site's grid is at most 24rem wide. */
const MAX_GRID = 384;

/** Odd one out from the inductive reasoning engine: nine tiles, one breaks the rule. */
export function PatternsTask({ session, onDone }: ArcticTaskProps) {
  const items = session.patterns;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [width, setWidth] = useState(0);
  const indexRef = useRef(0);
  const correctRef = useRef(0);
  const timedOutRef = useRef(0);
  const lockedRef = useRef(false);

  const finish = () => {
    end(
      roundPoints(correctRef.current, ARCTIC_CEILINGS.patterns, PATTERNS_COUNT),
      roundsReadout(correctRef.current, items.length, timedOutRef.current),
    );
  };

  const settle = (id: string | null) => {
    if (lockedRef.current || isEnded()) return;
    lockedRef.current = true;
    const at = indexRef.current;
    const item = items[at];
    const right = id === item.answerId;
    if (right) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      hapticCorrect();
    } else {
      if (id === null) timedOutRef.current += 1;
      hapticWrong();
    }
    // A timeout lights the answer too, with nothing marked as picked.
    setPicked(id ?? '');
    setMessage(right ? 'Right.' : `${id === null ? 'Time. ' : 'Not that one. '}${item.ruleText}`);
    schedule(() => {
      lockedRef.current = false;
      setPicked(null);
      setMessage(null);
      if (at + 1 >= items.length) {
        finish();
        return;
      }
      indexRef.current = at + 1;
      setIndex(at + 1);
    }, 1100);
  };

  const secondsLeft = Math.ceil(
    useCountdown({ ms: PATTERNS_SECONDS * 1000, resetKey: index, active: !ended && items.length > 0, stepMs: 1000 }, () => settle(null)) / 1000,
  );

  if (items.length === 0) {
    return <EmptyTask onSkip={() => end(0, 'No items could be drawn.')} />;
  }

  const item = items[Math.min(index, items.length - 1)];
  return (
    <View style={styles.container}>
      <TaskPrompt>Tap the tile that breaks the rule.</TaskPrompt>
      <View testID="arctic-patterns-grid" onLayout={(event) => setWidth(Math.min(MAX_GRID, event.nativeEvent.layout.width))}>
        {width > 0 ? (
          <InductiveTileGrid
            key={index}
            tiles={item.tiles}
            width={width}
            disabled={picked !== null || ended}
            state={(tile) =>
              picked === null ? 'idle' : tile.id === item.answerId ? 'answer' : tile.id === picked ? 'wrong' : 'idle'
            }
            onPick={(tile) => settle(tile.id)}
          />
        ) : null}
      </View>
      <TaskStatus seconds={secondsLeft}>
        Item {Math.min(index + 1, PATTERNS_COUNT)} of {items.length} · {correct} right
      </TaskStatus>
      <TaskMessage>{message}</TaskMessage>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
});
