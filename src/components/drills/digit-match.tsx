import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { RunShell, type RunResult } from '@/components/drills/run-shell';
import { Text } from '@/components/text';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  DIGIT_MATCH_FIRST_SECONDS,
  DIGIT_MATCH_LAST_SECONDS,
  DIGIT_MATCH_OPTIONS,
  DIGIT_MATCH_ROUNDS,
  DIGIT_MATCH_WRONG_COST,
  digitMatchSummary,
  generateDigitMatch,
  roundPoints,
  roundSeconds,
  type DigitMatchOutcome,
  type DigitMatchRoundResult,
  type DigitMatchRound,
} from '@/lib/drills/digit-match';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';



export function DigitMatchDrill() {
  return (
    <RunShell
      slug="digit-match"
      intro="Pick the exact copy of the code before the clock runs out. Thirty rounds, each one faster."
      rules={[
        `${DIGIT_MATCH_ROUNDS} codes, ${DIGIT_MATCH_FIRST_SECONDS}s down to ${DIGIT_MATCH_LAST_SECONDS}s, ${DIGIT_MATCH_OPTIONS} options each.`,
        `The right one is worth 10, plus up to 10 for the share of the clock you left. A wrong pick costs ${DIGIT_MATCH_WRONG_COST}; running out scores nothing.`,
        'Split the code into a three and a four and check each option against the chunks.',
      ]}
      resultLabel="Score">
      {({ finish }) => <Board onFinish={finish} />}
    </RunShell>
  );
}

function Board({ onFinish }: { onFinish: (result: RunResult) => void }) {
  const palette = usePalette();
  const [round, setRound] = useState(0);
  const [puzzle, setPuzzle] = useState<DigitMatchRound>(() => generateDigitMatch());
  const [shareLeft, setShareLeft] = useState(1);
  const results = useRef<DigitMatchRoundResult[]>([]);
  const [right, setRight] = useState(0);
  // Read by the tick and the tap alike, so the two cannot both answer one round.
  const roundStart = useRef(0);
  const roundDone = useRef(false);
  const roundRef = useRef(0);

  const finishRound = (outcome: DigitMatchOutcome) => {
    if (roundDone.current) return;
    roundDone.current = true;
    const current = roundRef.current;
    const seconds = roundSeconds(current);
    const taken = (Date.now() - roundStart.current) / 1000;
    results.current.push({
      outcome,
      taken: outcome === 'timeout' ? null : taken,
      points: roundPoints(outcome, 1 - taken / seconds),
    });
    if (outcome === 'right') {
      setRight((n) => n + 1);
      hapticCorrect();
    } else hapticWrong();
    if (current + 1 < DIGIT_MATCH_ROUNDS) {
      roundRef.current = current + 1;
      setRound(current + 1);
      setPuzzle(generateDigitMatch());
      setShareLeft(1);
      roundStart.current = Date.now();
      roundDone.current = false;
    } else {
      const summary = digitMatchSummary(results.current);
      onFinish({ value: summary.total, detail: summary.detail });
    }
  };
  const onTimeout = useEffectEvent(() => finishRound('timeout'));

  useEffect(() => {
    // The first code's clock starts when the board is first on screen.
    if (roundStart.current === 0) roundStart.current = Date.now();
    const timer = setInterval(() => {
      const seconds = roundSeconds(roundRef.current);
      const left = 1 - (Date.now() - roundStart.current) / 1000 / seconds;
      setShareLeft(Math.max(0, left));
      if (left <= 0) onTimeout();
    }, 50);
    return () => clearInterval(timer);
  }, [round]);

  return (
    <>
      <View style={styles.status}>
        <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
          {round + 1}/{DIGIT_MATCH_ROUNDS}
        </Text>
        <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>{right} right</Text>
      </View>
      <View
        style={[styles.track, { backgroundColor: palette.muted }]}
        accessibilityRole="progressbar"
        accessibilityLabel="Time left on this code"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(shareLeft * 100) }}>
        <View
          style={[
            styles.bar,
            { width: `${shareLeft * 100}%`, backgroundColor: shareLeft < 0.25 ? palette.danger : palette.tint },
          ]}
        />
      </View>
      <Text
        style={[styles.code, { color: palette.text }]}
        accessibilityRole="header"
        accessibilityLabel={`Code ${puzzle.code.split('').join(' ')}`}>
        {puzzle.code}
      </Text>
      <View style={styles.options}>
        {puzzle.options.map((option, i) => (
          <Pressable
            key={`${round}-${option}`}
            accessibilityRole="button"
            accessibilityLabel={`Option ${i + 1}: ${option.split('').join(' ')}`}
            onPress={() => finishRound(option === puzzle.code ? 'right' : 'wrong')}
            style={({ pressed }) => [
              styles.option,
              { backgroundColor: pressed ? palette.tintSoft : palette.muted },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <Text style={[styles.optionNumber, { color: palette.textSecondary }]}>{i + 1}</Text>
            <Text style={[styles.optionCode, { color: palette.text }]}>{option}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  status: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  note: {
    fontSize: 13,
  },
  track: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  bar: {
    height: 6,
    borderRadius: Radius.pill,
  },
  code: {
    marginTop: Spacing.four,
    textAlign: 'center',
    fontFamily: MonoFont,
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: 8,
  },
  options: {
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.small,
  },
  optionNumber: {
    width: 16,
    fontSize: 12,
    ...Tabular,
  },
  optionCode: {
    flex: 1,
    textAlign: 'center',
    fontFamily: MonoFont,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 6,
  },
});
