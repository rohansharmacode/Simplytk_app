import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { sequenceReadout, sequenceSchedule } from '@/lib/drills/arctic-shores-style-tasks';
import {
  SEQUENCE_COLS,
  SEQUENCE_MAX,
  SEQUENCE_MISSES,
  SEQUENCE_ROWS,
  SEQUENCE_START,
  scoreSequence,
  sequencePlaybackMs,
} from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Pad, TaskMessage, TaskPrompt, TaskStatus, useTaskEnd, useTimeouts, type ArcticTaskProps } from './arctic-kit';

type Phase = 'showing' | 'replay' | 'feedback';

/** A 4 by 3 grid lights up in order; tap it back. One longer and faster per success. */
export function SequenceTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const sequences = session.sequences;
  const { end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [attempt, setAttempt] = useState(0);
  const [length, setLength] = useState(SEQUENCE_START);
  const [phase, setPhase] = useState<Phase>('showing');
  const [lit, setLit] = useState<number | null>(null);
  const [position, setPosition] = useState(0);
  const [misses, setMisses] = useState(0);
  const [longest, setLongest] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  // The phase as handlers must see it, before the next render lands.
  const phaseRef = useRef<Phase>('showing');
  const positionRef = useRef(0);
  const longestRef = useRef(0);
  const missesRef = useRef(0);
  const missLengths = useRef<number[]>([]);

  const go = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const openReplay = useEffectEvent(() => {
    positionRef.current = 0;
    setPosition(0);
    go('replay');
  });

  useEffect(() => {
    if (phase !== 'showing') return;
    const { steps, done } = sequenceSchedule(sequences[attempt].slice(0, length), sequencePlaybackMs(length));
    const timers = steps.map((step) => setTimeout(() => setLit(step.lit), step.at));
    timers.push(setTimeout(() => openReplay(), done));
    return () => timers.forEach(clearTimeout);
  }, [phase, attempt, length, sequences]);

  const finish = () => {
    end(scoreSequence(longestRef.current), sequenceReadout(longestRef.current, missesRef.current, missLengths.current));
  };

  const press = (cell: number) => {
    if (phaseRef.current !== 'replay' || isEnded()) return;
    const expected = sequences[attempt][positionRef.current];
    if (cell === expected) {
      positionRef.current += 1;
      setPosition(positionRef.current);
      if (positionRef.current < length) return;
      longestRef.current = length;
      setLongest(length);
      hapticCorrect();
      setMessage(`Length ${length} replayed.`);
      go('feedback');
      schedule(() => {
        if (length >= SEQUENCE_MAX) {
          finish();
          return;
        }
        setMessage(null);
        setLength(length + 1);
        setAttempt(attempt + 1);
        go('showing');
      }, 800);
      return;
    }
    missesRef.current += 1;
    missLengths.current.push(length);
    setMisses(missesRef.current);
    hapticWrong();
    setMessage(`Wrong cell. That was miss ${missesRef.current} of ${SEQUENCE_MISSES}.`);
    go('feedback');
    schedule(() => {
      if (missesRef.current >= SEQUENCE_MISSES) {
        finish();
        return;
      }
      setMessage(null);
      setAttempt(attempt + 1);
      go('showing');
    }, 900);
  };

  const line = phase === 'showing' ? 'Watch.' : phase === 'replay' ? `Your turn: ${position} of ${length}.` : message;

  return (
    <View style={styles.container}>
      <TaskPrompt>Watch, then repeat the order. {SEQUENCE_MISSES} misses end it.</TaskPrompt>
      <View style={styles.grid}>
        {Array.from({ length: SEQUENCE_ROWS }, (_, row) => (
          <View key={row} style={styles.row}>
            {Array.from({ length: SEQUENCE_COLS }, (_, col) => {
              const cell = row * SEQUENCE_COLS + col;
              const on = lit === cell;
              return (
                <Pad
                  key={cell}
                  label={`Row ${row + 1} column ${col + 1}${on ? ', lit' : ''}`}
                  onTap={() => press(cell)}
                  tone={on ? palette.tint : undefined}
                  style={styles.cell}
                />
              );
            })}
          </View>
        ))}
      </View>
      <TaskMessage centred>{line}</TaskMessage>
      <TaskStatus>
        Length {length} · misses {misses} of {SEQUENCE_MISSES} · longest {longest}
      </TaskStatus>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  grid: {
    width: '100%',
    maxWidth: 384,
    alignSelf: 'center',
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    minHeight: 0,
    paddingVertical: 0,
  },
});
