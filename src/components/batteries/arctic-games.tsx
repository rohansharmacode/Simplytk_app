import { SymbolView } from 'expo-symbols';
import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  ARCTIC_CEILINGS,
  ARROWS_COUNT,
  ARROWS_INTERVAL_MS,
  ARROWS_REVERSAL_AFTER,
  BALANCE_MAX_PER_SHAPE,
  BALANCE_ROUNDS,
  BALANCE_SECONDS,
  BALANCE_SHAPES,
  BALLOON_COUNT,
  BALLOON_PENCE_PER_PUMP,
  BALLOON_SECONDS,
  describeGeneratorRule,
  describeOrderFigure,
  describePan,
  DOOR_MAX_REVOLUTIONS,
  DOOR_MOVING_FROM,
  DOOR_POSITIONS,
  DOOR_ROUNDS,
  doorPointerAt,
  doorTargetAt,
  GENERATOR_COUNT,
  GENERATOR_SECONDS,
  GENERATOR_TARGET,
  generatorPressDelta,
  ORDER_COLOURS,
  ORDER_ROTATIONS,
  ORDER_ROUNDS,
  ORDER_SECONDS,
  ORDER_SHAPES,
  ORDER_SIZES,
  PATTERNS_COUNT,
  PATTERNS_SECONDS,
  PREDICTION_DOORS,
  PREDICTION_SWAPS,
  PREDICTION_TRIALS,
  predictionPhase,
  SALES_PAYOFFS,
  SALES_ROUNDS,
  SALES_STRATEGY_NAMES,
  salesReply,
  sameOrderFigure,
  samePan,
  scoreBalloon,
  scoreCorrectMinusWrong,
  scoreDoorStop,
  scoreGenerator,
  scorePrediction,
  scoreSales,
  scoreSequence,
  scoreTokenSearch,
  SEQUENCE_CELLS,
  SEQUENCE_COLS,
  SEQUENCE_MAX,
  SEQUENCE_MISSES,
  SEQUENCE_START,
  sequencePlaybackMs,
  TICKETS_COUNT,
  TICKETS_MS,
  TICKETS_REMINDER_UNTIL,
  TOKEN_GRID,
  TOKEN_ROUND_SECONDS,
  TOKEN_ROUNDS,
  type ArcticSession,
  type BalloonColour,
  type OrderAttribute,
  type OrderFigure,
  type PanCounts,
  type SalesPrice,
  type Side,
} from '@/lib/batteries/arctic-tasks';
import { describeTile, type Tile } from '@/lib/batteries/inductive-reasoning';
import { COLOUR_HEX, TILE_LAYOUTS } from '@/lib/batteries/inductive-tiles';
import { pct } from '@/lib/batteries/runner';
import type { ShapeKind } from '@/lib/batteries/shapes';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Big, Choice, Feedback, kit, Label, Meta, Prompt, useCountdown, useLatest, useTimeouts, type Tone } from './kit';
import { Shape } from './shape';
import type { SubGameProps } from './battery-runner';

/** The twelve Arctic Shores-Style Tasks, as on simplytk.com/arctic-shores-style-tasks. */

type Props = SubGameProps<ArcticSession>;

function share(right: number, total: number): string {
  return total === 0 ? 'none seen' : pct(right / total);
}

/** A clock in the corner of a task. */
function Clock({ seconds }: { seconds: number }) {
  const palette = usePalette();
  return (
    <Text
      style={[styles.clock, { color: seconds <= 5 ? palette.danger : palette.text }]}
      accessibilityLabel={`${seconds} seconds left`}>
      {seconds}s
    </Text>
  );
}

/* ------------------------------------------------------------------- Balloon */

const BALLOON_INK: Record<BalloonColour, string> = { red: '#EF4444', blue: '#3B82F6', green: '#10B981' };

export function ArcticBalloonTask({ session, onDone }: Props) {
  const { balloons, ranges } = session.balloon;
  const [index, setIndex] = useState(0);
  const [pumps, setPumps] = useState(0);
  const [banked, setBanked] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const indexRef = useRef(0);
  const pumpsRef = useRef(0);
  const bankedRef = useRef(0);
  const bursts = useRef(0);
  const settled = useRef(false);
  const byColour = useRef<Record<BalloonColour, number[]>>({ red: [], blue: [], green: [] });

  const finish = () => {
    if (settled.current) return;
    settled.current = true;
    const means = (Object.keys(ranges) as BalloonColour[]).map((colour) => {
      const list = byColour.current[colour];
      const mean = list.length === 0 ? 0 : list.reduce((a, b) => a + b, 0) / list.length;
      return `${colour} ${mean.toFixed(1)} (burst anywhere up to ${ranges[colour]})`;
    });
    onDone(
      scoreBalloon(bankedRef.current),
      `Banked ${bankedRef.current}p, ${bursts.current} burst. Mean pumps by colour: ${means.join(', ')}.`,
    );
  };
  const secondsLeft = useCountdown(BALLOON_SECONDS, finish, 'balloon');

  const advance = () => {
    pumpsRef.current = 0;
    setPumps(0);
    if (indexRef.current + 1 >= balloons.length) {
      finish();
      return;
    }
    indexRef.current += 1;
    setIndex(indexRef.current);
  };

  const pump = () => {
    if (settled.current) return;
    const balloon = balloons[indexRef.current];
    const next = pumpsRef.current + 1;
    if (next >= balloon.burstAt) {
      bursts.current += 1;
      byColour.current[balloon.colour].push(next);
      hapticWrong();
      setMessage(`Burst on pump ${next}. The ${balloon.colour} balloon's ${(next - 1) * BALLOON_PENCE_PER_PUMP}p is lost.`);
      advance();
      return;
    }
    pumpsRef.current = next;
    setPumps(next);
    setMessage(null);
  };

  const bank = () => {
    if (settled.current) return;
    if (pumpsRef.current === 0) {
      setMessage('Pump at least once before banking.');
      return;
    }
    const balloon = balloons[indexRef.current];
    const pence = pumpsRef.current * BALLOON_PENCE_PER_PUMP;
    byColour.current[balloon.colour].push(pumpsRef.current);
    bankedRef.current += pence;
    setBanked(bankedRef.current);
    hapticCorrect();
    setMessage(`Banked ${pence}p.`);
    advance();
  };

  const balloon = balloons[Math.min(index, balloons.length - 1)];
  const atStake = pumps * BALLOON_PENCE_PER_PUMP;
  const size = Math.min(192, 48 + pumps * 4.5);
  return (
    <View style={kit.game}>
      <Prompt>{BALLOON_PENCE_PER_PUMP}p a pump. Bank before it bursts.</Prompt>
      <View style={styles.balloonStage}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`${balloon.colour} balloon, pumped ${pumps} times, ${atStake}p at stake`}
          style={[styles.balloon, { width: size, height: size, borderRadius: size / 2, backgroundColor: BALLOON_INK[balloon.colour] }]}>
          <Text style={styles.balloonText}>{balloon.colour.toUpperCase()}</Text>
        </View>
      </View>
      <View style={kit.row}>
        <Choice label="Pump" selected onPress={pump} height={56} style={kit.flex} />
        <Choice label={`Bank ${atStake}p`} onPress={bank} height={56} style={kit.flex} />
      </View>
      <View style={kit.between}>
        <Meta>
          Balloon {Math.min(index + 1, BALLOON_COUNT)} of {BALLOON_COUNT} · {pumps} pumps · banked {banked}p
        </Meta>
        <Clock seconds={secondsLeft} />
      </View>
      <Feedback text={message} />
    </View>
  );
}

