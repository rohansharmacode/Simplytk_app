import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NumericalTableView } from '@/components/drills/numerical-reasoning-table';
import {
  PracticeNote,
  ReadyIntro,
  ResultCard,
  Reveal,
  RunBar,
  SectionLabel,
  StartButton,
  partStyles,
} from '@/components/drills/numerical-reasoning-parts';
import { Text } from '@/components/text';
import { Radius, Readable, Spacing, Tabular } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  EMPTY_NUMERICAL_TALLY,
  NUMERICAL_EXAMPLE,
  acceptsAnswer,
  answerNumerical,
  formatRunClock,
  numericalSummary,
  type NumericalTally,
} from '@/lib/drills/numerical-reasoning';
import {
  FAMILY_NAMES,
  NUMERICAL_DURATION,
  NUMERICAL_ITEM_COUNT,
  generateNumericalSession,
  type NumericalProblem,
} from '@/lib/drills/site/numerical-reasoning';
import { hapticFinished } from '@/lib/haptics';

const SLUG = 'numerical-reasoning';
const VARIANT = 'best';

type Phase = 'ready' | 'playing' | 'done';

/**
 * Numerical Reasoning: twelve table questions in eighteen minutes, five options each, in the
 * format of SHL Verify, Cappfinity's numerical module and Talent Q Elements. As on the site,
 * nothing is marked during the run, one point per right answer with nothing taken off, and
 * every question missed or skipped comes back at the end with its table and working.
 */
