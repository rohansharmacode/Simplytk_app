import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  BALLOON_PENCE_PER_PUMP,
  BALLOON_ROUNDS,
  balloonBurstAt,
  CODE_COMPARE_POINTS_PER_ITEM,
  consistentFigures,
  figuresEqual,
  generateCodeCompare,
  generateNumberBox,
  indicatorWindowMs,
  INDICATOR_POINTS_PER_HIT,
  INDICATOR_ROUNDS,
  matchCount,
  NUMBER_BOX_POINTS_PER_SOLVE,
  PATTERN_ATTRIBUTES,
  PATTERN_MAX_GUESSES,
  PATTERN_VALUES,
  randomFigure,
  scorePatternGuess,
  type CodeComparePuzzle,
  type NumberBoxPuzzle,
  type PatternFigure,
} from '@/lib/batteries/battery-games';
import {
  canAppend,
  checkNumberBox,
  NUMBER_BOX_OPS,
  numberBoxSource,
  numberBoxText,
  tileUsed,
  type NumberBoxToken,
} from '@/lib/batteries/number-box';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Big, Choice, kit, Label, Meta, Prompt, TapPad, useLatest, useTimeouts } from './kit';
import { Shape } from './shape';
import type { SubGameProps } from './battery-runner';

/** The trading Battery's five games, as on simplytk.com/battery. */

type Props = SubGameProps<unknown>;

/** Ends a clock-bounded game on its clock, reading the score from a ref so the timer never restarts. */
function useGameClock(seconds: number, finish: () => void) {
  const latest = useLatest(finish);
  useEffect(() => {
    const timer = setTimeout(() => latest.current(), seconds * 1000);
    return () => clearTimeout(timer);
  }, [seconds, latest]);
}

/* ---------------------------------------------------------------- Number Box */

export function NumberBoxGame({ onDone, seconds }: Props) {
  const palette = usePalette();
  const [puzzle, setPuzzle] = useState<NumberBoxPuzzle>(() => generateNumberBox());
  const [tokens, setTokens] = useState<NumberBoxToken[]>([]);
  const [solved, setSolved] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const solvedRef = useRef(0);
  useGameClock(seconds, () => onDone(solvedRef.current * NUMBER_BOX_POINTS_PER_SOLVE));

  const add = (token: NumberBoxToken) => {
    if (!canAppend(tokens, token)) return;
    setTokens([...tokens, token]);
    setFeedback(null);
  };

  const check = () => {
    const verdict = checkNumberBox(puzzle, numberBoxSource(puzzle, tokens));
    if (!verdict.solved) {
      setFeedback(verdict.message);
      hapticWrong();
      return;
    }
    hapticCorrect();
    // As on the site: the first two puzzles are easy, the rest hard.
    const hard = solvedRef.current >= 1;
    solvedRef.current += 1;
    setSolved(solvedRef.current);
    setFeedback(null);
    setTokens([]);
    setPuzzle(generateNumberBox(Math.random, hard ? 'hard' : 'easy'));
  };

  const text = numberBoxText(puzzle, tokens);
  return (
    <View style={kit.game}>
      <Prompt>Use all four numbers, + - × ÷ and brackets, to hit the target.</Prompt>
      <Big label={`Target ${puzzle.target}`} size={56}>
        {puzzle.target}
      </Big>
      <View style={[kit.row, styles.centerRow]}>
        {puzzle.numbers.map((value, tile) => {
          const used = tileUsed(tokens, tile);
          return (
            <Choice
              key={tile}
              label={String(value)}
              accessibilityLabel={`Number ${value}${used ? ', used' : ''}`}
              disabled={used}
              onPress={() => add({ kind: 'number', tile })}
              height={60}
              style={styles.tile}
            />
          );
        })}
      </View>
      <View
        style={[styles.expression, { backgroundColor: palette.muted }]}
        accessible
        accessibilityLabel={text ? `Your expression: ${text}` : 'Your expression is empty'}>
        <Text style={[styles.expressionText, { color: text ? palette.text : palette.faint }]}>
          {text || 'Tap numbers and signs'}
        </Text>
      </View>
      <View style={kit.wrap}>
        {NUMBER_BOX_OPS.map((op) => (
          <Choice
            key={op}
            label={op}
            accessibilityLabel={OP_NAMES[op]}
            onPress={() => add({ kind: 'op', value: op })}
            style={styles.op}
          />
        ))}
        <Choice
          label="⌫"
          accessibilityLabel="Delete"
          onPress={() => setTokens(tokens.slice(0, -1))}
          style={styles.op}
        />
        <Choice label="Clear" onPress={() => setTokens([])} style={styles.op} />
      </View>
      <Choice label="Check" selected onPress={check} height={52} />
      <View style={kit.between}>
        <Meta>{feedback ?? `${solved} solved`}</Meta>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setPuzzle(generateNumberBox());
            setTokens([]);
            setFeedback(null);
          }}
          style={styles.link}>
          <Text style={[styles.linkText, { color: palette.tint }]}>Skip this one</Text>
        </Pressable>
      </View>
    </View>
  );
}