/* -------------------------------------------------------------------- Arrows */

/** How many arrows the reversal notice stays on screen for. */
const ARROWS_NOTICE_FOR = 5;
const ARROW_SYMBOL = {
  left: { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' },
  right: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
} as const;

export function ArcticArrowsTask({ session, onDone }: Props) {
  const palette = usePalette();
  const arrows = session.arrows;
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<Tone>('idle');
  const start = useRef(0);
  const answered = useRef(false);
  const tally = useRef({ correct: 0, wrong: 0, congruent: [0, 0], incongruent: [0, 0], red: [0, 0] });
  const done = useLatest(onDone);

  const record = useLatest((at: number, right: boolean) => {
    const trial = arrows[at];
    const counts = tally.current;
    if (right) counts.correct += 1;
    else counts.wrong += 1;
    const bucket = trial.red ? counts.red : trial.congruent ? counts.congruent : counts.incongruent;
    bucket[1] += 1;
    if (right) bucket[0] += 1;
  });

  useEffect(() => {
    if (index >= arrows.length) {
      const c = tally.current;
      done.current(
        scoreCorrectMinusWrong(c.correct, c.wrong, ARROWS_COUNT),
        `${c.correct} right, ${c.wrong} wrong or missed. Congruent ${share(c.congruent[0], c.congruent[1])}, incongruent ${share(
          c.incongruent[0],
          c.incongruent[1],
        )}, red ${share(c.red[0], c.red[1])}.`,
      );
      return;
    }
    answered.current = false;
    if (start.current === 0) start.current = Date.now();
    // Due on the clock, not one interval after the last render, so a slow frame never
    // pushes every later arrow back.
    const due = start.current + (index + 1) * ARROWS_INTERVAL_MS;
    const timer = setTimeout(
      () => {
        if (!answered.current) record.current(index, false);
        setFlash('idle');
        setIndex(index + 1);
      },
      Math.max(0, due - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [index, arrows, done, record]);

  const answer = (side: Side) => {
    if (answered.current || index >= arrows.length) return;
    answered.current = true;
    const right = side === arrows[index].answer;
    record.current(index, right);
    setFlash(right ? 'hit' : 'miss');
  };

  const trial = arrows[Math.min(index, arrows.length - 1)];
  const flanker: Side = trial.congruent ? trial.centre : trial.centre === 'left' ? 'right' : 'left';
  const showNotice = index >= ARROWS_REVERSAL_AFTER && index < ARROWS_REVERSAL_AFTER + ARROWS_NOTICE_FOR;
  const ink = trial.red ? palette.danger : palette.text;
  const bg = flash === 'hit' ? palette.successSoft : flash === 'miss' ? palette.dangerSoft : palette.muted;
  return (
    <View style={kit.game}>
      <Prompt>Which way does the middle arrow point?</Prompt>
      <Feedback text={showNotice ? 'New rule: a red arrow means answer the opposite direction.' : null} tone="miss" />
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Arrow ${Math.min(index + 1, ARROWS_COUNT)}: the middle arrow points ${trial.centre}, the others point ${flanker}, ${trial.red ? 'red' : 'black'}`}
        style={[styles.arrows, { backgroundColor: bg }]}>
        {[flanker, flanker, trial.centre, flanker, flanker].map((side, i) => (
          <SymbolView key={i} name={ARROW_SYMBOL[side]} tintColor={ink} size={40} weight="bold" />
        ))}
      </View>
      <View style={kit.row}>
        <Choice label="Left" pressIn onPress={() => answer('left')} height={72} style={kit.flex} />
        <Choice label="Right" pressIn onPress={() => answer('right')} height={72} style={kit.flex} />
      </View>
      <Meta>
        Arrow {Math.min(index + 1, ARROWS_COUNT)} of {ARROWS_COUNT}
        {trial.red ? ' · red' : ''}
      </Meta>
    </View>
  );
}

/* ------------------------------------------------------------------ Sequence */

const SEQUENCE_ROWS_SHOWN = SEQUENCE_CELLS / SEQUENCE_COLS;
const SEQUENCE_GAP_MS = 150;
const SEQUENCE_LEAD_MS = 500;

export function ArcticSequenceTask({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const sequences = session.sequences;
  const [attempt, setAttempt] = useState(0);
  const [length, setLength] = useState(SEQUENCE_START);
  const [phase, setPhase] = useState<'showing' | 'replay' | 'feedback'>('showing');
  const [lit, setLit] = useState<number | null>(null);
  const [position, setPosition] = useState(0);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const phaseRef = useRef(phase);
  const go = (next: 'showing' | 'replay' | 'feedback') => {
    phaseRef.current = next;
    setPhase(next);
  };
  const [best, setBest] = useState(0);
  const positionRef = useRef(0);
  const longest = useRef(0);
  const missesRef = useRef(0);
  const missLengths = useRef<number[]>([]);
  const settled = useRef(false);

  useEffect(() => {
    if (phase !== 'showing') return;
    const sequence = sequences[attempt].slice(0, length);
    const ms = sequencePlaybackMs(length);
    const timers: ReturnType<typeof setTimeout>[] = [];
    sequence.forEach((cell, i) => {
      const at = SEQUENCE_LEAD_MS + i * (ms + SEQUENCE_GAP_MS);
      timers.push(setTimeout(() => setLit(cell), at));
      timers.push(setTimeout(() => setLit(null), at + ms));
    });
    timers.push(
      setTimeout(
        () => {
          positionRef.current = 0;
          setPosition(0);
          phaseRef.current = 'replay';
          setPhase('replay');
        },
        SEQUENCE_LEAD_MS + sequence.length * (ms + SEQUENCE_GAP_MS),
      ),
    );
    return () => timers.forEach((id) => clearTimeout(id));
  }, [phase, attempt, length, sequences]);

  const finish = () => {
    if (settled.current) return;
    settled.current = true;
    const lengths = missLengths.current;
    onDone(
      scoreSequence(longest.current),
      `Longest replayed ${longest.current}. ${missesRef.current} miss${missesRef.current === 1 ? '' : 'es'}${
        lengths.length > 0 ? ` at length ${lengths.join(', ')}` : ''
      }.`,
    );
  };

  const press = (cell: number) => {
    if (phaseRef.current !== 'replay' || settled.current) return;
    const expected = sequences[attempt][positionRef.current];
    if (cell === expected) {
      positionRef.current += 1;
      setPosition(positionRef.current);
      if (positionRef.current < length) return;
      longest.current = length;
      setBest(length);
      hapticCorrect();
      setMessage(`Length ${length} replayed.`);
      go('feedback');
      later(() => {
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
    later(() => {
      if (missesRef.current >= SEQUENCE_MISSES) {
        finish();
        return;
      }
      setMessage(null);
      setAttempt(attempt + 1);
      go('showing');
    }, 900);
  };

  return (
    <View style={kit.game}>
      <Prompt>Watch, then repeat the order. Three misses end it.</Prompt>
      <View style={styles.seqGrid} accessibilityLabel="A grid of four columns and three rows">
        {Array.from({ length: SEQUENCE_ROWS_SHOWN }, (_, row) => (
          <View key={row} style={kit.row}>
            {Array.from({ length: SEQUENCE_COLS }, (_, col) => {
              const cell = row * SEQUENCE_COLS + col;
              return (
                <Pressable
                  key={cell}
                  accessibilityRole="button"
                  accessibilityState={{ selected: lit === cell }}
                  accessibilityLabel={`Row ${row + 1} column ${col + 1}`}
                  onPressIn={() => press(cell)}
                  style={({ pressed }) => [
                    styles.cell,
                    { backgroundColor: lit === cell ? palette.tint : pressed ? palette.tintSoft : palette.muted },
                  ]}
                />
              );
            })}
          </View>
        ))}
      </View>
      <Feedback
        text={phase === 'showing' ? 'Watch.' : phase === 'replay' ? `Your turn: ${position} of ${length}.` : message}
      />
      <Meta>
        Length {length} · misses {misses} of {SEQUENCE_MISSES} · longest {best}
      </Meta>
    </View>
  );
}

/* ------------------------------------------------------------------- Tickets */

export function ArcticTicketsTask({ session, onDone }: Props) {
  const palette = usePalette();
  const tickets = session.tickets;
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<Tone>('idle');
  const start = useRef(0);
  const answered = useRef(false);
  const tally = useRef({ correct: 0, wrong: 0, switched: [0, 0], repeated: [0, 0] });
  const done = useLatest(onDone);

  const record = useLatest((at: number, right: boolean) => {
    const counts = tally.current;
    if (right) counts.correct += 1;
    else counts.wrong += 1;
    const switched = at > 0 && tickets[at].position !== tickets[at - 1].position;
    const bucket = switched ? counts.switched : counts.repeated;
    bucket[1] += 1;
    if (right) bucket[0] += 1;
  });

  useEffect(() => {
    if (index >= tickets.length) {
      const c = tally.current;
      done.current(
        scoreCorrectMinusWrong(c.correct, c.wrong, TICKETS_COUNT),
        `${c.correct} right, ${c.wrong} wrong or missed. ${share(c.switched[0], c.switched[1])} right when the question switched, ${share(
          c.repeated[0],
          c.repeated[1],
        )} when it stayed.`,
      );
      return;
    }
    answered.current = false;
    if (start.current === 0) start.current = Date.now();
    const due = start.current + (index + 1) * TICKETS_MS;
    const timer = setTimeout(
      () => {
        if (!answered.current) record.current(index, false);
        setFlash('idle');
        setIndex(index + 1);
      },
      Math.max(0, due - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [index, tickets, done, record]);

  const answer = (yes: boolean) => {
    if (answered.current || index >= tickets.length) return;
    answered.current = true;
    const right = yes === tickets[index].answer;
    record.current(index, right);
    setFlash(right ? 'hit' : 'miss');
  };

  const ticket = tickets[Math.min(index, tickets.length - 1)];
  const reminders = index < TICKETS_REMINDER_UNTIL;
  const bg = flash === 'hit' ? palette.successSoft : flash === 'miss' ? palette.dangerSoft : palette.muted;
  return (
    <View style={kit.game}>
      <Prompt>Top: is the number even? Bottom: is the shape a circle?</Prompt>
      <View style={[styles.ticketBoard, { backgroundColor: bg }]}>
        <Text style={[styles.reminder, { color: palette.textSecondary, opacity: reminders ? 1 : 0 }]}>
          Top: is the number even?
        </Text>
        <View style={[styles.ticketHalf, { borderColor: palette.border }]}>
          {ticket.position === 'top' ? <Ticket shape={ticket.shape} number={ticket.number} index={index} position="top" /> : null}
        </View>
        <View style={styles.ticketHalf}>
          {ticket.position === 'bottom' ? (
            <Ticket shape={ticket.shape} number={ticket.number} index={index} position="bottom" />
          ) : null}
        </View>
        <Text style={[styles.reminder, { color: palette.textSecondary, opacity: reminders ? 1 : 0 }]}>
          Bottom: is the shape a circle?
        </Text>
      </View>
      <View style={kit.row}>
        <Choice label="Yes" pressIn onPress={() => answer(true)} height={72} style={kit.flex} />
        <Choice label="No" pressIn onPress={() => answer(false)} height={72} style={kit.flex} />
      </View>
      <Meta>
        Ticket {Math.min(index + 1, TICKETS_COUNT)} of {TICKETS_COUNT} · {ticket.position}
      </Meta>
    </View>
  );
}

function Ticket({ shape, number, index, position }: { shape: ShapeKind; number: number; index: number; position: string }) {
  const palette = usePalette();
  return (
    <View
      style={styles.ticket}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Ticket ${Math.min(index + 1, TICKETS_COUNT)} at the ${position}: a ${shape} with the number ${number}`}>
      <Shape shape={shape} color={palette.textSecondary} size={44} />
      <Text style={[styles.ticketNumber, { color: palette.text }]}>{number}</Text>
    </View>
  );
}

/* ------------------------------------------------------------- Security Door */

const DIAL = 240;
const DIAL_RADIUS = 88;
const DIAL_DOT = 40;

export function ArcticDoorTask({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const rounds = session.door;
  const [index, setIndex] = useState(0);
  const [pointer, setPointer] = useState(0);
  const [target, setTarget] = useState(rounds[0].target);
  const [result, setResult] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const start = useRef(0);
  const stopped = useRef(false);
  const points = useRef(0);
  const tally = useRef({ exact: 0, near: 0, miss: 0, movingExact: 0 });
  const done = useLatest(onDone);

  const stop = (timedOut: boolean) => {
    if (stopped.current || index >= rounds.length) return;
    stopped.current = true;
    const round = rounds[index];
    const elapsed = Date.now() - start.current;
    const at = doorPointerAt(round, elapsed);
    const wanted = doorTargetAt(round, elapsed);
    const earned = timedOut ? 0 : scoreDoorStop(at, wanted);
    points.current += earned;
    setScore(points.current);
    const counts = tally.current;
    if (earned === 3) {
      counts.exact += 1;
      if (round.moving) counts.movingExact += 1;
    } else if (earned === 1) counts.near += 1;
    else counts.miss += 1;
    if (earned > 0) hapticCorrect();
    else hapticWrong();
    setPointer(at);
    setTarget(wanted);
    setResult(
      timedOut
        ? 'No stop. Nothing this round.'
        : earned === 3
          ? 'Exact: 3 points.'
          : earned === 1
            ? 'One off: 1 point.'
            : `Stopped on ${at + 1}, target ${wanted + 1}. Nothing.`,
    );
    later(() => {
      setResult(null);
      setIndex(index + 1);
    }, 800);
  };
  const stopLatest = useLatest(stop);

  useEffect(() => {
    if (index >= rounds.length) {
      const c = tally.current;
      const movingRounds = DOOR_ROUNDS - DOOR_MOVING_FROM + 1;
      done.current(
        points.current,
        `${c.exact} exact, ${c.near} one off, ${c.miss} missed. ${c.movingExact} of the ${movingRounds} moving-target rounds exact.`,
      );
      return;
    }
    const round = rounds[index];
    start.current = Date.now();
    stopped.current = false;
    // The pointer is read off the clock every tick, so what is drawn and what a stop is
    // scored against are the same number.
    const tick = setInterval(() => {
      if (stopped.current) return;
      const elapsed = Date.now() - start.current;
      const at = doorPointerAt(round, elapsed);
      const wanted = doorTargetAt(round, elapsed);
      setPointer((current) => (current === at ? current : at));
      setTarget((current) => (current === wanted ? current : wanted));
    }, 20);
    const limit = setTimeout(() => stopLatest.current(true), round.periodMs * DOOR_MAX_REVOLUTIONS);
    return () => {
      clearInterval(tick);
      clearTimeout(limit);
    };
  }, [index, rounds, done, stopLatest]);

  const round = rounds[Math.min(index, rounds.length - 1)];
  return (
    <View style={kit.game}>
      <Prompt>Stop the pointer on the highlighted number. Tap the dial.</Prompt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Stop the dial. Pointer at ${pointer + 1}, target ${target + 1}.`}
        onPressIn={() => stop(false)}
        style={[styles.dial, { borderColor: palette.border, backgroundColor: palette.surface }]}>
        {Array.from({ length: DOOR_POSITIONS }, (_, position) => {
          const angle = ((position * 360) / DOOR_POSITIONS - 90) * (Math.PI / 180);
          const x = DIAL / 2 + DIAL_RADIUS * Math.cos(angle) - DIAL_DOT / 2;
          const y = DIAL / 2 + DIAL_RADIUS * Math.sin(angle) - DIAL_DOT / 2;
          const isTarget = position === target;
          const isPointer = position === pointer;
          return (
            <View
              key={position}
              style={[
                styles.dialDot,
                { left: x, top: y },
                isTarget && { borderColor: palette.success, borderWidth: 4 },
                isPointer && { backgroundColor: palette.tint },
              ]}>
              <Text style={[styles.dialNumber, { color: isPointer ? palette.onTint : palette.text }]}>{position + 1}</Text>
            </View>
          );
        })}
      </Pressable>
      <Meta>
        Round {Math.min(index + 1, DOOR_ROUNDS)} of {DOOR_ROUNDS} · one turn every {round.periodMs}ms
        {round.moving ? ' · target moving' : ''} · {score} points
      </Meta>
      <Feedback text={result} />
    </View>
  );
}

/* -------------------------------------------------------------- Token Search */

const TOKEN_REVEAL_MS = 350;

export function ArcticTokenSearchTask({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const rounds = session.tokens;
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState(0);
  const [errors, setErrors] = useState(0);
  const [open, setOpen] = useState<{ box: number; kind: 'token' | 'empty' | 'error' } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const foundRef = useRef(0);
  const errorsRef = useRef(0);
  const completed = useRef(0);
  const locked = useRef(false);
  const settled = useRef(false);
  const indexRef = useRef(index);
  const round = rounds[Math.min(index, rounds.length - 1)];

  const finish = () => {
    if (settled.current) return;
    settled.current = true;
    onDone(
      scoreTokenSearch(completed.current, errorsRef.current),
      `${completed.current} of ${TOKEN_ROUNDS} rounds completed, ${errorsRef.current} return${
        errorsRef.current === 1 ? '' : 's'
      } to a box that had already paid.`,
    );
  };

  const nextRound = () => {
    foundRef.current = 0;
    locked.current = false;
    setFound(0);
    setOpen(null);
    setMessage(null);
    if (indexRef.current + 1 >= rounds.length) {
      finish();
      return;
    }
    indexRef.current += 1;
    setIndex(indexRef.current);
  };

  const secondsLeft = useCountdown(
    TOKEN_ROUND_SECONDS,
    () => {
      if (settled.current) return;
      nextRound();
      setMessage('Time. On to the next round.');
    },
    index,
  );

  const openBox = (box: number) => {
    if (locked.current || settled.current) return;
    locked.current = true;
    const wanted = round.order[foundRef.current];
    const started = index;
    if (box === wanted) {
      foundRef.current += 1;
      setFound(foundRef.current);
      setOpen({ box, kind: 'token' });
      hapticCorrect();
      if (foundRef.current >= round.boxes) {
        completed.current += 1;
        setMessage('All found. Next round.');
        later(() => {
          if (indexRef.current !== started) return;
          locked.current = false;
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
    later(() => {
      if (indexRef.current !== started) return;
      locked.current = false;
      setOpen(null);
    }, TOKEN_REVEAL_MS);
  };

  return (
    <View style={kit.game}>
      <Prompt>Find each token. Never reopen a box that already paid out.</Prompt>
      <View style={styles.tokenGrid} accessibilityLabel="A grid of four by four">
        {Array.from({ length: TOKEN_GRID }, (_, row) => (
          <View key={row} style={kit.row}>
            {Array.from({ length: TOKEN_GRID }, (_, col) => {
              const cell = row * TOKEN_GRID + col;
              const box = round.cells.indexOf(cell);
              if (box < 0) return <View key={cell} style={styles.tokenCell} />;
              const state = open?.box === box ? open.kind : null;
              const bg =
                state === 'token'
                  ? palette.tintSoft
                  : state === 'error'
                    ? palette.dangerSoft
                    : state === 'empty'
                      ? palette.raised
                      : palette.surface;
              return (
                <Pressable
                  key={cell}
                  accessibilityRole="button"
                  accessibilityLabel={`Box at row ${row + 1} column ${col + 1}`}
                  onPress={() => openBox(box)}
                  style={({ pressed }) => [
                    styles.tokenCell,
                    styles.tokenBox,
                    { backgroundColor: bg, borderColor: palette.border },
                    pressed && styles.pressed,
                  ]}>
                  {state === 'token' ? (
                    <View style={[styles.token, { backgroundColor: palette.tint }]} />
                  ) : state === 'error' ? (
                    <Text style={[styles.tokenMark, { color: palette.danger }]}>×</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={kit.between}>
        <Meta>
          Round {Math.min(index + 1, TOKEN_ROUNDS)} of {TOKEN_ROUNDS} · {round.boxes} boxes · {found} found · {errors} errors
        </Meta>
        <Clock seconds={secondsLeft} />
      </View>
      <Feedback text={message} />
    </View>
  );
}

/* ----------------------------------------------------------- Power Generator */

const GENERATOR_LABELS = ['A', 'B', 'C'];

export function ArcticGeneratorTask({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const generators = session.generators;
  const [index, setIndex] = useState(0);
  const [watts, setWatts] = useState(0);
  const [last, setLast] = useState<{ button: number; delta: number } | null>(null);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const wattsRef = useRef(0);
  const counts = useRef<number[]>(Array<number>(generators[0].rules.length).fill(0));
  const lastButton = useRef(-1);
  const points = useRef(0);
  const hits = useRef(0);
  const presses = useRef(0);
  const locked = useRef(false);
  const settled = useRef(false);
  const generator = generators[Math.min(index, generators.length - 1)];

  const finish = () => {
    if (settled.current) return;
    settled.current = true;
    const rules = generators
      .map(
        (entry, i) =>
          `${i + 1}: ${entry.rules.map((rule, button) => `${GENERATOR_LABELS[button]} ${describeGeneratorRule(rule)}`).join('; ')}`,
      )
      .join('. ');
    onDone(
      points.current,
      `Reached ${GENERATOR_TARGET} on ${hits.current} of ${GENERATOR_COUNT}, about ${Math.round(
        presses.current / GENERATOR_COUNT,
      )} presses a generator. Rules were ${rules}.`,
    );
  };

  const finishGenerator = (hit: boolean) => {
    if (locked.current || settled.current) return;
    locked.current = true;
    const earned = scoreGenerator(wattsRef.current);
    points.current += earned;
    setScore(points.current);
    if (hit) {
      hits.current += 1;
      hapticCorrect();
    }
    setMessage(
      hit ? `Target reached: ${earned} points.` : `Time. ${wattsRef.current} of ${GENERATOR_TARGET} watts: ${earned} points.`,
    );
    later(() => {
      if (index + 1 >= generators.length) {
        finish();
        return;
      }
      wattsRef.current = 0;
      counts.current = Array<number>(generators[index + 1].rules.length).fill(0);
      lastButton.current = -1;
      locked.current = false;
      setWatts(0);
      setLast(null);
      setMessage(null);
      setIndex(index + 1);
    }, 900);
  };
  const secondsLeft = useCountdown(GENERATOR_SECONDS, () => finishGenerator(false), index);

  const press = (button: number) => {
    if (locked.current || settled.current) return;
    const rule = generator.rules[button];
    if (!rule) return;
    const delta = generatorPressDelta(rule, counts.current[button], lastButton.current === button);
    counts.current[button] += 1;
    lastButton.current = button;
    presses.current += 1;
    wattsRef.current = Math.max(0, wattsRef.current + delta);
    setWatts(wattsRef.current);
    setLast({ button, delta });
    if (wattsRef.current >= GENERATOR_TARGET) finishGenerator(true);
  };

  return (
    <View style={kit.game}>
      <Prompt>Reach {GENERATOR_TARGET} watts. The buttons&apos; rules are hidden.</Prompt>
      <View style={kit.between}>
        <Big label={`${watts} watts`} size={44}>
          {watts}
          <Text style={[styles.unit, { color: palette.textSecondary }]}> / {GENERATOR_TARGET} W</Text>
        </Big>
        <Clock seconds={secondsLeft} />
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Power"
        accessibilityValue={{ min: 0, max: GENERATOR_TARGET, now: Math.min(watts, GENERATOR_TARGET) }}
        style={[styles.power, { backgroundColor: palette.muted }]}>
        <View style={[styles.powerFill, { width: `${Math.min(100, (watts / GENERATOR_TARGET) * 100)}%`, backgroundColor: palette.warning }]} />
      </View>
      <View style={kit.row}>
        {generator.rules.map((_, button) => (
          <Choice
            key={button}
            label={GENERATOR_LABELS[button]}
            accessibilityLabel={`Button ${GENERATOR_LABELS[button]}`}
            onPress={() => press(button)}
            height={80}
            style={kit.flex}
          />
        ))}
      </View>
      <Meta>
        Generator {Math.min(index + 1, GENERATOR_COUNT)} of {GENERATOR_COUNT} · {score} points
      </Meta>
      <Feedback
        text={message ?? (last ? `${GENERATOR_LABELS[last.button]}: ${last.delta > 0 ? '+' : ''}${last.delta}` : null)}
      />
    </View>
  );
}

/* --------------------------------------------------------------------- Order */

const ORDER_RADIUS: Record<OrderFigure['size'], number> = { small: 11, medium: 17, large: 24 };
const FIGURE_BOX = 64;

/**
 * One figure, with a notch at its top edge that turns with it, so a rotation shows on a
 * circle or a square, whose outline looks the same at every quarter turn.
 */
const FigureArt = memo(function FigureArt({ figure, box = FIGURE_BOX }: { figure: OrderFigure; box?: number }) {
  const palette = usePalette();
  const scale = box / FIGURE_BOX;
  const r = ORDER_RADIUS[figure.size] * scale;
  const notch = Math.max(2, r * 0.14);
  return (
    <View style={[kit.center, { width: box, height: box }]}>
      <View style={{ width: r * 2, height: r * 2, transform: [{ rotate: `${figure.rotation}deg` }] }}>
        <Shape shape={figure.shape} color={COLOUR_HEX[figure.colour]} size={r * 2} />
        <View
          style={{
            position: 'absolute',
            left: r - notch,
            top: r - r * 0.6 - notch,
            width: notch * 2,
            height: notch * 2,
            borderRadius: notch,
            backgroundColor: palette.surface,
          }}
        />
      </View>
    </View>
  );
});

export function ArcticOrderTask({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const rounds = session.order;
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<Partial<Record<OrderAttribute, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [rightCount, setRight] = useState(0);
  const correct = useRef(0);
  const timedOut = useRef(0);
  const locked = useRef(false);
  const settled = useRef(false);
  const round = rounds[Math.min(index, rounds.length - 1)];

  const finish = () => {
    if (settled.current) return;
    settled.current = true;
    onDone(
      correct.current * (ARCTIC_CEILINGS.order / ORDER_ROUNDS),
      `${correct.current} of ${rounds.length} right, ${timedOut.current} out of time.`,
    );
  };

  const settle = (figure: OrderFigure | null) => {
    if (locked.current || settled.current) return;
    locked.current = true;
    const right = figure !== null && sameOrderFigure(figure, round.answer);
    if (right) {
      correct.current += 1;
      setRight(correct.current);
    }
    else if (figure === null) timedOut.current += 1;
    if (right) hapticCorrect();
    else hapticWrong();
    setMessage(
      right
        ? 'Right.'
        : `${figure === null ? 'Time. ' : 'Not that one. '}The next figure was a ${describeOrderFigure(round.answer)}.`,
    );
    later(() => {
      locked.current = false;
      setChoice({});
      setMessage(null);
      if (index + 1 >= rounds.length) {
        finish();
        return;
      }
      setIndex(index + 1);
    }, 1200);
  };
  const secondsLeft = useCountdown(ORDER_SECONDS, () => settle(null), index);

  const shape = ORDER_SHAPES.find((value) => value === choice.shape);
  const colour = ORDER_COLOURS.find((value) => value === choice.colour);
  const size = ORDER_SIZES.find((value) => value === choice.size);
  const rotation = ORDER_ROTATIONS.find((value) => String(value) === choice.rotation);
  const built: OrderFigure | null = shape && colour && size && rotation !== undefined ? { shape, colour, size, rotation } : null;

  const menus: { attribute: OrderAttribute; label: string; options: readonly string[] }[] = [
    { attribute: 'shape', label: 'Shape', options: ORDER_SHAPES },
    { attribute: 'colour', label: 'Colour', options: ORDER_COLOURS },
    { attribute: 'size', label: 'Size', options: ORDER_SIZES },
    { attribute: 'rotation', label: 'Rotation', options: ORDER_ROTATIONS.map(String) },
  ];

  return (
    <View style={kit.game}>
      <View style={kit.between}>
        <Prompt>Build the fifth figure. The notch marks the top.</Prompt>
        <Clock seconds={secondsLeft} />
      </View>
      <View style={styles.figures}>
        {round.shown.map((figure, i) => (
          <View
            key={i}
            accessible
            accessibilityRole="image"
            accessibilityLabel={`Figure ${i + 1}: ${describeOrderFigure(figure)}`}
            style={[styles.figureCell, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <FigureArt figure={figure} box={56} />
          </View>
        ))}
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={built ? `Your figure: ${describeOrderFigure(built)}` : 'Your figure, not built yet'}
          style={[styles.figureCell, { backgroundColor: palette.tintSoft, borderColor: palette.tint }]}>
          {built ? <FigureArt figure={built} box={56} /> : <Text style={[styles.question, { color: palette.tint }]}>?</Text>}
        </View>
      </View>
      {menus.map((menu) => (
        <View key={menu.attribute} style={styles.menu}>
          <Label>{menu.label}</Label>
          <View style={kit.wrap} accessibilityRole="radiogroup" accessibilityLabel={menu.label}>
            {menu.options.map((option) => (
              <Choice
                key={option}
                label={menu.attribute === 'rotation' ? `${option}°` : option}
                accessibilityLabel={`${menu.label} ${menu.attribute === 'rotation' ? `${option} degrees` : option}`}
                selected={choice[menu.attribute] === option}
                onPress={() => setChoice((current) => ({ ...current, [menu.attribute]: option }))}
                height={44}
                style={styles.option}
              />
            ))}
          </View>
        </View>
      ))}
      <Choice label="Submit figure" selected={!!built} disabled={!built} onPress={() => built && settle(built)} height={52} />
      <Meta>
        Round {Math.min(index + 1, ORDER_ROUNDS)} of {rounds.length} · {rightCount} right
      </Meta>
      <Feedback text={message} />
    </View>
  );
}

/* ------------------------------------------------------------------- Balance */

function Pan({ counts, empty = false }: { counts: PanCounts; empty?: boolean }) {
  const palette = usePalette();
  return (
    <View style={[styles.pan, { borderColor: palette.border }]}>
      {empty ? (
        <Text style={[styles.panEmpty, { color: palette.faint }]}>?</Text>
      ) : (
        BALANCE_SHAPES.flatMap((shape, shapeIndex) =>
          Array.from({ length: counts[shapeIndex] }, (_, i) => (
            <Shape key={`${shape}-${i}`} shape={shape} color={palette.text} size={16} />
          )),
        )
      )}
    </View>
  );
}

export function ArcticBalanceTask({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const rounds = session.balance;
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<PanCounts>([0, 0, 0]);
  const [message, setMessage] = useState<string | null>(null);
  const [rightCount, setRight] = useState(0);
  const correct = useRef(0);
  const timedOut = useRef(0);
  const locked = useRef(false);
  const settled = useRef(false);
  const round = rounds[Math.min(index, rounds.length - 1)];

  const finish = () => {
    if (settled.current) return;
    settled.current = true;
    onDone(
      correct.current * (ARCTIC_CEILINGS.balance / BALANCE_ROUNDS),
      `${correct.current} of ${rounds.length} right, ${timedOut.current} out of time.`,
    );
  };

  const settle = (pan: PanCounts | null) => {
    if (locked.current || settled.current) return;
    locked.current = true;
    const right = pan !== null && samePan(pan, round.answer);
    if (right) {
      correct.current += 1;
      setRight(correct.current);
    }
    else if (pan === null) timedOut.current += 1;
    if (right) hapticCorrect();
    else hapticWrong();
    setMessage(right ? 'Balanced.' : `${pan === null ? 'Time. ' : 'Not balanced. '}It needed ${describePan(round.answer)}.`);
    later(() => {
      locked.current = false;
      setChoice([0, 0, 0]);
      setMessage(null);
      if (index + 1 >= rounds.length) {
        finish();
        return;
      }
      setIndex(index + 1);
    }, 1200);
  };
  const secondsLeft = useCountdown(BALANCE_SECONDS, () => settle(null), index);

  const total = choice[0] + choice[1] + choice[2];
  const setCount = (shapeIndex: number, delta: number) =>
    setChoice((current) => {
      const next: PanCounts = [current[0], current[1], current[2]];
      next[shapeIndex] = Math.max(0, Math.min(BALANCE_MAX_PER_SHAPE, next[shapeIndex] + delta));
      return next;
    });

  return (
    <View style={kit.game}>
      <View style={kit.between}>
        <Prompt>Balance the last scale, up to {BALANCE_MAX_PER_SHAPE} of each shape.</Prompt>
        <Clock seconds={secondsLeft} />
      </View>
      {round.scales.map((scale, i) => (
        <View
          key={i}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Scale ${i + 1}: ${describePan(scale.left)} balances ${describePan(scale.right)}`}
          style={styles.scale}>
          <Pan counts={scale.left} />
          <Text style={[styles.equals, { color: palette.textSecondary }]}>=</Text>
          <Pan counts={scale.right} />
        </View>
      ))}
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`To balance: ${describePan(round.given)} against ${total === 0 ? 'the empty pan' : describePan(choice)}`}
        style={[styles.scale, styles.scaleOpen, { backgroundColor: palette.tintSoft }]}>
        <Pan counts={round.given} />
        <Text style={[styles.equals, { color: palette.tint }]}>=</Text>
        <Pan counts={choice} empty={total === 0} />
      </View>
      {BALANCE_SHAPES.map((shape, shapeIndex) => (
        <View key={shape} style={[kit.row, styles.counter]}>
          <View style={[kit.row, styles.counterLabel]}>
            <Shape shape={shape} color={palette.text} size={18} />
            <Text style={[styles.counterText, { color: palette.text }]}>
              {choice[shapeIndex]} {shape}
              {choice[shapeIndex] === 1 ? '' : 's'}
            </Text>
          </View>
          <Choice
            label="−"
            accessibilityLabel={`One less ${shape}`}
            disabled={choice[shapeIndex] <= 0}
            onPress={() => setCount(shapeIndex, -1)}
            height={44}
            style={styles.step}
          />
          <Choice
            label="+"
            accessibilityLabel={`One more ${shape}`}
            disabled={choice[shapeIndex] >= BALANCE_MAX_PER_SHAPE}
            onPress={() => setCount(shapeIndex, 1)}
            height={44}
            style={styles.step}
          />
        </View>
      ))}
      <Choice label="Balance it" selected={total > 0} disabled={total === 0} onPress={() => settle(choice)} height={52} />
      <Meta>
        Round {Math.min(index + 1, BALANCE_ROUNDS)} of {rounds.length} · {rightCount} right
      </Meta>
      <Feedback text={message} />
    </View>
  );
}