export function NumericalReasoningDrill() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>('ready');
  useLeaveGuard(phase === 'playing');
  const [problems, setProblems] = useState<NumericalProblem[]>([]);
  const [index, setIndex] = useState(0);
  const [tally, setTally] = useState<NumericalTally>(EMPTY_NUMERICAL_TALLY);
  const [remaining, setRemaining] = useState(NUMERICAL_DURATION);
  const [newBest, setNewBest] = useState(false);
  const endsAt = useRef(0);
  const lastAnswer = useRef<number | null>(null);
  const best = getBestScore(SLUG, VARIANT);

  const start = () => {
    setProblems(generateNumericalSession(Math.random));
    setIndex(0);
    setTally(EMPTY_NUMERICAL_TALLY);
    setRemaining(NUMERICAL_DURATION);
    setNewBest(false);
    endsAt.current = Date.now() + NUMERICAL_DURATION * 1000;
    lastAnswer.current = null;
    setPhase('playing');
  };

  const finish = (final: NumericalTally) => {
    setTally(final);
    setNewBest(recordScore(SLUG, VARIANT, final.correct));
    hapticFinished();
    setPhase('done');
  };

  // An effect event, so the clock ends the run with the latest tally without restarting.
  const timeUp = useEffectEvent(() => finish(tally));

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = setInterval(() => {
      const left = (endsAt.current - Date.now()) / 1000;
      setRemaining(left);
      if (left <= 0) {
        clearInterval(timer);
        timeUp();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [phase]);

  const submit = (picked: string | null) => {
    const problem = problems[index];
    // An event handler, never called while rendering; the compiler can't tell here.
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();
    // Out of time, the clock's next tick ends the run; nothing counts in between.
    if (phase !== 'playing' || !problem || now >= endsAt.current || !acceptsAnswer(lastAnswer.current, now)) return;
    lastAnswer.current = now;
    const next = answerNumerical(tally, problem, picked);
    if (index + 1 >= problems.length) {
      finish(next);
    } else {
      setTally(next);
      setIndex(index + 1);
    }
  };

  if (phase === 'playing' && problems[index]) {
    const problem = problems[index];
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <RunBar
          left={`${index + 1}/${problems.length}`}
          right={formatRunClock(Math.ceil(remaining))}
          rightLabel="Time left"
          progress={remaining / NUMERICAL_DURATION}
        />
        <ScrollView
          key={index}
          contentContainerStyle={[styles.play, { paddingBottom: Spacing.six + insets.bottom }, Readable]}
          contentInsetAdjustmentBehavior="never">
          <NumericalTableView table={problem.table} />
          <Text style={[partStyles.question, { color: palette.text }]} accessibilityRole="header">
            {problem.question}
          </Text>
          <View style={styles.options} accessibilityLabel="Options">
            {problem.options.map((option, n) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={`Option ${n + 1}: ${option}`}
                onPress={() => submit(option)}
                style={({ pressed }) => [
                  styles.option,
                  { backgroundColor: pressed ? palette.tintSoft : palette.surface, borderColor: palette.hair },
                  pressed && partStyles.pressed,
                ]}>
                <Text style={[styles.optionNumber, { color: palette.faint }]}>{n + 1}</Text>
                <Text style={[styles.optionText, Tabular, { color: palette.text }]}>{option}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.footer}>
            <Pressable accessibilityRole="button" onPress={() => submit(null)} hitSlop={12} style={styles.skip}>
              <Text style={[styles.skipLabel, { color: palette.tint }]}>Skip</Text>
            </Pressable>
            <Text style={[partStyles.note, Tabular, { color: palette.textSecondary }]}>
              {tally.correct + tally.wrong} answered, {tally.skipped} skipped
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[partStyles.content, Readable]}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' ? (
        <ResultCard
          caption="Score"
          value={tally.correct}
          unit={`/${NUMERICAL_ITEM_COUNT}`}
          detail={numericalSummary(tally)}
          newBest={newBest}
          bestLine={best !== null ? `Your best: ${best}/${NUMERICAL_ITEM_COUNT}` : 'No score this time'}
        />
      ) : (
        <>
          <ReadyIntro
            intro="Twelve table questions in eighteen minutes, SHL and Cappfinity style."
            rules={[
              'One table, one question, five options. No penalty for a wrong answer.',
              'Nothing is marked until the end, and a skipped question can’t be returned to.',
              'The run ends when the clock does or when you answer the last question.',
              'Read the units first: a table in £000s with options in pounds is the classic trap.',
            ]}
          />
          <Reveal label="How one is solved">
            <NumericalTableView table={NUMERICAL_EXAMPLE.table} compact />
            <Text style={[partStyles.body, styles.semibold, { color: palette.text }]}>{NUMERICAL_EXAMPLE.question}</Text>
            <Text style={[partStyles.note, { color: palette.textSecondary }]}>
              Options: {NUMERICAL_EXAMPLE.options.join(', ')}.
            </Text>
            <Text style={[partStyles.note, { color: palette.textSecondary }]}>
              Answer: {NUMERICAL_EXAMPLE.answer}. {NUMERICAL_EXAMPLE.explanation}
            </Text>
          </Reveal>
          <Text style={[partStyles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${best}/${NUMERICAL_ITEM_COUNT}` : 'No score yet'}
          </Text>
        </>
      )}

      <StartButton label={phase === 'done' ? 'Play again' : 'Start'} onPress={start} />
      <PracticeNote names="SHL, Cappfinity, Korn Ferry" />

      {phase === 'done' && tally.missed.length > 0 ? (
        <View style={styles.review}>
          <SectionLabel>Missed</SectionLabel>
          {tally.missed.map((miss, n) => (
            <View key={n} style={styles.missed}>
              <Text style={[styles.family, { color: palette.tint }]}>{FAMILY_NAMES[miss.problem.family]}</Text>
              <NumericalTableView table={miss.problem.table} compact />
              <Text style={[partStyles.body, styles.semibold, { color: palette.text }]}>{miss.problem.question}</Text>
              <Text style={[partStyles.note, { color: palette.textSecondary }]}>
                {miss.picked === null ? 'Skipped.' : `You picked ${miss.picked}.`} Answer:{' '}
                <Text style={[styles.semibold, { color: palette.text }]}>{miss.problem.answer}</Text>.
              </Text>
              <Text style={[partStyles.note, { color: palette.textSecondary }]}>{miss.problem.explanation}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  play: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  options: {
    gap: Spacing.two,
  },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  optionNumber: {
    width: 14,
    fontSize: 12,
    fontWeight: '600',
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skip: {
    minHeight: 44,
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  review: {
    gap: Spacing.five,
  },
  missed: {
    gap: Spacing.two,
  },
  family: {
    fontSize: 13,
    fontWeight: '600',
  },
  semibold: {
    fontWeight: '600',
  },
});