const OP_NAMES: Record<string, string> = {
  '+': 'Plus',
  '-': 'Minus',
  '×': 'Times',
  '÷': 'Divide',
  '(': 'Open bracket',
  ')': 'Close bracket',
};

/* -------------------------------------------------------------- Code Compare */

export function CodeCompareGame({ onDone, seconds }: Props) {
  const palette = usePalette();
  const later = useTimeouts();
  const [round, setRound] = useState(0);
  const [puzzle, setPuzzle] = useState<CodeComparePuzzle>(() => generateCodeCompare());
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const correctRef = useRef(0);
  useGameClock(seconds, () => onDone(correctRef.current * CODE_COMPARE_POINTS_PER_ITEM));

  const pick = (option: string) => {
    if (picked) return;
    setPicked(option);
    if (option === puzzle.answer) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      hapticCorrect();
    } else {
      hapticWrong();
    }
    later(() => {
      setPuzzle(generateCodeCompare());
      setPicked(null);
      setRound((r) => r + 1);
    }, 350);
  };

  return (
    <View style={kit.game}>
      <Prompt>Pick the exact match.</Prompt>
      <Text
        style={[styles.code, { color: palette.text }]}
        accessibilityLabel={`Code ${puzzle.code.split('').join(' ')}`}>
        {puzzle.code}
      </Text>
      <View style={styles.options}>
        {puzzle.options.map((option) => {
          const showRight = picked !== null && option === puzzle.answer;
          const wrong = picked === option && !showRight;
          return (
            <Choice
              key={option}
              disabled={picked !== null && !showRight && !wrong}
              tone={showRight ? 'hit' : wrong ? 'miss' : 'idle'}
              accessibilityLabel={option.split('').join(' ')}
              onPress={() => pick(option)}
              height={60}>
              <Text style={[styles.optionText, { color: showRight ? palette.success : wrong ? palette.danger : palette.text }]}>
                {option}
              </Text>
            </Choice>
          );
        })}
      </View>
      <Meta>
        {correct} / {round} right
      </Meta>
    </View>
  );
}

/* -------------------------------------------------------------- Pattern Guess */

/** The figure's inks, as on the site: named as words too, and dark enough on either ground. */
export const PATTERN_INK: Record<string, string> = {
  red: '#b91c1c',
  blue: '#1d4ed8',
  green: '#15803d',
};

const COUNTS: Record<string, number> = { one: 1, two: 2, three: 3 };

function describeFigure(figure: PatternFigure) {
  const count = COUNTS[figure.count] ?? 1;
  return `${figure.count} ${figure.fill} ${figure.colour} ${figure.shape}${count === 1 ? '' : 's'}`;
}

export function PatternFigureArt({ figure, size = 28 }: { figure: PatternFigure; size?: number }) {
  const count = COUNTS[figure.count] ?? 1;
  return (
    <View style={styles.figure} accessible accessibilityRole="image" accessibilityLabel={describeFigure(figure)}>
      {Array.from({ length: count }, (_, i) => (
        <Shape
          key={i}
          shape={figure.shape as 'circle' | 'square' | 'triangle'}
          fill={figure.fill as 'solid' | 'hollow' | 'striped'}
          color={PATTERN_INK[figure.colour] ?? '#1d4ed8'}
          size={size}
        />
      ))}
    </View>
  );
}

