import { useCallback, useEffect, useEffectEvent, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { Kicker } from '@/components/ui';
import { MonoFont, Radius, Spacing, Tabular, type Palette } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  ACTIVATE_HIDE_AT,
  ACTIVATE_TOO_LATE_AT,
  TRIAL_INTERVAL_MS,
  activateDuration,
  activatePoints,
  balloonSize,
  canTapNumber,
  checkNumberBox,
  indicatorWait,
  numberBoxDifficulty,
  numberBoxDisplay,
  numberBoxSource,
  type BatteryGameKey,
  type NumberBoxOperator,
  type NumberBoxToken,
} from '@/lib/drills/battery';
import {
  ACTIVATE_ROUNDS,
  BALLOON_PENCE_PER_PUMP,
  BALLOON_ROUNDS,
  CODE_COMPARE_POINTS_PER_ITEM,
  CONNECT_TRIALS,
  INDICATOR_POINTS_PER_HIT,
  INDICATOR_ROUNDS,
  NBACK_N,
  NBACK_TRIALS,
  NUMBER_BOX_POINTS_PER_SOLVE,
  PATTERN_ATTRIBUTES,
  PATTERN_MAX_GUESSES,
  PATTERN_VALUES,
  SUSTAINED_TRIALS,
  WITHHOLD_DIGIT,
  balloonBurstAt,
  consistentFigures,
  figuresEqual,
  generateCodeCompare,
  generateConnect,
  generateNBack,
  generateNumberBox,
  generateSustained,
  indicatorWindowMs,
  matchCount,
  randomFigure,
  scorePatternGuess,
  scoreResponses,
  type PatternFigure,
} from '@/lib/drills/site/battery-games';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/**
 * The short games of simplytk.com's Battery (Number Box, Code Compare, Pattern Guess,
 * Balloon, Indicator) and Neuro (Collect, Activate, Connect, Synchronise), one component
 * each. Every game takes the same two props and reports its points once through `onDone`,
 * so any run of them (src/components/drills/battery-run.tsx) can sequence them. Timers are
 * cleared on unmount, so leaving mid-game stops it.
 */
export type BatteryGameProps = {
  /** Called once when the game is over, with the points it earned. */
  onDone: (points: number) => void;
  /** Seconds the game gets: the clock for the timed games, unused by the round-bounded ones. */
  seconds: number;
};

/* ------------------------------------------------------------------- Shared bits */

function Prompt({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.prompt, { color: palette.textSecondary }]}>{children}</Text>;
}

function Status({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <Text style={[styles.status, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
      {children}
    </Text>
  );
}

function ActionButton({
  label,
  onPress,
  variant = 'primary',
  disabled,
  flex,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  flex?: boolean;
}) {
  const palette = usePalette();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        flex && styles.flex,
        { backgroundColor: primary ? palette.tint : palette.tintSoft },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.actionLabel, { color: primary ? palette.onTint : palette.tint }]}>{label}</Text>
    </Pressable>
  );
}

