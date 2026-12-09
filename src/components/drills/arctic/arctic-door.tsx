import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  EMPTY_DOOR_TALLY,
  dialSpot,
  doorReadout,
  doorStopLine,
  tallyDoor,
} from '@/lib/drills/arctic-shores-style-tasks';
import {
  DOOR_MAX_REVOLUTIONS,
  DOOR_POSITIONS,
  DOOR_ROUNDS,
  doorPointerAt,
  doorTargetAt,
  scoreDoorStop,
} from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Pad, TaskMessage, TaskPrompt, TaskStatus, kitStyles, useTaskEnd, useTimeouts, type ArcticTaskProps } from './arctic-kit';

const DIAL = 240;
const SPOT = 44;
const RING = 40;
const POINTER = 30;

/**
 * Stop the dial on the target. The pointer is read off the clock on every tick rather than
 * stepped, so what is drawn and what a stop is scored against are the same number.
 */
export function DoorTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const rounds = session.door;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [index, setIndex] = useState(0);
  const [pointer, setPointer] = useState(0);
  const [target, setTarget] = useState(rounds[0].target);
  const [result, setResult] = useState<string | null>(null);
  const [points, setPoints] = useState(0);
  const startedAt = useRef(0);
  // True from a stop until the next round starts, so a late tap never scores twice.
  const stoppedRef = useRef(true);
  const indexRef = useRef(0);
  const pointsRef = useRef(0);
  const tally = useRef(EMPTY_DOOR_TALLY);

  const stop = (timedOut: boolean) => {
    if (stoppedRef.current || isEnded()) return;
    stoppedRef.current = true;
    const at0 = indexRef.current;
    const round = rounds[at0];
    const elapsed = Date.now() - startedAt.current;
    const at = doorPointerAt(round, elapsed);
    const wanted = doorTargetAt(round, elapsed);
    const earned = timedOut ? 0 : scoreDoorStop(at, wanted);
    pointsRef.current += earned;
    tally.current = tallyDoor(tally.current, earned, round.moving);
    if (earned > 0) hapticCorrect();
    else hapticWrong();
    setPointer(at);
    setTarget(wanted);
    setPoints(pointsRef.current);
    setResult(doorStopLine(earned, timedOut, at, wanted));
    schedule(() => {
      if (at0 + 1 >= rounds.length) {
        end(pointsRef.current, doorReadout(tally.current));
        return;
      }
      indexRef.current = at0 + 1;
      setResult(null);
      setIndex(at0 + 1);
    }, 800);
  };

  const timeOut = useEffectEvent(() => stop(true));

  useEffect(() => {
    const round = rounds[index];
    startedAt.current = Date.now();
    stoppedRef.current = false;
    const tick = setInterval(() => {
      if (stoppedRef.current) return;
      const elapsed = Date.now() - startedAt.current;
      const at = doorPointerAt(round, elapsed);
      const wanted = doorTargetAt(round, elapsed);
      setPointer((current) => (current === at ? current : at));
      setTarget((current) => (current === wanted ? current : wanted));
    }, 16);
    const limit = setTimeout(() => timeOut(), round.periodMs * DOOR_MAX_REVOLUTIONS);
    return () => {
      clearInterval(tick);
      clearTimeout(limit);
    };
  }, [index, rounds]);

  const round = rounds[Math.min(index, rounds.length - 1)];
  const label = `Stop the dial. Pointer at ${pointer + 1}, target ${target + 1}.`;

  return (
    <View style={styles.container}>
      <TaskPrompt>Stop the pointer on the highlighted number. Tap the dial or Stop.</TaskPrompt>
      <Pad label={label} onTap={() => stop(false)} disabled={ended} tone={palette.muted} style={styles.dial}>
        {Array.from({ length: DOOR_POSITIONS }, (_, position) => {
          const spot = dialSpot(position, DIAL * 0.36);
          const isTarget = position === target;
          const isPointer = position === pointer;
          return (
            <View
              key={position}
              style={[styles.spot, { left: DIAL / 2 + spot.x - SPOT / 2, top: DIAL / 2 + spot.y - SPOT / 2 }]}>
              {isTarget ? <View style={[styles.ring, { borderColor: palette.warning }]} /> : null}
              {isPointer ? <View style={[styles.pointer, { backgroundColor: palette.tint }]} /> : null}
              <Text style={[styles.number, { color: isPointer ? palette.onTint : palette.text }]}>{position + 1}</Text>
            </View>
          );
        })}
      </Pad>
      <Pad label="Stop" onTap={() => stop(false)} disabled={ended} style={styles.stop}>
        <Text style={[kitStyles.padLabel, { color: palette.text }]}>Stop</Text>
      </Pad>
      <TaskStatus>
        Round {Math.min(index + 1, DOOR_ROUNDS)} of {DOOR_ROUNDS} · one turn every {round.periodMs}ms
        {round.moving ? ' · target moving' : ''} · {points} points
      </TaskStatus>
      <TaskMessage centred>{result}</TaskMessage>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  dial: {
    width: DIAL,
    height: DIAL,
    alignSelf: 'center',
    borderRadius: DIAL / 2,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  spot: {
    position: 'absolute',
    width: SPOT,
    height: SPOT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 4,
  },
  pointer: {
    position: 'absolute',
    width: POINTER,
    height: POINTER,
    borderRadius: POINTER / 2,
  },
  number: {
    fontSize: 16,
    fontWeight: '600',
    ...Tabular,
  },
  stop: {
    height: 72,
  },
});
