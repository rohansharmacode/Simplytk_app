import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  bestLine,
  DetailCard,
  marketStyles as s,
  PlayBar,
  PracticeScreen,
  ResultCard,
} from '@/components/drills/make-market-parts';
import { Text, TextInput } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  addMiss,
  cleanPercent,
  ODDS_KIND_LABELS,
  POT_ODDS_DURATION,
  potOddsProblem,
  shouldAdvance,
  type OddsProblem,
  type PotOddsMiss,
} from '@/lib/drills/pot-odds';
import { hapticCorrect, hapticFinished } from '@/lib/haptics';

const SLUG = 'pot-odds';
const VARIANT = `${POT_ODDS_DURATION}s`;

type Phase = 'setup' | 'playing' | 'finished';

type Finished = { score: number; misses: PotOddsMiss[]; newBest: boolean; best: number | null };

export function PotOddsDrill() {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('setup');
  useLeaveGuard(phase === 'playing');
  const [deadline, setDeadline] = useState<number | null>(null);
  const [problem, setProblem] = useState<OddsProblem>(() => potOddsProblem(0));
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState<PotOddsMiss[]>([]);
  const [finished, setFinished] = useState<Finished | null>(null);
  // Questions answered or skipped this run: pots turn awkward from the 13th.
  const done = useRef(0);
  const best = getBestScore(SLUG, VARIANT);

  const start = () => {
    done.current = 0;
    setProblem(potOddsProblem(0));
    setInput('');
    setScore(0);
    setMisses([]);
    setFinished(null);
    setDeadline(Date.now() + POT_ODDS_DURATION * 1000);
    setPhase('playing');
  };

  const finish = () => {
    if (phase !== 'playing') return;
    const newBest = recordScore(SLUG, VARIANT, score);
    setFinished({ score, misses, newBest, best: getBestScore(SLUG, VARIANT) });
    setDeadline(null);
    hapticFinished();
    setPhase('finished');
  };

  const secondsLeft = Math.ceil(
    useCountdown({ ms: POT_ODDS_DURATION * 1000, endsAt: phase === 'playing' ? deadline : null, stepMs: 1000 }, finish) / 1000,
  );

  const moveOn = () => {
    done.current += 1;
    setProblem(potOddsProblem(done.current));
    setInput('');
  };

  // Past the deadline, before the clock's timer fires to end the run: nothing counts.
  const outOfTime = () => deadline === null || Date.now() >= deadline;

  const onChangeText = (text: string) => {
    if (outOfTime()) return;
    const digits = cleanPercent(text);
    if (digits !== '' && shouldAdvance(digits, problem.band)) {
      hapticCorrect();
      setScore((n) => n + 1);
      moveOn();
    } else {
      setInput(digits);
    }
  };

  /** Give up on this one: it goes in the review and the next one comes up. */
  const skip = () => {
    if (outOfTime()) return;
    setMisses((m) => addMiss(m, problem));
    moveOn();
  };

  if (phase === 'playing') {
    return (
      <View style={[s.flex, { backgroundColor: palette.background }]}>
        <PlayBar
          items={[
            { label: 'Score', value: String(score) },
            { label: 'Time', value: `${secondsLeft}s` },
          ]}
          fraction={secondsLeft / POT_ODDS_DURATION}
        />
        <ScrollView style={s.flex} contentContainerStyle={s.play} keyboardShouldPersistTaps="always">
          <View style={styles.question}>
            <Text style={[s.caption, { color: palette.textSecondary }]}>
              {ODDS_KIND_LABELS[problem.kind].toUpperCase()}
            </Text>
            <Text style={[styles.text, { color: palette.text }]} accessibilityLiveRegion="polite">
              {problem.text}
            </Text>
          </View>
          <View style={styles.answerRow}>
            <TextInput
              value={input}
              onChangeText={onChangeText}
              autoFocus
              keyboardType="number-pad"
              inputMode="numeric"
              autoComplete="off"
              autoCorrect={false}
              submitBehavior="submit"
              accessibilityLabel="Your answer as a percentage"
              placeholder="?"
              placeholderTextColor={palette.textSecondary}
              selectionColor={palette.tint}
              style={[styles.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.tint }]}
            />
            <Text style={[styles.percent, { color: palette.textSecondary }]}>%</Text>
            <View style={s.flex} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Skip this question"
              onPress={skip}
              hitSlop={8}
              style={({ pressed }) => [styles.skip, { backgroundColor: palette.raised }, pressed && styles.pressed]}>
              <Text style={[styles.skipLabel, { color: palette.text }]}>Skip</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <PracticeScreen
      result={
        finished ? (
          <View style={s.stack}>
            <ResultCard
              caption="Score"
              value={String(finished.score)}
              lines={[`Correct in ${POT_ODDS_DURATION} seconds`]}
              bestLine={bestLine(finished.newBest, finished.best !== null ? String(finished.best) : null)}
              newBest={finished.newBest}
            />
            {finished.misses.length > 0 ? (
              <DetailCard>
                <Text style={[s.caption, { color: palette.textSecondary }]}>SKIPPED</Text>
                {finished.misses.map((miss, index) => (
                  <View key={index} style={styles.miss}>
                    <Text style={[s.note, { color: palette.textSecondary }]}>{miss.text}</Text>
                    <Text style={[styles.method, { color: palette.text }]}>{miss.method}</Text>
                  </View>
                ))}
              </DetailCard>
            ) : null}
          </View>
        ) : undefined
      }
      intro="Price a call against the pot, in your head, against a clock."
      rules={[
        `${POT_ODDS_DURATION} seconds. Type whole percentages; they submit themselves. One point out still counts.`,
        Object.values(ODDS_KIND_LABELS).join(' · '),
        'Skip moves on, and the method shows at the end.',
        'A maths drill, not a gambling product. Nothing is staked and nothing is won.',
      ]}
      bestNote={best !== null ? `Your best: ${best}` : 'No score yet'}
      startLabel={phase === 'finished' ? 'Play again' : 'Start'}
      onStart={start}
    />
  );
}

const styles = StyleSheet.create({
  question: {
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  text: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '600',
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  input: {
    width: 132,
    height: 64,
    textAlign: 'center',
    fontSize: 32,
    fontWeight: '600',
    borderWidth: 2,
    borderRadius: Radius.small,
    ...Tabular,
  },
  percent: {
    fontSize: 24,
    fontWeight: '500',
  },
  skip: {
    minHeight: 44,
    minWidth: 72,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  miss: {
    gap: 2,
  },
  method: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
});
