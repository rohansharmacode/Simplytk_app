import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { pct } from '@/lib/batteries/runner';
import { FACE_EMOTION_LABELS, FACE_EMOTIONS, type FaceEmotion } from '@/lib/batteries/faces-bank';
import {
  applyTowerMove,
  CARDS_DRAWS,
  CARDS_START_BALANCE,
  DOTS_GRID,
  DOTS_MS,
  EASY_HARD_ROUNDS,
  EASY_TASK,
  FACES_TRIALS,
  facesReadout,
  FRACTIONS_MS,
  HARD_TASK,
  hardChoiceRates,
  isGoodDeck,
  KEYPRESSES_REST_SECONDS,
  KEYPRESSES_ROUNDS,
  KEYPRESSES_SECONDS,
  LENGTHS_TRIALS,
  MAGNITUDES_TRIALS,
  MONEY_COMPLETION_POINTS,
  MONEY_ENDOWMENT,
  MONEY_EXCHANGES,
  MONEY_MULTIPLIER,
  partnerReturn,
  scoreCards,
  scoreEasyHard,
  scoreFaces,
  scoreKeypresses,
  scoreStop,
  scoreTowers,
  STOP_RED_COUNT,
  STOP_SHOW_MS,
  STOP_TRIALS,
  TOWER_COLOURS,
  TOWER_PEG_CAPACITIES,
  TOWERS_PUZZLES,
  TOWERS_SECONDS,
  towerStatesEqual,
  type FacesAnswer,
  type LengthKind,
  type PymetricsSession,
  type Side,
  type TowerState,
} from '@/lib/batteries/pymetrics-games';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { FACE_IMAGES } from './face-images';
import { Big, Choice, Feedback, kit, Label, Meta, Prompt, TapPad, useCountdown, useLatest, useTimeouts, type Tone } from './kit';
import type { SubGameProps } from './battery-runner';

/** The nine Pymetrics-Style Games, as on simplytk.com/pymetrics-style-games. */

type Props = SubGameProps<PymetricsSession>;

/** How long a solved or timed out board stays before the next puzzle. */
const REVEAL_MS = 900;

/* -------------------------------------------------------------------- Towers */

/** Disc fills by colour name: content colours, the same in light and dark. */
const DISC_INK: Record<string, string> = {
  red: '#EF4444',
  blue: '#3B82F6',
  green: '#10B981',
  yellow: '#FBBF24',
  purple: '#8B5CF6',
};

function describePeg(peg: number[]): string {
  if (peg.length === 0) return 'empty';
  return peg.map((disc, i) => `${TOWER_COLOURS[disc]}${i === peg.length - 1 ? ' on top' : ''}`).join(', ');
}