export function PatternGuessGame({ onDone, seconds }: Props) {
  const palette = usePalette();
  const [hidden, setHidden] = useState<PatternFigure>(() => randomFigure());
  const [draft, setDraft] = useState<PatternFigure>(() => randomFigure());
  const [history, setHistory] = useState<{ guess: PatternFigure; matches: number }[]>([]);
  const [points, setPoints] = useState(0);
  const [round, setRound] = useState(1);
  const pointsRef = useRef(0);
  useGameClock(seconds, () => onDone(pointsRef.current));

  const remaining = consistentFigures(history).length;

  const startRound = () => {
    setHidden(randomFigure());
    setHistory([]);
    setRound((r) => r + 1);
  };

  const submit = () => {
    const matches = matchCount(draft, hidden);
    const guesses = history.length + 1;
    if (figuresEqual(draft, hidden)) {
      pointsRef.current += scorePatternGuess(guesses, true);
      setPoints(pointsRef.current);
      hapticCorrect();
      startRound();
      return;
    }
    if (guesses >= PATTERN_MAX_GUESSES) {
      hapticWrong();
      startRound();
      return;
    }
    setHistory((items) => [...items, { guess: draft, matches }]);
  };

  return (
    <View style={kit.game}>
      <Prompt>Find the hidden figure. Each guess says how many of its four properties match, not which.</Prompt>
      {PATTERN_ATTRIBUTES.map((attribute) => (
        <View key={attribute} style={styles.attribute}>
          <Label>{attribute}</Label>
          <View style={kit.row} accessibilityRole="radiogroup" accessibilityLabel={attribute}>
            {PATTERN_VALUES[attribute].map((value) => (
              <Choice
                key={value}
                label={value}
                selected={draft[attribute] === value}
                accessibilityLabel={`${attribute} ${value}`}
                onPress={() => setDraft((figure) => ({ ...figure, [attribute]: value }))}
                height={44}
                style={kit.flex}>
                {attribute === 'colour' ? (
                  <View style={[styles.swatch, { backgroundColor: PATTERN_INK[value] }]} />
                ) : null}
              </Choice>
            ))}
          </View>
        </View>
      ))}
      <View style={[kit.row, styles.guessRow, { backgroundColor: palette.muted }]}>
        <Label>Your guess</Label>
        <PatternFigureArt figure={draft} />
      </View>
      <Choice label="Guess" selected onPress={submit} height={52} />
      <Meta>
        Round {round} · guess {history.length + 1} of {PATTERN_MAX_GUESSES} · {remaining} still possible · {points} points
      </Meta>
      {history.map((turn, index) => (
        <View key={index} style={[kit.between, styles.historyRow]}>
          <View style={[kit.row, styles.historyLeft]}>
            <PatternFigureArt figure={turn.guess} size={20} />
          </View>
          <Text style={[styles.historyText, { color: palette.text }]}>{turn.matches} right</Text>
        </View>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------- Balloon */

export function BalloonGame({ onDone }: Props) {
  const palette = usePalette();
  const [round, setRound] = useState(1);
  const [pumps, setPumps] = useState(0);
  const [banked, setBanked] = useState(0);
  const [burstAt, setBurstAt] = useState(() => balloonBurstAt());
  const [message, setMessage] = useState<string | null>(null);
  const finished = useRef(false);

  const nextRound = (nextBanked: number) => {
    if (round >= BALLOON_ROUNDS) {
      if (finished.current) return;
      finished.current = true;
      // A point per five pence, so the game sits on the same scale as the rest.
      onDone(Math.round(nextBanked / BALLOON_PENCE_PER_PUMP));
      return;
    }
    setRound((r) => r + 1);
    setPumps(0);
    setBurstAt(balloonBurstAt());
  };

  const pump = () => {
    if (finished.current) return;
    const next = pumps + 1;
    if (next >= burstAt) {
      hapticWrong();
      setMessage(`Burst at ${next}. That round banked nothing.`);
      nextRound(banked);
      return;
    }
    setPumps(next);
    setMessage(null);
  };

  const bank = () => {
    if (finished.current || pumps === 0) return;
    const earned = pumps * BALLOON_PENCE_PER_PUMP;
    const total = banked + earned;
    hapticCorrect();
    setBanked(total);
    setMessage(`Banked ${earned}p. It would have burst at ${burstAt}.`);
    nextRound(total);
  };

  const size = 40 + pumps * 7;
  return (
    <View style={kit.game}>
      <Prompt>
        Each pump adds {BALLOON_PENCE_PER_PUMP}p. A burst banks nothing.
      </Prompt>
      <View style={styles.balloonStage} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: palette.tintSoft, borderWidth: 2, borderColor: palette.tint }} />
      </View>
      <Meta center>
        {pumps} pumps · {pumps * BALLOON_PENCE_PER_PUMP}p at risk · {banked}p banked
      </Meta>
      <View style={kit.row}>
        <Choice label="Pump" selected onPress={pump} height={56} style={kit.flex} />
        <Choice label="Bank it" onPress={bank} disabled={pumps === 0} height={56} style={kit.flex} />
      </View>
      <Meta center>
        Round {round} of {BALLOON_ROUNDS}
        {message ? ` · ${message}` : ''}
      </Meta>
    </View>
  );
}

/* ----------------------------------------------------------- Stock Indicator */

export function IndicatorGame({ onDone }: Props) {
  const [round, setRound] = useState(0);
  const [live, setLive] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [message, setMessage] = useState('Wait for green.');
  const liveRef = useRef(false);
  const correctRef = useRef(0);
  const done = useLatest(onDone);

  useEffect(() => {
    if (round >= INDICATOR_ROUNDS) {
      done.current(correctRef.current * INDICATOR_POINTS_PER_HIT);
      return;
    }
    let shut: ReturnType<typeof setTimeout> | undefined;
    // A random wait, then a window that gets shorter every round.
    const open = setTimeout(
      () => {
        liveRef.current = true;
        setLive(true);
        setMessage('Now.');
        shut = setTimeout(() => {
          liveRef.current = false;
          setLive(false);
          setMessage('Missed it. Wait for green.');
          setRound((r) => r + 1);
        }, indicatorWindowMs(round));
      },
      700 + Math.random() * 1800,
    );
    return () => {
      clearTimeout(open);
      if (shut) clearTimeout(shut);
    };
  }, [round, done]);

  const tap = () => {
    if (round >= INDICATOR_ROUNDS) return;
    if (!liveRef.current) {
      setMessage('Too early. Wait for green.');
      hapticWrong();
      return;
    }
    liveRef.current = false;
    setLive(false);
    correctRef.current += 1;
    setCorrect(correctRef.current);
    setMessage('In the window.');
    hapticCorrect();
    setRound((r) => r + 1);
  };

  return (
    <View style={kit.game}>
      <Prompt>Tap only while the panel is green. The window shrinks each round.</Prompt>
      <TapPad onTap={tap} label={live ? 'Panel is green, tap now' : 'Panel is not green yet'} tone={live ? 'hit' : 'idle'} height={200}>
        {live ? 'Tap' : 'Wait'}
      </TapPad>
      <Meta>
        Round {Math.min(round + 1, INDICATOR_ROUNDS)} of {INDICATOR_ROUNDS} · {correct} hit · {message}
      </Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  centerRow: {
    justifyContent: 'center',
  },
  tile: {
    width: 64,
  },
  expression: {
    minHeight: 52,
    borderRadius: Radius.small,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  expressionText: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    ...Tabular,
  },
  op: {
    minWidth: 56,
    flexGrow: 1,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
  },
  code: {
    fontFamily: MonoFont,
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 6,
    textAlign: 'center',
    paddingVertical: Spacing.three,
  },
  options: {
    gap: Spacing.three,
  },
  optionText: {
    fontFamily: MonoFont,
    fontSize: 20,
    letterSpacing: 4,
  },
  attribute: {
    gap: Spacing.two,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  figure: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  guessRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderRadius: Radius.small,
  },
  historyRow: {
    alignItems: 'center',
    minHeight: 32,
  },
  historyLeft: {
    alignItems: 'center',
  },
  historyText: {
    fontSize: 15,
    fontWeight: '600',
    ...Tabular,
  },
  balloonStage: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