/** Ends a clock-bounded game after `seconds`, with the points it has at that moment. */
function useClock(seconds: number, points: () => number, onDone: (points: number) => void) {
  const timeUp = useEffectEvent(() => onDone(points()));
  useEffect(() => {
    const timer = setTimeout(() => timeUp(), seconds * 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
}

/**
 * The timing games act on touch down, which a screen reader's double tap never sends, so
 * their panels take the activate action too.
 */
const ACTIVATE = [{ name: 'activate' as const }];
const isActivate = (event: AccessibilityActionEvent) => event.nativeEvent.actionName === 'activate';

/* -------------------------------------------------------------------- Number Box */

const OPERATORS: readonly (readonly [NumberBoxOperator, string, string])[] = [
  ['+', '+', 'Plus'],
  ['-', '−', 'Minus'],
  ['*', '×', 'Times'],
  ['/', '÷', 'Divide'],
  ['(', '(', 'Open bracket'],
  [')', ')', 'Close bracket'],
];

/** Reach the target with all four numbers, + − × ÷ and brackets, built from a keypad. */
export function NumberBoxGame({ onDone, seconds }: BatteryGameProps) {
  const palette = usePalette();
  const [puzzle, setPuzzle] = useState(() => generateNumberBox());
  const [tokens, setTokens] = useState<NumberBoxToken[]>([]);
  const [solved, setSolved] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  useClock(seconds, () => solved * NUMBER_BOX_POINTS_PER_SOLVE, onDone);

  const tap = (token: NumberBoxToken) => {
    setTokens((current) => [...current, token]);
    setFeedback(null);
  };

  const check = () => {
    const result = checkNumberBox(numberBoxSource(tokens, puzzle.numbers), puzzle);
    if (!result.ok) {
      hapticWrong();
      setFeedback(result.message);
      return;
    }
    hapticCorrect();
    setSolved(solved + 1);
    setFeedback(null);
    setTokens([]);
    setPuzzle(generateNumberBox(Math.random, numberBoxDifficulty(solved)));
  };

  const skip = () => {
    setPuzzle(generateNumberBox());
    setTokens([]);
    setFeedback(null);
  };

  const shown = numberBoxDisplay(tokens, puzzle.numbers);
  return (
    <View style={styles.game}>
      <Prompt>Use all four numbers, + − × ÷ and brackets, to hit the target.</Prompt>
      <Text style={[styles.target, { color: palette.text }]} accessibilityLabel={`Target ${puzzle.target}`}>
        {puzzle.target}
      </Text>
      <View style={[styles.entry, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text
          style={[styles.entryText, { color: shown ? palette.text : palette.faint }]}
          accessibilityLabel={shown ? `Your expression: ${shown}` : 'Your expression is empty'}>
          {shown || 'Tap numbers and signs'}
        </Text>
      </View>
      <View style={styles.keyRow}>
        {puzzle.numbers.map((value, tile) => {
          const enabled = canTapNumber(tokens, tile);
          return (
            <Pressable
              key={tile}
              accessibilityRole="button"
              accessibilityLabel={`Number ${value}`}
              accessibilityState={{ disabled: !enabled }}
              disabled={!enabled}
              onPress={() => tap({ kind: 'number', tile })}
              style={({ pressed }) => [
                styles.numberKey,
                { backgroundColor: palette.tintSoft },
                !enabled && styles.disabled,
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.numberKeyLabel, { color: palette.tint }]}>{value}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.keyRow}>
        {OPERATORS.map(([op, label, name]) => (
          <Pressable
            key={op}
            accessibilityRole="button"
            accessibilityLabel={name}
            onPress={() => tap({ kind: 'op', op })}
            style={({ pressed }) => [styles.opKey, { backgroundColor: palette.raised }, pressed && styles.pressed]}>
            <Text style={[styles.opKeyLabel, { color: palette.text }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.keyRow}>
        <ActionButton
          label="Delete"
          variant="secondary"
          flex
          disabled={tokens.length === 0}
          onPress={() => {
            setTokens((current) => current.slice(0, -1));
            setFeedback(null);
          }}
        />
        <ActionButton
          label="Clear"
          variant="secondary"
          flex
          disabled={tokens.length === 0}
          onPress={() => {
            setTokens([]);
            setFeedback(null);
          }}
        />
        <ActionButton label="Check" flex disabled={tokens.length === 0} onPress={check} />
      </View>
      <View style={styles.footerRow}>
        <Status>{feedback ?? `${solved} solved`}</Status>
        <Pressable accessibilityRole="button" onPress={skip} hitSlop={8} style={styles.linkButton}>
          <Text style={[styles.link, { color: palette.tint }]}>Skip this one</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ Code Compare */

/** Pick the option identical to the code shown. */
export function CodeCompareGame({ onDone, seconds }: BatteryGameProps) {
  const palette = usePalette();
  const [round, setRound] = useState(0);
  const [puzzle, setPuzzle] = useState(() => generateCodeCompare());
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const next = useRef<ReturnType<typeof setTimeout> | null>(null);
  useClock(seconds, () => correct * CODE_COMPARE_POINTS_PER_ITEM, onDone);

  useEffect(
    () => () => {
      if (next.current) clearTimeout(next.current);
    },
    [],
  );

  const pick = (option: string) => {
    if (picked) return;
    setPicked(option);
    if (option === puzzle.answer) {
      hapticCorrect();
      setCorrect((n) => n + 1);
    } else {
      hapticWrong();
    }
    next.current = setTimeout(() => {
      setPuzzle(generateCodeCompare());
      setPicked(null);
      setRound((r) => r + 1);
    }, 350);
  };

  return (
    <View style={styles.game}>
      <Prompt>Pick the exact match.</Prompt>
      <Text style={[styles.code, { color: palette.text }]} accessibilityLabel={`Code ${puzzle.code.split('').join(' ')}`}>
        {puzzle.code}
      </Text>
      <View style={styles.options}>
        {puzzle.options.map((option) => {
          const showRight = picked !== null && option === puzzle.answer;
          const wrongPick = picked === option && !showRight;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={option.split('').join(' ')}
              disabled={picked !== null}
              onPress={() => pick(option)}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: showRight ? palette.successSoft : wrongPick ? palette.dangerSoft : palette.surface,
                  borderColor: showRight ? palette.success : wrongPick ? palette.danger : palette.border,
                },
                picked !== null && !showRight && !wrongPick && styles.disabled,
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.optionCode,
                  { color: showRight ? palette.success : wrongPick ? palette.danger : palette.text },
                ]}>
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Status>
        {correct} / {round} right
      </Status>
    </View>
  );
}

/* ----------------------------------------------------------------- Pattern Guess */

/** The figure's colours as ink, from the app's palette so both schemes read. */
export function patternInk(palette: Palette, colour: string): string {
  if (colour === 'red') return palette.danger;
  if (colour === 'green') return palette.success;
  return palette.tint;
}

const COUNTS: Record<string, number> = { one: 1, two: 2, three: 3 };

/**
 * One figure as the player sees it: the count of the shape, in the colour, with the fill.
 * Drawn with views (the app has no SVG): stripes are horizontal bars clipped to the shape,
 * and a hollow triangle is a coloured triangle with a smaller one in `background` inside it.
 */
export function PatternFigureArt({
  figure,
  size = 28,
  background,
}: {
  figure: PatternFigure;
  /** Height in points; each shape takes a square this size. */
  size?: number;
  /** What the figure sits on, used to hollow out triangles. Defaults to the screen background. */
  background?: string;
}) {
  const palette = usePalette();
  const ink = patternInk(palette, figure.colour);
  const count = COUNTS[figure.count] ?? 1;
  return (
    <View
      style={styles.figure}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${figure.count} ${figure.fill} ${figure.colour} ${figure.shape}${count === 1 ? '' : 's'}`}>
      {Array.from({ length: count }, (_, index) => (
        <Shape
          key={index}
          shape={figure.shape}
          fill={figure.fill}
          ink={ink}
          size={size}
          background={background ?? palette.background}
        />
      ))}
    </View>
  );
}

function Shape({
  shape,
  fill,
  ink,
  size,
  background,
}: {
  shape: string;
  fill: string;
  ink: string;
  size: number;
  background: string;
}) {
  // The site's figure is 18 units in a 24 unit cell, with a 2 unit stroke and stripes every 4.
  const unit = size / 24;
  const side = 18 * unit;
  const stroke = Math.max(1.5, 2 * unit);
  const pitch = 4 * unit;
  const bar = Math.max(1, 1.2 * unit);
  const stripes = (from: number, to: number, widthAt: (y: number) => number, centre: number) => {
    const bars: ReactNode[] = [];
    for (let y = from + pitch / 2; y + bar <= to; y += pitch) {
      const width = widthAt(y + bar / 2);
      if (width <= 0) continue;
      bars.push(
        <View
          key={y}
          style={{ position: 'absolute', top: y, left: centre - width / 2, width, height: bar, backgroundColor: ink }}
        />,
      );
    }
    return bars;
  };

  if (shape !== 'triangle') {
    return (
      <View style={[styles.cell, { width: size, height: size }]}>
        <View
          style={{
            width: side,
            height: side,
            borderWidth: stroke,
            borderColor: ink,
            borderRadius: shape === 'circle' ? side / 2 : 0,
            backgroundColor: fill === 'solid' ? ink : 'transparent',
            overflow: 'hidden',
          }}>
          {fill === 'striped' ? stripes(0, side, () => side, side / 2 - stroke) : null}
        </View>
      </View>
    );
  }

  // An isosceles triangle, apex at the top centre, base the full width of the cell's shape.
  const width = side + unit;
  const height = side;
  const triangle = (w: number, h: number, colour: string, top: number, left: number) => (
    <View
      style={{
        position: 'absolute',
        top,
        left,
        width: 0,
        height: 0,
        borderLeftWidth: w / 2,
        borderRightWidth: w / 2,
        borderBottomWidth: h,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: colour,
      }}
    />
  );
  // The inner triangle shares the outer one's incentre, scaled so every side sits `stroke` in.
  const sideLength = Math.hypot(width / 2, height);
  const inradius = (width * height) / (2 * sideLength + width);
  const k = Math.max(0, (inradius - stroke) / inradius);
  const innerTop = (height - inradius) * (1 - k);
  const innerWidth = width * k;
  const innerHeight = height * k;
  return (
    <View style={[styles.cell, { width: size, height: size }]}>
      <View style={{ width, height }}>
        {triangle(width, height, ink, 0, 0)}
        {fill === 'solid' ? null : triangle(innerWidth, innerHeight, background, innerTop, (width - innerWidth) / 2)}
        {fill === 'striped'
          ? stripes(innerTop, innerTop + innerHeight, (y) => (innerWidth * (y - innerTop)) / innerHeight, width / 2)
          : null}
      </View>
    </View>
  );
}

type PatternTurn = { guess: PatternFigure; matches: number };

/** Deduce a hidden figure from how many of its four properties each guess matched. */
export function PatternGuessGame({ onDone, seconds }: BatteryGameProps) {
  const palette = usePalette();
  const [hidden, setHidden] = useState(() => randomFigure());
  const [draft, setDraft] = useState(() => randomFigure());
  const [history, setHistory] = useState<PatternTurn[]>([]);
  const [points, setPoints] = useState(0);
  const [round, setRound] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  useClock(seconds, () => points, onDone);

  const remaining = consistentFigures(history).length;

  const startRound = () => {
    setHidden(randomFigure());
    setHistory([]);
    setRound((r) => r + 1);
  };

  const submit = () => {
    const guesses = history.length + 1;
    if (figuresEqual(draft, hidden)) {
      const earned = scorePatternGuess(guesses, true);
      hapticCorrect();
      setPoints((p) => p + earned);
      setMessage(`Found in ${guesses}: +${earned}.`);
      startRound();
      return;
    }
    hapticWrong();
    if (guesses >= PATTERN_MAX_GUESSES) {
      setMessage('Out of guesses. A new figure.');
      startRound();
      return;
    }
    setMessage(null);
    setHistory((turns) => [...turns, { guess: draft, matches: matchCount(draft, hidden) }]);
  };

  return (
    <View style={styles.game}>
      <Prompt>Find the hidden figure. Each guess says how many of its four properties match, not which.</Prompt>
      {PATTERN_ATTRIBUTES.map((attribute) => (
        <View key={attribute} style={styles.attribute}>
          <Kicker>{attribute.charAt(0).toUpperCase() + attribute.slice(1)}</Kicker>
          <View style={styles.chips}>
            {PATTERN_VALUES[attribute].map((value) => {
              const selected = draft[attribute] === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityLabel={`${attribute} ${value}`}
                  accessibilityState={{ selected }}
                  onPress={() => setDraft((figure) => ({ ...figure, [attribute]: value }))}
                  style={({ pressed }) => [
                    styles.chip,
                    selected
                      ? { backgroundColor: palette.tint, borderColor: palette.tint }
                      : { backgroundColor: palette.surface, borderColor: palette.border },
                    pressed && styles.pressed,
                  ]}>
                  {attribute === 'colour' ? (
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: patternInk(palette, value), borderColor: selected ? palette.onTint : palette.border },
                      ]}
                    />
                  ) : null}
                  <Text style={[styles.chipLabel, { color: selected ? palette.onTint : palette.text }]}>{value}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <View style={styles.guessRow}>
        <Text style={[styles.caption, { color: palette.textSecondary }]}>YOUR GUESS</Text>
        <PatternFigureArt figure={draft} />
      </View>
      <ActionButton label="Guess" onPress={submit} />
      <Status>
        Round {round} · guess {history.length + 1} of {PATTERN_MAX_GUESSES} · {remaining} still possible · {points}{' '}
        points
      </Status>
      {message ? <Status>{message}</Status> : null}
      {history.length > 0 ? (
        <View style={[styles.history, { borderColor: palette.border, backgroundColor: palette.surface }]}>
          {history.map((turn, index) => (
            <View key={index} style={[styles.historyRow, index > 0 && { borderTopColor: palette.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <PatternFigureArt figure={turn.guess} size={20} background={palette.surface} />
              <Text style={[styles.historyText, { color: palette.textSecondary }]} numberOfLines={1}>
                {PATTERN_ATTRIBUTES.map((attribute) => turn.guess[attribute]).join(', ')}
              </Text>
              <Text style={[styles.historyMatches, { color: palette.text }]}>{turn.matches} right</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ----------------------------------------------------------------------- Balloon */

/** Pump for 5p a pump, bank before it bursts. Ten balloons, a point per 5p banked. */
export function BalloonGame({ onDone }: BatteryGameProps) {
  const palette = usePalette();
  const [round, setRound] = useState(1);
  const [pumps, setPumps] = useState(0);
  const [banked, setBanked] = useState(0);
  const [burstAt, setBurstAt] = useState(() => balloonBurstAt());
  const [message, setMessage] = useState<string | null>(null);
  const size = balloonSize(pumps);
  const balloon = useAnimatedStyle(() => ({
    width: withTiming(size, { duration: 150, easing: Easing.out(Easing.cubic) }),
    height: withTiming(size, { duration: 150, easing: Easing.out(Easing.cubic) }),
  }));

  const nextRound = (nextBanked: number) => {
    if (round >= BALLOON_ROUNDS) {
      // A point per five pence, so the game sits on the same scale as the rest.
      onDone(Math.round(nextBanked / BALLOON_PENCE_PER_PUMP));
      return;
    }
    setRound((r) => r + 1);
    setPumps(0);
    setBurstAt(balloonBurstAt());
  };

  const pump = () => {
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
    const earned = pumps * BALLOON_PENCE_PER_PUMP;
    const total = banked + earned;
    hapticCorrect();
    setBanked(total);
    setMessage(`Banked ${earned}p. It would have burst at ${burstAt}.`);
    nextRound(total);
  };

  return (
    <View style={styles.game}>
      <Prompt>Each pump adds {BALLOON_PENCE_PER_PUMP}p. A burst banks nothing.</Prompt>
      <View style={styles.balloonArea}>
        <Animated.View style={[styles.balloon, { backgroundColor: palette.tint }, balloon]} />
      </View>
      <Text style={[styles.centred, styles.status, { color: palette.text }]}>
        {pumps} pumps · {pumps * BALLOON_PENCE_PER_PUMP}p at risk · {banked}p banked
      </Text>
      <View style={styles.keyRow}>
        <ActionButton label="Pump" flex onPress={pump} />
        <ActionButton label="Bank it" variant="secondary" flex onPress={bank} disabled={pumps === 0} />
      </View>
      <Status>
        Round {round} of {BALLOON_ROUNDS}
        {message ? ` · ${message}` : ''}
      </Status>
    </View>
  );
}

/* --------------------------------------------------------------------- Indicator */

/** Tap only while the panel is green. The window shrinks every round. */
export function IndicatorGame({ onDone }: BatteryGameProps) {
  const palette = usePalette();
  const [round, setRound] = useState(0);
  const [live, setLive] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [message, setMessage] = useState('Wait for green.');
  // The round a hit was counted for: two fingers landing in one frame count once.
  const hitRound = useRef(-1);
  const finish = useEffectEvent(() => onDone(correct * INDICATOR_POINTS_PER_HIT));

  useEffect(() => {
    if (round >= INDICATOR_ROUNDS) {
      finish();
      return;
    }
    // A random wait, then a window that gets shorter every round.
    let shut: ReturnType<typeof setTimeout> | undefined;
    const open = setTimeout(() => {
      setLive(true);
      setMessage('Now.');
      shut = setTimeout(() => {
        setLive(false);
        setMessage('Missed it. Wait for green.');
        setRound((r) => r + 1);
      }, indicatorWindowMs(round));
    }, indicatorWait());
    return () => {
      clearTimeout(open);
      if (shut) clearTimeout(shut);
    };
  }, [round]);

  const tap = () => {
    if (round >= INDICATOR_ROUNDS || hitRound.current === round) return;
    if (!live) {
      hapticWrong();
      setMessage('Too early. Wait for green.');
      return;
    }
    hitRound.current = round;
    hapticCorrect();
    setLive(false);
    setCorrect((n) => n + 1);
    setMessage('In the window.');
    setRound((r) => r + 1);
  };

  return (
    <View style={styles.game}>
      <Prompt>Tap only while the panel is green. The window shrinks each round.</Prompt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={live ? 'Panel is green, tap now' : 'Panel is not green yet'}
        accessibilityActions={ACTIVATE}
        onAccessibilityAction={(event) => isActivate(event) && tap()}
        onPressIn={tap}
        style={[styles.panel, { backgroundColor: live ? palette.success : palette.muted }]}>
        <Text style={[styles.panelLabel, { color: live ? palette.onTint : palette.textSecondary }]}>
          {live ? 'Tap' : 'Wait'}
        </Text>
      </Pressable>
      <Status>
        Round {Math.min(round + 1, INDICATOR_ROUNDS)} of {INDICATOR_ROUNDS} · {correct} hit · {message}
      </Status>
    </View>
  );
}

/* ------------------------------------------------------------ The response tasks */

/**
 * A stream of trials answered with one tap. Each trial shows for `intervalMs`, a response
 * counts once, and the run scores hits less false alarms. Collect, Connect and
 * Synchronise differ only in what makes a trial a "go".
 */
export function TrialStream({
  onDone,
  shouldRespond,
  intervalMs,
  prompt,
  renderTrial,
  trialLabel,
  above,
}: {
  onDone: (points: number) => void;
  /** One entry per trial: whether a tap is wanted. */
  shouldRespond: readonly boolean[];
  intervalMs: number;
  prompt: string;
  renderTrial: (index: number) => ReactNode;
  /** What the trial shows, read by a screen reader after "Respond", e.g. "Letter K". */
  trialLabel: (index: number) => string;
  /** A line over the panel that follows the trial, e.g. the rule in force. */
  above?: (index: number) => ReactNode;
}) {
  const palette = usePalette();
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<'none' | 'hit' | 'miss'>('none');
  const responded = useRef<boolean[]>([]);
  const total = shouldRespond.length;
  const finish = useEffectEvent(() => onDone(scoreResponses(shouldRespond, responded.current)));

  useEffect(() => {
    if (index >= total) {
      finish();
      return;
    }
    const timer = setTimeout(() => {
      setFlash('none');
      setIndex((i) => i + 1);
    }, intervalMs);
    return () => clearTimeout(timer);
  }, [index, intervalMs, total]);

  const respond = useCallback(() => {
    if (index >= total || responded.current[index]) return;
    responded.current[index] = true;
    if (shouldRespond[index]) {
      hapticCorrect();
      setFlash('hit');
    } else {
      hapticWrong();
      setFlash('miss');
    }
  }, [index, total, shouldRespond]);

  const background = flash === 'hit' ? palette.tintSoft : flash === 'miss' ? palette.dangerSoft : palette.muted;
  return (
    <View style={styles.game}>
      <Prompt>{prompt}</Prompt>
      {above && index < total ? above(index) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={index < total ? `Respond. ${trialLabel(index)}` : 'Respond'}
        accessibilityActions={ACTIVATE}
        onAccessibilityAction={(event) => isActivate(event) && respond()}
        onPressIn={respond}
        style={[styles.trialPanel, { backgroundColor: background }]}>
        {index < total ? renderTrial(index) : null}
      </Pressable>
      <Status>
        {Math.min(index + 1, total)} / {total} · tap the panel
      </Status>
    </View>
  );
}

function TrialText({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.trialText, { color: palette.text }]}>{children}</Text>;
}

/** Two-back: respond when the letter is the same as the one two back. */
export function CollectGame({ onDone }: BatteryGameProps) {
  const [trials] = useState(() => generateNBack(NBACK_TRIALS, NBACK_N));
  const [wanted] = useState(() => trials.map((trial) => trial.isTarget));
  return (
    <TrialStream
      onDone={onDone}
      shouldRespond={wanted}
      intervalMs={TRIAL_INTERVAL_MS.collect}
      prompt="Respond when the letter is the same as the one two back. Nothing else."
      renderTrial={(index) => <TrialText>{trials[index].item}</TrialText>}
      trialLabel={(index) => `Letter ${trials[index].item}`}
    />
  );
}

/** Respond on the letters the current rule wants; the rule flips without warning. */
export function ConnectGame({ onDone }: BatteryGameProps) {
  const palette = usePalette();
  const [trials] = useState(() => generateConnect(CONNECT_TRIALS));
  const [wanted] = useState(() => trials.map((trial) => trial.go));
  return (
    <TrialStream
      onDone={onDone}
      shouldRespond={wanted}
      intervalMs={TRIAL_INTERVAL_MS.connect}
      prompt="Respond when the letter matches the rule above the panel. The rule changes without warning."
      above={(index) => (
        <Text style={[styles.caption, { color: palette.tint }]}>
          RULE NOW: RESPOND ON A {trials[index].rule.toUpperCase()}
        </Text>
      )}
      renderTrial={(index) => (
        <View style={styles.connectTrial}>
          <TrialText>{trials[index].letter}</TrialText>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>{trials[index].rule.toUpperCase()}S</Text>
        </View>
      )}
      trialLabel={(index) => `Letter ${trials[index].letter}. Rule now: respond on a ${trials[index].rule}`}
    />
  );
}

/** Respond to every digit except the withhold digit. */
export function SynchroniseGame({ onDone }: BatteryGameProps) {
  const [trials] = useState(() => generateSustained(SUSTAINED_TRIALS));
  const [wanted] = useState(() => trials.map((trial) => trial.go));
  return (
    <TrialStream
      onDone={onDone}
      shouldRespond={wanted}
      intervalMs={TRIAL_INTERVAL_MS.synchronise}
      prompt={`Respond to every digit except ${WITHHOLD_DIGIT}. Responding is the habit; withholding is the test.`}
      renderTrial={(index) => <TrialText>{trials[index].digit}</TrialText>}
      trialLabel={(index) => `Digit ${trials[index].digit}`}
    />
  );
}

/* ---------------------------------------------------------------------- Activate */

const MARKER = 20;
const MARKER_LEAD = 40;
const LINE_INSET = 32;

/**
 * Judge when a moving marker reaches the line. It vanishes for the last third, so it has to
 * be extrapolated rather than tracked: anticipation, not reaction.
 */
export function ActivateGame({ onDone }: BatteryGameProps) {
  const palette = usePalette();
  const [round, setRound] = useState(0);
  const [progress, setProgress] = useState(0);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState('Judge when it reaches the line.');
  const [trackWidth, setTrackWidth] = useState(0);
  const startedAt = useRef(0);
  const duration = useRef(2000);
  // The round already judged: a second finger in the same frame doesn't score it again.
  const judged = useRef(-1);
  const finish = useEffectEvent(() => onDone(score));

  useEffect(() => {
    if (round >= ACTIVATE_ROUNDS) {
      finish();
      return;
    }
    duration.current = activateDuration();
    startedAt.current = performance.now();
    let frame: number | null = null;
    const tick = () => {
      const fraction = (performance.now() - startedAt.current) / duration.current;
      setProgress(Math.min(ACTIVATE_TOO_LATE_AT, fraction));
      if (fraction > ACTIVATE_TOO_LATE_AT) {
        frame = null;
        setMessage('Too late.');
        setRound((r) => r + 1);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [round]);

  const judge = () => {
    if (round >= ACTIVATE_ROUNDS || judged.current === round) return;
    judged.current = round;
    const error = performance.now() - startedAt.current - duration.current;
    const points = activatePoints(error);
    if (points > 0) hapticCorrect();
    else hapticWrong();
    setScore((s) => s + points);
    setMessage(points > 0 ? `${Math.round(Math.abs(error))}ms out, ${points} points.` : 'Well out.');
    setRound((r) => r + 1);
  };

  const hidden = progress > ACTIVATE_HIDE_AT;
  const left = Math.min(progress, 1) * trackWidth - MARKER_LEAD;
  return (
    <View style={styles.game}>
      <Prompt>The marker vanishes early. Tap when it reaches the line.</Prompt>
      <View
        style={[styles.activateTrack, { backgroundColor: palette.muted }]}
        onLayout={(event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width)}>
        <View style={[styles.activateLine, { backgroundColor: palette.tint }]} />
        {!hidden && trackWidth > 0 ? (
          <View style={[styles.activateMarker, { backgroundColor: palette.tint, left }]} />
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Now"
        accessibilityActions={ACTIVATE}
        onAccessibilityAction={(event) => isActivate(event) && judge()}
        onPressIn={judge}
        style={({ pressed }) => [styles.bigAction, { backgroundColor: palette.tint }, pressed && styles.pressed]}>
        <Text style={[styles.bigActionLabel, { color: palette.onTint }]}>Now</Text>
      </Pressable>
      <Status>
        Round {Math.min(round + 1, ACTIVATE_ROUNDS)} of {ACTIVATE_ROUNDS} · {score} points · {message}
      </Status>
    </View>
  );
}

/** Every game by its key, for a run to look up. */
export const BATTERY_GAMES: Record<BatteryGameKey, ComponentType<BatteryGameProps>> = {
  number_box: NumberBoxGame,
  code_compare: CodeCompareGame,
  pattern_guess: PatternGuessGame,
  balloon: BalloonGame,
  indicator: IndicatorGame,
  collect: CollectGame,
  activate: ActivateGame,
  connect: ConnectGame,
  synchronise: SynchroniseGame,
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  game: {
    gap: Spacing.four,
  },
  prompt: {
    fontSize: 15,
    lineHeight: 21,
  },
  status: {
    fontSize: 13,
    lineHeight: 18,
    ...Tabular,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  centred: {
    textAlign: 'center',
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
  linkButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  action: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  target: {
    textAlign: 'center',
    fontSize: 56,
    fontWeight: '700',
    ...Tabular,
  },
  entry: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  entryText: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    ...Tabular,
  },
  keyRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  numberKey: {
    flex: 1,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
  },
  numberKeyLabel: {
    fontSize: 26,
    fontWeight: '700',
    ...Tabular,
  },
  opKey: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
  },
  opKeyLabel: {
    fontSize: 22,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  code: {
    marginTop: Spacing.three,
    textAlign: 'center',
    fontFamily: MonoFont,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: 8,
  },
  options: {
    gap: Spacing.two,
  },
  option: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
    borderWidth: 1,
  },
  optionCode: {
    fontFamily: MonoFont,
    fontSize: 22,
    letterSpacing: 5,
  },
  attribute: {
    gap: Spacing.one,
  },
  chips: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  chip: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  guessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 36,
  },
  figure: {
    flexDirection: 'row',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  history: {
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.three,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  historyText: {
    flex: 1,
    fontSize: 13,
  },
  historyMatches: {
    fontSize: 14,
    fontWeight: '700',
    ...Tabular,
  },
  balloonArea: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balloon: {
    borderRadius: Radius.pill,
    opacity: 0.25,
  },
  panel: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.card,
  },
  panelLabel: {
    fontSize: 22,
    fontWeight: '700',
  },
  trialPanel: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.card,
  },
  trialText: {
    fontSize: 64,
    fontWeight: '700',
    ...Tabular,
  },
  connectTrial: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  activateTrack: {
    height: 96,
    overflow: 'hidden',
    borderRadius: Radius.card,
  },
  activateLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: LINE_INSET,
    width: 2,
  },
  activateMarker: {
    position: 'absolute',
    top: (96 - MARKER) / 2,
    width: MARKER,
    height: MARKER,
    borderRadius: MARKER / 2,
  },
  bigAction: {
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.card,
  },
  bigActionLabel: {
    fontSize: 20,
    fontWeight: '700',
  },
});