/* ---------------------------------------------------------------- Team Sales */

export function ArcticTeamSalesTask({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const sales = session.sales;
  const [history, setHistory] = useState<{ you: SalesPrice; them: SalesPrice }[]>([]);
  const [totals, setTotals] = useState({ mine: 0, theirs: 0 });
  const yours = useRef<SalesPrice[]>([]);
  const mine = useRef(0);
  const theirs = useRef(0);
  const settled = useRef(false);

  const price = (choice: SalesPrice) => {
    if (settled.current) return;
    const round = yours.current.length;
    if (round >= SALES_ROUNDS) return;
    const reply = salesReply(sales, round, yours.current);
    yours.current.push(choice);
    const [a, b] = SALES_PAYOFFS[choice][reply];
    mine.current += a;
    theirs.current += b;
    setTotals({ mine: mine.current, theirs: theirs.current });
    setHistory((current) => [...current, { you: choice, them: reply }]);
    if (round + 1 >= SALES_ROUNDS) {
      settled.current = true;
      const highs = yours.current.filter((entry) => entry === 'high').length;
      later(
        () =>
          onDone(
            scoreSales(mine.current, theirs.current),
            `Priced high ${highs} of ${SALES_ROUNDS} rounds. You ${mine.current}, the other team ${theirs.current}, company ${
              mine.current + theirs.current
            }. They were playing ${SALES_STRATEGY_NAMES[sales.strategy]}.`,
          ),
        900,
      );
    }
  };

  const round = history.length;
  return (
    <View style={kit.game}>
      <Prompt>Both high: 8 each. One low: low gets 12, high gets 2. Both low: 4 each.</Prompt>
      <View style={kit.row}>
        {[
          { label: 'You', value: totals.mine },
          { label: 'Them', value: totals.theirs },
          { label: 'Company', value: totals.mine + totals.theirs },
        ].map((stat) => (
          <View key={stat.label} style={[kit.flex, styles.salesStat]}>
            <Label center>{stat.label}</Label>
            <Big size={32} label={`${stat.label} ${stat.value}`}>
              {stat.value}
            </Big>
          </View>
        ))}
      </View>
      <View style={kit.row}>
        <Choice label="Price high" disabled={round >= SALES_ROUNDS} onPress={() => price('high')} height={64} style={kit.flex} />
        <Choice label="Price low" disabled={round >= SALES_ROUNDS} onPress={() => price('low')} height={64} style={kit.flex} />
      </View>
      <Feedback
        text={
          round >= SALES_ROUNDS
            ? 'All rounds played.'
            : `Round ${round + 1} of ${SALES_ROUNDS}${
                round > 0 ? `. Last round: you ${history[round - 1].you}, they ${history[round - 1].them}` : ''
              }.`
        }
      />
      {history.length > 0 ? (
        <View style={styles.table}>
          <View style={styles.tableRow}>
            {['Round', 'You', 'Them', 'Payoff'].map((head) => (
              <Text key={head} style={[styles.tableHead, { color: palette.textSecondary }]}>
                {head}
              </Text>
            ))}
          </View>
          {history.map((entry, i) => {
            const [a, b] = SALES_PAYOFFS[entry.you][entry.them];
            return (
              <View key={i} style={styles.tableRow}>
                <Text style={[styles.tableCell, { color: palette.text }]}>{i + 1}</Text>
                <Text style={[styles.tableCell, { color: palette.text }]}>{entry.you}</Text>
                <Text style={[styles.tableCell, { color: palette.text }]}>{entry.them}</Text>
                <Text style={[styles.tableCell, { color: palette.text }]}>
                  {a} / {b}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ Patterns */

/** One inductive tile: its shapes on their slots, with a dot or bar mark. */
export const TileArt = memo(function TileArt({ tile, size }: { tile: Tile; size: number }) {
  const palette = usePalette();
  const colour = COLOUR_HEX[tile.colour];
  const solid = tile.fill === 'solid';
  const unit = size / 100;
  // On a solid shape the mark is punched out in the card colour; on a hollow one it is drawn in the shape's own.
  const markColour = solid ? palette.surface : colour;
  return (
    <View style={{ width: size, height: size }}>
      {TILE_LAYOUTS[tile.count].map((slot, i) => {
        const r = slot.r * unit;
        return (
          <View key={i} style={{ position: 'absolute', left: slot.x * unit - r, top: slot.y * unit - r, width: r * 2, height: r * 2 }}>
            <Shape shape={tile.shape} color={colour} size={r * 2} fill={solid ? 'solid' : 'hollow'} />
            {tile.mark === 'dot' ? (
              <View
                style={{
                  position: 'absolute',
                  left: r - r * 0.26,
                  top: r - r * 0.26,
                  width: r * 0.52,
                  height: r * 0.52,
                  borderRadius: r * 0.26,
                  backgroundColor: markColour,
                }}
              />
            ) : tile.mark === 'bar' ? (
              <View
                style={{
                  position: 'absolute',
                  left: r - r * 0.42,
                  top: r - r * 0.11,
                  width: r * 0.84,
                  height: r * 0.22,
                  backgroundColor: markColour,
                }}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
});

export function ArcticPatternsTask({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const items = session.patterns;
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [width, setWidth] = useState(300);
  const [rightCount, setRight] = useState(0);
  const correct = useRef(0);
  const timedOut = useRef(0);
  const locked = useRef(false);
  const settled = useRef(false);
  const item = items[Math.min(index, items.length - 1)];

  const finish = () => {
    if (settled.current) return;
    settled.current = true;
    onDone(
      correct.current * (ARCTIC_CEILINGS.patterns / PATTERNS_COUNT),
      `${correct.current} of ${items.length} right, ${timedOut.current} out of time.`,
    );
  };

  const settle = (id: string | null) => {
    if (locked.current || settled.current) return;
    locked.current = true;
    const right = id === item.answerId;
    if (right) {
      correct.current += 1;
      setRight(correct.current);
    }
    else if (id === null) timedOut.current += 1;
    if (right) hapticCorrect();
    else hapticWrong();
    setPicked(id ?? '');
    setMessage(right ? 'Right.' : `${id === null ? 'Time. ' : 'Not that one. '}${item.ruleText}`);
    later(() => {
      locked.current = false;
      setPicked(null);
      setMessage(null);
      if (index + 1 >= items.length) {
        finish();
        return;
      }
      setIndex(index + 1);
    }, 1100);
  };
  const secondsLeft = useCountdown(PATTERNS_SECONDS, () => settle(null), index);
  const tileSize = Math.floor((width - Spacing.two * 2) / 3) - Spacing.two * 2;

  return (
    <View style={kit.game}>
      <View style={kit.between}>
        <Prompt>Eight tiles follow one rule. Pick the one that breaks it.</Prompt>
        <Clock seconds={secondsLeft} />
      </View>
      <View style={styles.tiles} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {item.tiles.map((tile, i) => {
          const isAnswer = picked !== null && tile.id === item.answerId;
          const wrong = picked === tile.id && !isAnswer;
          return (
            <Pressable
              key={tile.id}
              accessibilityRole="button"
              accessibilityLabel={`Tile ${i + 1}: ${describeTile(tile)}`}
              onPress={() => settle(tile.id)}
              style={({ pressed }) => [
                styles.tile,
                {
                  backgroundColor: wrong ? palette.dangerSoft : isAnswer ? palette.tintSoft : palette.surface,
                  borderColor: palette.border,
                },
                pressed && styles.pressed,
              ]}>
              <TileArt tile={tile} size={Math.max(48, tileSize)} />
            </Pressable>
          );
        })}
      </View>
      <Meta>
        Item {Math.min(index + 1, PATTERNS_COUNT)} of {items.length} · {rightCount} right
      </Meta>
      <Feedback text={message} />
    </View>
  );
}

/* ---------------------------------------------------------------- Prediction */

/** Trials in each stretch between swaps. */
const PREDICTION_PHASE_SIZES = [0, ...PREDICTION_SWAPS, PREDICTION_TRIALS + 1]
  .slice(1)
  .map((end, i) => end - [1, ...PREDICTION_SWAPS][i]);

export function ArcticPredictionTask({ session, onDone }: Props) {
  const later = useTimeouts();
  const trials = session.prediction.trials;
  const [index, setIndex] = useState(0);
  const [hits, setHits] = useState(0);
  const [feedback, setFeedback] = useState<{ door: number; paid: boolean } | null>(null);
  const hitsRef = useRef(0);
  const bestPicks = useRef<number[]>(PREDICTION_PHASE_SIZES.map(() => 0));
  const locked = useRef(false);
  const settled = useRef(false);

  const choose = (door: number) => {
    if (locked.current || settled.current || index >= trials.length) return;
    locked.current = true;
    const trial = trials[index];
    const paid = trial.pays[door];
    if (paid) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
    }
    if (door === trial.best) bestPicks.current[predictionPhase(index + 1)] += 1;
    setFeedback({ door, paid });
    later(() => {
      locked.current = false;
      setFeedback(null);
      if (index + 1 >= trials.length) {
        settled.current = true;
        const phases = bestPicks.current.map((picks, i) => `${picks} of ${PREDICTION_PHASE_SIZES[i]}`).join(', ');
        onDone(
          scorePrediction(hitsRef.current),
          `${hitsRef.current} hits of ${PREDICTION_TRIALS}. Picked the best door on ${phases} trials across the three stretches.`,
        );
        return;
      }
      setIndex(index + 1);
    }, 550);
  };

  return (
    <View style={kit.game}>
      <Prompt>One door pays more often, and it changes. Pick a door.</Prompt>
      <View style={kit.row}>
        {Array.from({ length: PREDICTION_DOORS }, (_, door) => {
          const mine = feedback?.door === door;
          return (
            <Choice
              key={door}
              label={`Door ${door + 1}`}
              detail={mine ? (feedback?.paid ? 'paid' : 'nothing') : ' '}
              tone={mine ? (feedback?.paid ? 'hit' : 'miss') : 'idle'}
              onPress={() => choose(door)}
              height={140}
              style={kit.flex}
            />
          );
        })}
      </View>
      <Meta>
        Trial {Math.min(index + 1, PREDICTION_TRIALS)} of {PREDICTION_TRIALS} · {hits} paid
        {feedback ? ` · door ${feedback.door + 1} ${feedback.paid ? 'paid' : 'paid nothing'}` : ''}
      </Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  clock: {
    fontSize: 22,
    fontWeight: '700',
    ...Tabular,
  },
  balloonStage: {
    height: 208,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balloon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  balloonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  arrows: {
    height: 136,
    borderRadius: Radius.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  seqGrid: {
    gap: Spacing.three,
    alignSelf: 'center',
  },
  cell: {
    width: 64,
    height: 64,
    borderRadius: Radius.small,
  },
  ticketBoard: {
    borderRadius: Radius.card,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  reminder: {
    fontSize: 12,
    textAlign: 'center',
  },
  ticketHalf: {
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticket: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  ticketNumber: {
    fontSize: 36,
    fontWeight: '700',
    ...Tabular,
  },
  dial: {
    alignSelf: 'center',
    width: DIAL,
    height: DIAL,
    borderRadius: DIAL / 2,
    borderWidth: 2,
  },
  dialDot: {
    position: 'absolute',
    width: DIAL_DOT,
    height: DIAL_DOT,
    borderRadius: DIAL_DOT / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
    borderColor: 'transparent',
  },
  dialNumber: {
    fontSize: 15,
    fontWeight: '700',
    ...Tabular,
  },
  tokenGrid: {
    alignSelf: 'center',
    gap: Spacing.two,
  },
  tokenCell: {
    width: 64,
    height: 64,
  },
  tokenBox: {
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  token: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  tokenMark: {
    fontSize: 26,
    fontWeight: '700',
  },
  unit: {
    fontSize: 16,
    fontWeight: '600',
  },
  power: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  powerFill: {
    height: 12,
  },
  figures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'center',
  },
  figureCell: {
    width: 60,
    height: 60,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  question: {
    fontSize: 24,
    fontWeight: '700',
  },
  menu: {
    gap: Spacing.two,
  },
  option: {
    flexGrow: 1,
    minWidth: 64,
  },
  scale: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  scaleOpen: {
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
    gap: 4,
    padding: Spacing.two,
    borderBottomWidth: 2,
  },
  panEmpty: {
    fontSize: 18,
    fontWeight: '700',
  },
  equals: {
    fontSize: 20,
    fontWeight: '700',
  },
  counter: {
    alignItems: 'center',
  },
  counterLabel: {
    flex: 1,
    alignItems: 'center',
  },
  counterText: {
    fontSize: 15,
    fontWeight: '600',
    ...Tabular,
  },
  step: {
    width: 56,
  },
  salesStat: {
    alignItems: 'center',
  },
  table: {
    gap: 2,
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableHead: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  tableCell: {
    flex: 1,
    fontSize: 13,
    ...Tabular,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  tile: {
    width: '31%',
    flexGrow: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
