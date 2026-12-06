import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import { ARCTIC, tokenReadout } from '@/lib/drills/arctic-shores-style-tasks';
import { TOKEN_GRID, TOKEN_ROUNDS, TOKEN_ROUND_SECONDS, scoreTokenSearch } from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Pad, TaskMessage, TaskPrompt, TaskStatus, useTaskEnd, useTimeouts, type ArcticTaskProps } from './arctic-kit';

type Opened = { box: number; kind: 'token' | 'empty' | 'error' };

/**
 * Spatial working memory: one token hides at a time, never twice in the same box, and
 * nothing on screen marks a box that already paid out.
 */
export function TokenSearchTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const rounds = session.tokens;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState(0);
  const [errors, setErrors] = useState(0);
  const [open, setOpen] = useState<Opened | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // Which round is on screen, so a reveal scheduled in one round never acts on the next:
  // the clock can end a round while a box is still open.
  const indexRef = useRef(0);
  const foundRef = useRef(0);
  const errorsRef = useRef(0);
  const completedRef = useRef(0);
  const lockedRef = useRef(false);

  const finish = () => {
    end(
      scoreTokenSearch(completedRef.current, errorsRef.current),
      tokenReadout(completedRef.current, TOKEN_ROUNDS, errorsRef.current),
    );
  };

  const nextRound = () => {
    foundRef.current = 0;
    lockedRef.current = false;
    setFound(0);
    setOpen(null);
    setMessage(null);
    const current = indexRef.current;
    if (current + 1 >= rounds.length) {
      finish();
      return;
    }
    indexRef.current = current + 1;
    setIndex(current + 1);
  };

  const roundTimeUp = () => {
    if (isEnded()) return;
    nextRound();
    setMessage('Time. On to the next round.');
  };
  const secondsLeft = Math.ceil(
    useCountdown({ ms: TOKEN_ROUND_SECONDS * 1000, resetKey: index, active: !ended, stepMs: 1000 }, roundTimeUp) / 1000,
  );

  const openBox = (box: number) => {
    if (lockedRef.current || isEnded()) return;
    lockedRef.current = true;
    const started = indexRef.current;
    const round = rounds[started];
    const wanted = round.order[foundRef.current];
    if (box === wanted) {
      foundRef.current += 1;
      setFound(foundRef.current);
      setOpen({ box, kind: 'token' });
      hapticCorrect();
      if (foundRef.current >= round.boxes) {
        completedRef.current += 1;
        setMessage('All found. Next round.');
        schedule(() => {
          if (indexRef.current !== started) return;
          nextRound();
        }, 700);
        return;
      }
      setMessage(`Token ${foundRef.current} found. The next one is hidden somewhere new.`);
    } else if (round.order.slice(0, foundRef.current).includes(box)) {
      errorsRef.current += 1;
      setErrors(errorsRef.current);
      setOpen({ box, kind: 'error' });
      hapticWrong();
      setMessage('That box already paid out. Error.');
    } else {
      setOpen({ box, kind: 'empty' });
      setMessage('Empty.');
    }
    schedule(() => {
      if (indexRef.current !== started) return;
      lockedRef.current = false;
      setOpen(null);
    }, ARCTIC.tokenRevealMs);
  };

  const round = rounds[Math.min(index, rounds.length - 1)];
  const tones = { token: palette.tintSoft, empty: palette.border, error: palette.dangerSoft };

  return (
    <View style={styles.container}>
      <TaskPrompt>Find each token. Never reopen a box that already paid out.</TaskPrompt>
      <View style={styles.grid}>
        {Array.from({ length: TOKEN_GRID }, (_, row) => (
          <View key={row} style={styles.row}>
            {Array.from({ length: TOKEN_GRID }, (_, col) => {
              const cell = row * TOKEN_GRID + col;
              const box = round.cells.indexOf(cell);
              if (box < 0) return <View key={cell} style={styles.cell} />;
              const state = open?.box === box ? open.kind : null;
              return (
                <Pad
                  key={cell}
                  label={`Box at row ${row + 1} column ${col + 1}`}
                  onTap={() => openBox(box)}
                  disabled={ended}
                  tone={state ? tones[state] : undefined}
                  style={[styles.cell, styles.box]}>
                  {state === 'token' ? <View style={[styles.token, { backgroundColor: palette.warning }]} /> : null}
                  {state === 'error' ? <Text style={[styles.cross, { color: palette.danger }]}>×</Text> : null}
                </Pad>
              );
            })}
          </View>
        ))}
      </View>
      <TaskStatus seconds={secondsLeft}>
        Round {Math.min(index + 1, TOKEN_ROUNDS)} of {TOKEN_ROUNDS} · {round.boxes} boxes · {found} found · {errors}{' '}
        errors
      </TaskStatus>
      <TaskMessage>{message}</TaskMessage>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  grid: {
    width: '100%',
    maxWidth: 320,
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
  },
  box: {
    minHeight: 0,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  token: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  cross: {
    fontSize: 24,
    fontWeight: '700',
  },
});