function TowerBoard({
  state,
  selected,
  onPeg,
  compact = false,
}: {
  state: TowerState;
  selected?: number | null;
  onPeg?: (peg: number) => void;
  compact?: boolean;
}) {
  const palette = usePalette();
  const disc = compact ? 12 : 22;
  const gap = 4;
  return (
    <View style={styles.pegs}>
      {state.map((peg, index) => {
        const capacity = TOWER_PEG_CAPACITIES[index];
        const content = (
          <>
            <View style={[styles.rodArea, { height: capacity * (disc + gap) + 8, width: compact ? 40 : 64 }]}>
              <View style={[styles.rod, { backgroundColor: palette.border }]} />
              {peg.map((d) => (
                <View
                  key={d}
                  style={[
                    styles.disc,
                    { height: disc, width: compact ? 34 : 56, marginTop: gap, backgroundColor: DISC_INK[TOWER_COLOURS[d]] },
                  ]}
                />
              ))}
            </View>
            <View style={[styles.pegBase, { width: compact ? 40 : 64, backgroundColor: palette.textSecondary }]} />
          </>
        );
        if (!onPeg) {
          return (
            <View
              key={index}
              accessible
              accessibilityRole="image"
              accessibilityLabel={`Target peg ${index + 1}: ${describePeg(peg)}`}
              style={styles.pegItem}>
              {content}
            </View>
          );
        }
        const isSelected = selected === index;
        return (
          <Pressable
            key={index}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`Peg ${index + 1}, holds ${capacity}: ${describePeg(peg)}${
              isSelected ? '. Selected, pick a peg to drop on' : ''
            }`}
            onPress={() => onPeg(index)}
            style={({ pressed }) => [
              styles.pegItem,
              styles.pegButton,
              { backgroundColor: isSelected ? palette.tintSoft : palette.muted },
              pressed && styles.pressed,
            ]}>
            {content}
            <Text style={[styles.pegNumber, { color: palette.textSecondary }]}>{index + 1}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PymetricsTowersGame({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const puzzles = session.towers;
  const [index, setIndex] = useState(0);
  const [state, setState] = useState<TowerState>(() => puzzles[0].start);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [points, setPoints] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const movesRef = useRef(0);
  const pointsRef = useRef(0);
  const settled = useRef(false);
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const firstMoveAt = useRef<number | null>(null);
  const results = useRef<{ solved: boolean; optimal: boolean; firstMoveMs: number | null }[]>([]);
  const puzzle = puzzles[index];

  const finishPuzzle = (solved: boolean) => {
    if (settled.current) return;
    settled.current = true;
    const used = movesRef.current;
    const earned = scoreTowers(used, puzzle.optimal, solved);
    pointsRef.current += earned;
    setPoints(pointsRef.current);
    results.current.push({
      solved,
      optimal: solved && used <= puzzle.optimal,
      firstMoveMs: firstMoveAt.current === null ? null : firstMoveAt.current - startedAt.current,
    });
    setSelected(null);
    if (solved) hapticCorrect();
    else hapticWrong();
    setMessage(
      solved
        ? `Solved in ${used}. Fewest possible: ${puzzle.optimal}. ${earned} point${earned === 1 ? '' : 's'}.`
        : `Out of time. Fewest possible was ${puzzle.optimal}.`,
    );
    later(() => {
      if (index + 1 >= puzzles.length) {
        const done = results.current;
        const thought = done.filter((r) => r.firstMoveMs !== null).map((r) => r.firstMoveMs as number);
        const meanThought = thought.length === 0 ? 0 : thought.reduce((a, b) => a + b, 0) / thought.length / 1000;
        onDone(
          pointsRef.current,
          `${done.filter((r) => r.optimal).length} of ${puzzles.length} in the fewest moves, ${
            done.filter((r) => r.solved).length
          } solved. About ${meanThought.toFixed(1)}s of thinking before the first move.`,
        );
        return;
      }
      settled.current = false;
      movesRef.current = 0;
      firstMoveAt.current = null;
      startedAt.current = Date.now();
      setMoves(0);
      setMessage(null);
      setState(puzzles[index + 1].start);
      setIndex(index + 1);
    }, REVEAL_MS);
  };

  const secondsLeft = useCountdown(TOWERS_SECONDS, () => finishPuzzle(false), index);

  const clickPeg = (peg: number) => {
    if (settled.current) return;
    if (selected === null) {
      if (state[peg].length === 0) {
        setMessage('That peg is empty.');
        return;
      }
      setSelected(peg);
      setMessage(null);
      return;
    }
    if (selected === peg) {
      setSelected(null);
      return;
    }
    const next = applyTowerMove(state, { from: selected, to: peg });
    if (!next) {
      setMessage(`Peg ${peg + 1} is full.`);
      return;
    }
    if (firstMoveAt.current === null) firstMoveAt.current = Date.now();
    movesRef.current += 1;
    setMoves(movesRef.current);
    setState(next);
    setSelected(null);
    setMessage(null);
    if (towerStatesEqual(next, puzzle.target)) finishPuzzle(true);
  };

  return (
    <View style={kit.game}>
      <Prompt>Match the target in as few moves as you can. Pegs hold 5, 3 and 2.</Prompt>
      <View style={[styles.targetCard, { backgroundColor: palette.tintSoft }]}>
        <Label center>Target</Label>
        <TowerBoard state={puzzle.target} compact />
      </View>
      <TowerBoard state={state} selected={selected} onPeg={clickPeg} />
      <View style={kit.between}>
        <Meta>
          {index + 1}/{TOWERS_PUZZLES} · {moves} of {puzzle.optimal} moves · {points} points
        </Meta>
        <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </Text>
      </View>
      <Feedback text={message ?? (selected !== null ? `Holding the top disc of peg ${selected + 1}.` : null)} />
    </View>
  );
}

/* --------------------------------------------------------------------- Cards */

export function CardsGame({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const decks = session.cards;
  const [draws, setDraws] = useState(0);
  const [balance, setBalance] = useState(CARDS_START_BALANCE);
  const [last, setLast] = useState<{ label: number; win: number; loss: number } | null>(null);
  const drawn = useRef(decks.map(() => 0));
  const [drawnCounts, setDrawnCounts] = useState(() => decks.map(() => 0));
  const history = useRef<boolean[]>([]);
  const settled = useRef(false);

  const draw = (deckIndex: number) => {
    if (settled.current || draws >= CARDS_DRAWS) return;
    const deck = decks[deckIndex];
    const card = deck.cards[drawn.current[deckIndex]];
    if (!card) return;
    drawn.current[deckIndex] += 1;
    setDrawnCounts([...drawn.current]);
    history.current.push(isGoodDeck(deck.kind));
    const next = balance + card.win - card.loss;
    setBalance(next);
    setLast({ label: deck.label, win: card.win, loss: card.loss });
    const count = draws + 1;
    setDraws(count);
    if (count >= CARDS_DRAWS) {
      settled.current = true;
      const goodIn = (slice: boolean[]) => slice.filter(Boolean).length;
      later(() => {
        onDone(
          scoreCards(next),
          `Finished on ${next} from ${CARDS_START_BALANCE}. Good decks: ${goodIn(
            history.current.slice(0, 20),
          )} of the first 20 draws, ${goodIn(history.current.slice(-20))} of the last 20.`,
        );
      }, REVEAL_MS);
    }
  };

  const net = last ? last.win - last.loss : 0;
  return (
    <View style={kit.game}>
      <Prompt>Draw from any deck. Some decks are better than others. End with as much as you can.</Prompt>
      <Big label={`Balance ${balance}`}>{balance}</Big>
      <Meta center>
        Draw {Math.min(draws + 1, CARDS_DRAWS)}/{CARDS_DRAWS}
      </Meta>
      <View style={styles.grid2}>
        {decks.map((deck, index) => (
          <Choice
            key={deck.label}
            label={`Deck ${deck.label}`}
            detail={`${drawnCounts[index]} drawn`}
            accessibilityLabel={`Deck ${deck.label}, drawn ${drawnCounts[index]} times`}
            disabled={draws >= CARDS_DRAWS}
            onPress={() => draw(index)}
            height={96}
            style={styles.half}
          />
        ))}
      </View>
      <Text style={[styles.cardLine, { color: palette.text }]} accessibilityLiveRegion="polite">
        {last ? (
          <>
            Deck {last.label}: <Text style={{ color: palette.success }}>+{last.win}</Text>
            {last.loss > 0 ? (
              <>
                {' '}
                and <Text style={{ color: palette.danger }}>-{last.loss}</Text>
              </>
            ) : null}
            , net{' '}
            <Text style={[styles.bold, net < 0 && { color: palette.danger }]}>
              {net > 0 ? '+' : ''}
              {net}
            </Text>
            .
          </>
        ) : (
          'Tap a deck to draw.'
        )}
      </Text>
    </View>
  );
}

/* ---------------------------------------------------------------- Keypresses */

export function KeypressesGame({ onDone }: Props) {
  const [stage, setStage] = useState<'round' | 'rest' | 'done'>('round');
  const [round, setRound] = useState(0);
  const [count, setCount] = useState(0);
  const stageRef = useRef(stage);
  const countRef = useRef(0);
  const rounds = useRef<number[]>([]);

  const press = () => {
    if (stageRef.current !== 'round') return;
    countRef.current += 1;
    setCount(countRef.current);
  };

  const secondsLeft = useCountdown(
    stage === 'round' ? KEYPRESSES_SECONDS : KEYPRESSES_REST_SECONDS,
    () => {
      if (stageRef.current === 'round') {
        rounds.current.push(countRef.current);
        if (round + 1 >= KEYPRESSES_ROUNDS) {
          stageRef.current = 'done';
          setStage('done');
          const [first, second] = rounds.current;
          const total = rounds.current.reduce((a, b) => a + b, 0);
          const rate = (presses: number) => (presses / KEYPRESSES_SECONDS).toFixed(1);
          onDone(
            scoreKeypresses(total),
            `${first} then ${second} presses (${rate(first)} then ${rate(second)} a second)${
              first > 0 ? `, the second round ${pct(second / first)} of the first` : ''
            }.`,
          );
          return;
        }
        stageRef.current = 'rest';
        setStage('rest');
        return;
      }
      if (stageRef.current === 'rest') {
        countRef.current = 0;
        setCount(0);
        setRound((r) => r + 1);
        stageRef.current = 'round';
        setStage('round');
      }
    },
    `${stage}-${round}`,
    stage !== 'done',
  );

  return (
    <View style={kit.game}>
      <Prompt>
        Tap as fast as you can. {KEYPRESSES_ROUNDS} rounds of {KEYPRESSES_SECONDS}s.
      </Prompt>
      <TapPad onTap={press} label={stage === 'round' ? 'Press' : 'Resting'} tone={stage === 'round' ? 'live' : 'idle'} height={220}>
        {stage === 'round' ? count : stage === 'rest' ? 'rest' : 'done'}
      </TapPad>
      <View style={kit.between}>
        <Meta>
          Round {Math.min(round + 1, KEYPRESSES_ROUNDS)}/{KEYPRESSES_ROUNDS}
          {stage === 'rest' ? ' · next in' : ''}
        </Meta>
        <ClockText seconds={secondsLeft} />
      </View>
    </View>
  );
}

function ClockText({ seconds, tenths }: { seconds: number; tenths?: boolean }) {
  const palette = usePalette();
  return (
    <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel={`${Math.ceil(seconds)} seconds left`}>
      {tenths ? seconds.toFixed(1) : seconds}s
    </Text>
  );
}

/** Tenths of a second left on a clock that restarts with `resetKey`. */
function useTenths(ms: number, resetKey: number | string, active: boolean) {
  // Tagged with its clock, so a reset shows the full time without setting state in the effect.
  const [clock, setClock] = useState({ key: resetKey, left: ms });
  useEffect(() => {
    if (!active) return;
    const started = Date.now();
    const tick = setInterval(() => setClock({ key: resetKey, left: Math.max(0, ms - (Date.now() - started)) }), 100);
    return () => clearInterval(tick);
  }, [ms, resetKey, active]);
  const left = clock.key === resetKey ? clock.left : ms;
  return Math.ceil(left / 100) / 10;
}

/* -------------------------------------------------------------- Easy or Hard */

export function EasyHardGame({ session, onDone }: Props) {
  const later = useTimeouts();
  const rounds = session.easyHard;
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<'choose' | 'task' | 'outcome'>('choose');
  const [hard, setHard] = useState(false);
  const [presses, setPresses] = useState(0);
  const [earned, setEarned] = useState(0);
  const [outcome, setOutcome] = useState('');
  const stageRef = useRef(stage);
  const pressesRef = useRef(0);
  const earnedRef = useRef(0);
  const choices = useRef<{ probability: number; hard: boolean }[]>([]);
  const round = rounds[index];
  const task = hard ? HARD_TASK : EASY_TASK;

  const choose = (pickHard: boolean) => {
    if (stageRef.current !== 'choose') return;
    stageRef.current = 'task';
    choices.current.push({ probability: round.probability, hard: pickHard });
    pressesRef.current = 0;
    setPresses(0);
    setHard(pickHard);
    setStage('task');
  };

  const settle = (completed: boolean) => {
    if (stageRef.current !== 'task') return;
    stageRef.current = 'outcome';
    const reward = hard ? round.hardReward : round.easyReward;
    const paid = completed && round.pays;
    if (paid) {
      earnedRef.current += reward;
      setEarned(earnedRef.current);
    }
    setOutcome(
      !completed
        ? 'Not enough presses in time. Nothing this round.'
        : paid
          ? `Completed, and it paid: +${reward.toFixed(2)}.`
          : 'Completed, but this one did not pay out.',
    );
    setStage('outcome');
    later(() => {
      if (index + 1 >= rounds.length) {
        const rates = hardChoiceRates(choices.current)
          .filter((entry) => entry.rate !== null)
          .map((entry) => `${pct(entry.rate as number)} at ${pct(entry.probability)}`);
        onDone(scoreEasyHard(earnedRef.current), `Earned ${earnedRef.current.toFixed(2)}. Chose hard ${rates.join(', ')}.`);
        return;
      }
      setIndex(index + 1);
      stageRef.current = 'choose';
      setStage('choose');
    }, 1400);
  };
  const settleLatest = useLatest(settle);

  const press = () => {
    if (stageRef.current !== 'task') return;
    pressesRef.current += 1;
    setPresses(pressesRef.current);
    if (pressesRef.current >= task.presses) settleLatest.current(true);
  };

  useEffect(() => {
    if (stage !== 'task') return;
    const end = setTimeout(() => settleLatest.current(false), task.seconds * 1000);
    return () => clearTimeout(end);
  }, [stage, task.seconds, settleLatest]);
  const tenths = useTenths(task.seconds * 1000, `${index}-${stage}`, stage === 'task');

  return (
    <View style={kit.game}>
      <Prompt>Pick easy or hard. A finished task pays only if the round&apos;s chance comes in.</Prompt>
      {stage === 'choose' ? (
        <>
          <Label center>Chance it pays</Label>
          <Big label={`${pct(round.probability)} chance it pays`}>{pct(round.probability)}</Big>
          <View style={kit.row}>
            <Choice
              label={`Easy: ${round.easyReward.toFixed(2)}`}
              detail={`${EASY_TASK.presses} presses in ${EASY_TASK.seconds}s`}
              onPress={() => choose(false)}
              height={88}
              style={kit.flex}
            />
            <Choice
              label={`Hard: ${round.hardReward.toFixed(2)}`}
              detail={`${HARD_TASK.presses} presses in ${HARD_TASK.seconds}s`}
              onPress={() => choose(true)}
              height={88}
              style={kit.flex}
            />
          </View>
        </>
      ) : stage === 'task' ? (
        <>
          <TapPad onTap={press} label="Press" tone="live" height={200}>
            {`${presses} / ${task.presses}`}
          </TapPad>
          <View style={kit.between}>
            <Meta>{hard ? 'Hard' : 'Easy'}</Meta>
            <ClockText seconds={tenths} tenths />
          </View>
        </>
      ) : (
        <Feedback text={outcome} />
      )}
      <Meta>
        Round {index + 1}/{EASY_HARD_ROUNDS} · earned {earned.toFixed(2)}
      </Meta>
    </View>
  );
}

/* ------------------------------------------------------------------- Lengths */

export function LengthsGame({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const trials = session.lengths;
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; right: boolean } | null>(null);
  const [correct, setCorrect] = useState(0);
  const locked = useRef(false);
  const correctRef = useRef(0);
  const results = useRef<boolean[]>([]);
  const trial = trials[index];

  const answer = (kind: LengthKind) => {
    if (locked.current || !trial) return;
    locked.current = true;
    const right = trial.kind === kind;
    results.current.push(right);
    if (right) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
    }
    setFeedback({
      text: right ? (trial.reward > 0 ? `Right, and it paid ${trial.reward}p.` : 'Right.') : `Wrong, that one was ${trial.kind}.`,
      right,
    });
    later(() => {
      locked.current = false;
      setFeedback(null);
      if (index + 1 >= trials.length) {
        const share = (slice: boolean[]) => pct(slice.filter(Boolean).length / slice.length);
        onDone(
          correctRef.current,
          `${correctRef.current} of ${trials.length}. ${share(results.current.slice(0, 10))} right in the first ten, ${share(
            results.current.slice(-10),
          )} in the last ten.`,
        );
        return;
      }
      setIndex(index + 1);
    }, 650);
  };

  return (
    <View style={kit.game}>
      <Prompt>Long or short? Learn the reference from the feedback.</Prompt>
      <View style={styles.lengthStage}>
        {trial ? (
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel="A horizontal bar"
            style={[styles.lengthBar, { width: `${trial.scale * 60}%`, backgroundColor: palette.tint }]}
          />
        ) : null}
      </View>
      <View style={kit.row}>
        <Choice label="Short" onPress={() => answer('short')} height={64} style={kit.flex} />
        <Choice label="Long" onPress={() => answer('long')} height={64} style={kit.flex} />
      </View>
      <Feedback text={feedback?.text ?? null} tone={feedback ? (feedback.right ? 'hit' : 'miss') : 'idle'} />
      <Meta>
        {Math.min(index + 1, LENGTHS_TRIALS)}/{LENGTHS_TRIALS} · {correct} right
      </Meta>
    </View>
  );
}

/* ---------------------------------------------------------------- Magnitudes */

const DOT_YELLOW = '#FBBF24';
const DOT_BLUE = '#3B82F6';
const DOT_PANEL = 132;

function DotsPanel({ cells }: { cells: { x: number; y: number; yellow: boolean }[] }) {
  const unit = DOT_PANEL / DOTS_GRID;
  const size = unit * 0.56;
  return (
    <View style={{ width: DOT_PANEL, height: DOT_PANEL }}>
      {cells.map((cell, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: cell.x * unit - size / 2,
            top: cell.y * unit - size / 2,
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: cell.yellow ? DOT_YELLOW : DOT_BLUE,
          }}
        />
      ))}
    </View>
  );
}

function FractionPanel({ n, d }: { n: number; d: number }) {
  const palette = usePalette();
  return (
    <View style={kit.center}>
      <Text style={[styles.fraction, { color: palette.text }]}>{n}</Text>
      <View style={[styles.fractionBar, { backgroundColor: palette.text }]} />
      <Text style={[styles.fraction, { color: palette.text }]}>{d}</Text>
    </View>
  );
}

export function MagnitudesGame({ session, onDone }: Props) {
  const later = useTimeouts();
  const trials = session.magnitudes;
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<Tone>('idle');
  const answered = useRef(false);
  const tally = useRef({ dots: [0, 0], fractions: [0, 0], late: 0 });
  const done = useLatest(onDone);
  const trial = trials[index];

  const next = useLatest(() =>
    later(() => {
      setFlash('idle');
      setIndex((i) => i + 1);
    }, 250),
  );

  useEffect(() => {
    if (index >= trials.length) {
      const t = tally.current;
      done.current(
        t.dots[0] + t.fractions[0],
        `Dots ${t.dots[0]} of ${t.dots[1]}, fractions ${t.fractions[0]} of ${t.fractions[1]}${
          t.late > 0 ? `, ${t.late} timed out` : ''
        }.`,
      );
      return;
    }
    answered.current = false;
    const current = trials[index];
    const deadline = setTimeout(
      () => {
        if (answered.current) return;
        answered.current = true;
        tally.current[current.kind][1] += 1;
        tally.current.late += 1;
        setFlash('late');
        next.current();
      },
      current.kind === 'dots' ? DOTS_MS : FRACTIONS_MS,
    );
    return () => clearTimeout(deadline);
  }, [index, trials, done, next]);

  const answer = (side: Side) => {
    if (!trial || answered.current) return;
    answered.current = true;
    const right = side === trial.answer;
    tally.current[trial.kind][1] += 1;
    if (right) tally.current[trial.kind][0] += 1;
    setFlash(right ? 'hit' : 'miss');
    next.current();
  };

  return (
    <View style={kit.game}>
      <Prompt>
        {trial?.kind === 'fractions' ? 'Pick the bigger fraction.' : 'Pick the larger share of yellow. Share, not count.'}
      </Prompt>
      <View style={kit.row}>
        {(['left', 'right'] as const).map((side) => (
          <Choice
            key={side}
            tone={flash}
            pressIn
            accessibilityLabel={
              trial
                ? trial.kind === 'dots'
                  ? `${side} panel, ${trial[side].yellow + trial[side].blue} dots`
                  : `${side}: ${trial[side].n} over ${trial[side].d}`
                : side
            }
            onPress={() => answer(side)}
            height={168}
            style={kit.flex}>
            {trial ? (
              trial.kind === 'dots' ? (
                <DotsPanel cells={trial[side].cells} />
              ) : (
                <FractionPanel n={trial[side].n} d={trial[side].d} />
              )
            ) : null}
          </Choice>
        ))}
      </View>
      <Meta>
        {Math.min(index + 1, MAGNITUDES_TRIALS)}/{MAGNITUDES_TRIALS} ·{' '}
        {trial?.kind === 'dots' ? `${DOTS_MS / 1000}s` : `${FRACTIONS_MS / 1000}s`} each
        {flash === 'late' ? ' · too slow' : flash === 'hit' ? ' · right' : flash === 'miss' ? ' · wrong' : ''}
      </Meta>
    </View>
  );
}

/* ---------------------------------------------------------------------- Stop */

const STOP_RED = '#EF4444';
const STOP_GREEN = '#10B981';

export function StopGame({ session, onDone }: Props) {
  const palette = usePalette();
  const trials = session.stop;
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [flash, setFlash] = useState<Tone>('idle');
  const responded = useRef<boolean[]>(trials.map(() => false));
  /** The most recent circle, which a press counts for until the next appears. */
  const current = useRef(-1);
  const onset = useRef(0);
  const reactions = useRef<number[]>([]);
  const done = useLatest(onDone);

  useEffect(() => {
    if (index >= trials.length) {
      const hits = trials.filter((t, i) => t.red && responded.current[i]).length;
      const falseAlarms = trials.filter((t, i) => !t.red && responded.current[i]).length;
      const list = reactions.current;
      const mean = list.length === 0 ? null : Math.round(list.reduce((a, b) => a + b, 0) / list.length);
      done.current(
        scoreStop(trials, responded.current),
        `${hits} of ${STOP_RED_COUNT} reds hit, ${falseAlarms} presses on green${mean !== null ? `, ${mean}ms to react` : ''}.`,
      );
      return;
    }
    let hide: ReturnType<typeof setTimeout> | undefined;
    const show = setTimeout(() => {
      current.current = index;
      onset.current = Date.now();
      setFlash('idle');
      setVisible(true);
      hide = setTimeout(() => {
        setVisible(false);
        setIndex(index + 1);
      }, STOP_SHOW_MS);
    }, trials[index].gapMs);
    return () => {
      clearTimeout(show);
      if (hide) clearTimeout(hide);
    };
  }, [index, trials, done]);

  const respond = () => {
    const at = current.current;
    if (at < 0 || at >= trials.length || responded.current[at]) return;
    responded.current[at] = true;
    if (trials[at].red) reactions.current.push(Date.now() - onset.current);
    setFlash(trials[at].red ? 'hit' : 'miss');
  };

  const trial = trials[Math.min(index, trials.length - 1)];
  return (
    <View style={kit.game}>
      <Prompt>Tap on red. Do nothing on green.</Prompt>
      <TapPad onTap={respond} label="Respond" tone={flash} height={220}>
        {visible ? (
          <View
            style={[styles.stopCircle, { backgroundColor: trial.red ? STOP_RED : STOP_GREEN }]}
            accessible
            accessibilityLabel={trial.red ? 'Red' : 'Green'}>
            <Text style={styles.stopText}>{trial.red ? 'Red' : 'Green'}</Text>
          </View>
        ) : (
          <Text style={[styles.dot, { color: palette.textSecondary }]}>·</Text>
        )}
      </TapPad>
      <Meta>
        {Math.min(index + 1, STOP_TRIALS)}/{STOP_TRIALS}
      </Meta>
    </View>
  );
}

/* ------------------------------------------------------------ Money Exchange */

function Stepper({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <View style={[kit.row, styles.stepper]}>
      <Choice label="−" accessibilityLabel={`Less, ${label}`} disabled={value <= 0} onPress={() => onChange(Math.max(0, value - 1))} style={styles.step} />
      <Big label={`${label} ${value} of ${max}`} size={44}>
        {value}
      </Big>
      <Choice label="+" accessibilityLabel={`More, ${label}`} disabled={value >= max} onPress={() => onChange(Math.min(max, value + 1))} style={styles.step} />
    </View>
  );
}

export function MoneyExchangeGame({ session, onDone }: Props) {
  const palette = usePalette();
  const { send, receive } = session.money;
  const [round, setRound] = useState<1 | 2>(1);
  const [index, setIndex] = useState(0);
  const [amount, setAmount] = useState(Math.round(MONEY_ENDOWMENT / 2));
  const [result, setResult] = useState<string | null>(null);
  const sent = useRef<number[]>([]);
  const returned = useRef<{ received: number; returned: number }[]>([]);

  const received = round === 2 ? receive[index].sent * MONEY_MULTIPLIER : 0;
  const max = round === 1 ? MONEY_ENDOWMENT : received;

  const commit = () => {
    if (result) return;
    if (round === 1) {
      const back = partnerReturn(amount, send[index].returnShare);
      sent.current.push(amount);
      setResult(
        `You sent ${amount}, which became ${amount * MONEY_MULTIPLIER}. Your partner sent back ${back}. You end this exchange with ${
          MONEY_ENDOWMENT - amount + back
        }, they end with ${amount * MONEY_MULTIPLIER - back}.`,
      );
      return;
    }
    returned.current.push({ received, returned: amount });
    setResult(
      `You returned ${amount} of the ${received}. You end this exchange with ${
        MONEY_ENDOWMENT + received - amount
      }, your partner with ${MONEY_ENDOWMENT - receive[index].sent + amount}.`,
    );
  };

  const next = () => {
    setResult(null);
    if (index + 1 < MONEY_EXCHANGES) {
      setIndex(index + 1);
      setAmount(round === 1 ? Math.round(MONEY_ENDOWMENT / 2) : Math.round((receive[index + 1].sent * MONEY_MULTIPLIER) / 2));
      return;
    }
    if (round === 1) {
      setRound(2);
      setIndex(0);
      setAmount(Math.round((receive[0].sent * MONEY_MULTIPLIER) / 2));
      return;
    }
    const stingyAt = send.findIndex((exchange) => exchange.keepsMost);
    const after = sent.current.slice(stingyAt + 1);
    const before = sent.current.slice(0, stingyAt + 1);
    const meanOf = (values: number[]) => (values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length);
    const returnedShare = meanOf(returned.current.map((e) => (e.received === 0 ? 0 : e.returned / e.received)));
    const afterMean = meanOf(after);
    onDone(
      MONEY_COMPLETION_POINTS,
      `Sent ${pct((meanOf(before) ?? 0) / MONEY_ENDOWMENT)} of your ten on average up to the partner who kept most${
        afterMean !== null ? `, ${pct(afterMean / MONEY_ENDOWMENT)} after` : ''
      }. Returned ${pct(returnedShare ?? 0)} of what you were sent.`,
    );
  };

  return (
    <View style={kit.game}>
      <Prompt>
        {round === 1
          ? `You have ${MONEY_ENDOWMENT}. What you send is tripled; your partner chooses what to return.`
          : `Now the other seat. You have ${MONEY_ENDOWMENT} plus what your partner sent, tripled. Choose what to return.`}
      </Prompt>
      <Label>
        Round {round} · partner {index + 1}/{MONEY_EXCHANGES}
      </Label>
      {round === 2 ? (
        <Text style={[styles.body, { color: palette.text }]}>
          Your partner sent {receive[index].sent}, which arrived as <Text style={styles.bold}>{received}</Text>.
        </Text>
      ) : null}
      {result ? (
        <Text style={[styles.body, { color: palette.text }]} accessibilityLiveRegion="polite">
          {result}
        </Text>
      ) : (
        <>
          <Meta center>
            {round === 1 ? 'Send' : 'Send back'}, of {max}
          </Meta>
          <Stepper value={amount} max={max} onChange={setAmount} label={round === 1 ? 'Send' : 'Send back'} />
        </>
      )}
      {result ? (
        <Choice
          label={index + 1 < MONEY_EXCHANGES ? 'Next partner' : round === 1 ? 'Round 2' : 'Finish'}
          selected
          onPress={next}
          height={52}
        />
      ) : (
        <Choice label={round === 1 ? `Send ${amount}` : `Send back ${amount}`} selected onPress={commit} height={52} />
      )}
      <Meta>No right answer. Amounts are not scored.</Meta>
    </View>
  );
}

/* --------------------------------------------------------------------- Faces */

/** The blank between one photograph and the next, so the change registers. */
const FACES_GAP_MS = 350;

export function FacesGame({ session, onDone }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const trials = session.faces;
  const [index, setIndex] = useState(0);
  const [showing, setShowing] = useState(true);
  const answers = useRef<FacesAnswer[]>([]);
  const locked = useRef(true);
  const shownAt = useRef(0);
  const trial = trials[index];

  const settle = (chosen: FaceEmotion | null) => {
    if (locked.current || !trial) return;
    locked.current = true;
    answers.current.push({ chosen, ms: Date.now() - shownAt.current });
    setShowing(false);
    later(() => {
      if (index + 1 >= trials.length) {
        onDone(scoreFaces(trials, answers.current), facesReadout(trials, answers.current));
        return;
      }
      setIndex(index + 1);
      setShowing(true);
    }, FACES_GAP_MS);
  };
  const settleLatest = useLatest(settle);

  // One clock per photograph, from when it is on screen; it times out to a blank answer.
  useEffect(() => {
    if (!trial) return;
    shownAt.current = Date.now();
    locked.current = false;
    const deadline = setTimeout(() => settleLatest.current(null), trial.ms);
    return () => clearTimeout(deadline);
  }, [trial, settleLatest]);
  const seconds = useTenths(trial?.ms ?? 0, index, showing);

  return (
    <View style={kit.game}>
      <Prompt>What is this person feeling? Use the story too, where there is one.</Prompt>
      <View style={styles.story}>
        {showing && trial?.story ? <Text style={[styles.body, { color: palette.text }]}>{trial.story}</Text> : null}
      </View>
      <View style={[styles.photo, { backgroundColor: palette.muted }]}>
        {showing && trial ? (
          <Image
            source={FACE_IMAGES[trial.photo.file]}
            style={styles.photoImage}
            resizeMode="contain"
            accessibilityLabel="A photograph of a person's face"
            accessibilityIgnoresInvertColors
          />
        ) : null}
      </View>
      <View style={styles.grid2} accessibilityLabel="Emotions">
        {FACE_EMOTIONS.map((emotion) => (
          <Choice
            key={emotion}
            label={FACE_EMOTION_LABELS[emotion]}
            disabled={!showing}
            onPress={() => settle(emotion)}
            height={48}
            style={styles.half}
          />
        ))}
      </View>
      <View style={kit.between}>
        <Meta>
          {Math.min(index + 1, FACES_TRIALS)}/{FACES_TRIALS}
        </Meta>
        {showing ? <ClockText seconds={seconds} tenths={seconds < 10} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  pegs: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  pegItem: {
    alignItems: 'center',
  },
  pegButton: {
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
    borderRadius: Radius.small,
    minWidth: 80,
  },
  rodArea: {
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
    borderRadius: 999,
  },
  pegBase: {
    height: 5,
    borderRadius: 3,
    marginTop: 2,
  },
  pegNumber: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  targetCard: {
    alignSelf: 'center',
    padding: Spacing.three,
    borderRadius: Radius.small,
    gap: Spacing.two,
  },
  clock: {
    fontSize: 24,
    fontWeight: '700',
    ...Tabular,
  },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  half: {
    flexBasis: '48%',
    flexGrow: 1,
  },
  cardLine: {
    fontSize: 15,
    textAlign: 'center',
    minHeight: 22,
    ...Tabular,
  },
  bold: {
    fontWeight: '700',
  },
  body: {
    fontSize: 16,
    lineHeight: 23,
  },
  lengthStage: {
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lengthBar: {
    height: 16,
    borderRadius: 8,
  },
  fraction: {
    fontSize: 30,
    fontWeight: '700',
    ...Tabular,
  },
  fractionBar: {
    width: 40,
    height: 2,
    marginVertical: 2,
  },
  stopCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  dot: {
    fontSize: 28,
  },
  stepper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  step: {
    width: 64,
  },
  story: {
    minHeight: 48,
  },
  photo: {
    height: 280,
    borderRadius: Radius.card,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
});
