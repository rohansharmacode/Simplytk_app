import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  DrillScroll,
  Lobby,
  ResultCard,
  ReviewCard,
  ReviewHeading,
  ReviewText,
  RunHeader,
  TextButton,
  kitStyles,
  useCountdown,
} from '@/components/drills/oa-kit';
import { NumberPad, type PadKey } from '@/components/number-pad';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { applyKey } from '@/lib/daily/answers';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import {
  SPRINT_SECONDS,
  sequenceRun,
  sequenceText,
  sprintMisses,
  takeTurn,
  type SprintMiss,
} from '@/lib/oa/drills';
import { explainSequence } from '@/lib/oa/sequence-explain';
import {
  fracText,
  sequenceAnswerMatches,
  type SequenceBankQuestion,
  type SequenceTier,
} from '@/lib/oa/sequence-bank';

const VARIANT = `${SPRINT_SECONDS}s`;

type Mode = {
  slug: string;
  tier: SequenceTier;
  heading: string;
  intro: string;
  rules: string[];
  benchmark: string;
  /** The other versions of the drill, as the site links them under its intro. */
  siblings: { note: string; label: string; slug: string }[];
};

const NORMAL: Mode = {
  slug: 'sequences',
  tier: 'all',
  heading: `${SPRINT_SECONDS} seconds on the clock`,
  intro: 'Find the next term. 500 patterns modelled on the number-logic tests in trading and finance OAs.',
  rules: [
    'Type the next term on the keypad and press return. Whole numbers, fractions (7/10) and decimals all work.',
    'Two warm-ups, then it gets harder. Skip anything slow: a skip costs nothing.',
    'A wrong answer just waits for another try.',
  ],
  benchmark: 'Strong candidates clear 10+ patterns in 120 seconds.',
  siblings: [
    { note: 'Too easy?', label: 'Hard mode', slug: 'sequences-hard' },
    { note: 'Sitting the real thing soon?', label: 'Full test, 26 in 25', slug: 'sequences-test' },
  ],
};

const HARD: Mode = {
  slug: 'sequences-hard',
  tier: 'hard',
  heading: `${SPRINT_SECONDS} seconds on the clock`,
  intro: 'Only the hardest pattern families, on their own board. No warm-ups.',
  rules: [
    'Type the next term on the keypad and press return. Whole numbers, fractions (7/10) and decimals all work.',
    'Expect to skip more than usual: a skip costs nothing.',
  ],
  benchmark: 'Strong candidates clear 5+ hard patterns in 120 seconds.',
  siblings: [{ note: 'Want warm-ups?', label: 'Normal mode', slug: 'sequences' }],
};

export function SequencesDrill() {
  return <SequenceSprint mode={NORMAL} />;
}

export function SequencesHardDrill() {
  return <SequenceSprint mode={HARD} />;
}

type Result = {
  score: number;
  newBest: boolean;
  misses: SprintMiss<SequenceBankQuestion>[];
};

function SequenceSprint({ mode }: { mode: Mode }) {
  const palette = usePalette();
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [playing, setPlaying] = useState(false);
  const best = getBestScore(mode.slug, VARIANT);

  const finish = (score: number, misses: SprintMiss<SequenceBankQuestion>[]) => {
    const newBest = recordScore(mode.slug, VARIANT, score);
    setResult({ score, newBest, misses });
    hapticFinished();
    setPlaying(false);
  };

  if (playing) {
    return <Board key={run} mode={mode} onFinish={finish} />;
  }

  const start = () => {
    setRun((n) => n + 1);
    setPlaying(true);
  };

  return (
    <DrillScroll>
      {result ? (
        <>
          <ResultCard
            caption="Score"
            value={result.score}
            lines={[mode.benchmark]}
            newBest={result.newBest}
            best={getBestScore(mode.slug, VARIANT)}
          />
          <MissedReview misses={result.misses} />
        </>
      ) : null}
      <Lobby
        heading={result ? 'Go again' : mode.heading}
        intro={result ? 'A new set of patterns each run.' : mode.intro}
        rules={result ? [] : mode.rules}
        best={best !== null ? `Your best: ${best}` : 'No score yet'}
        startLabel={result ? 'Play again' : 'Start'}
        onStart={start}
      />
      <View style={styles.siblings}>
        {mode.siblings.map((sibling) => (
          <View key={sibling.slug} style={styles.sibling}>
            <Text style={[styles.hint, { color: palette.textSecondary }]}>{sibling.note}</Text>
            <TextButton label={sibling.label} tone="tint" onPress={() => router.push(`/play/${sibling.slug}`)} />
          </View>
        ))}
      </View>
    </DrillScroll>
  );
}

function MissedReview({ misses }: { misses: SprintMiss<SequenceBankQuestion>[] }) {
  if (misses.length === 0) return null;
  return (
    <View style={styles.review}>
      <ReviewHeading>Missed</ReviewHeading>
      {misses.map(({ problem, skipped }, index) => {
        const rule = explainSequence(problem);
        return (
          <ReviewCard key={`${problem.id}-${index}`}>
            <ReviewText strong>{sequenceText(problem.terms)}</ReviewText>
            <ReviewText>
              {skipped ? 'Skipped.' : 'Out of time.'} Answer: {fracText(problem.answer)}
            </ReviewText>
            {rule ? <ReviewText>{rule}</ReviewText> : null}
          </ReviewCard>
        );
      })}
    </View>
  );
}

function Board({
  mode,
  onFinish,
}: {
  mode: Mode;
  onFinish: (score: number, misses: SprintMiss<SequenceBankQuestion>[]) => void;
}) {
  const palette = usePalette();
  const [problems] = useState(() => sequenceRun(mode.tier, `${Date.now()}:${Math.random()}`));
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [wrong, setWrong] = useState(false);
  const [score, setScore] = useState(0);
  const [deadline] = useState(() => Date.now() + SPRINT_SECONDS * 1000);
  const skipped = useRef<SequenceBankQuestion[]>([]);
  const lastAnswer = useRef<number | null>(null);
  const problem = problems[index] ?? null;

  const seconds = useCountdown(deadline, () => onFinish(score, sprintMisses(skipped.current, problem)));

  const advance = () => {
    setInput('');
    setWrong(false);
    if (index + 1 >= problems.length) {
      onFinish(score, sprintMisses(skipped.current, null));
      return;
    }
    setIndex(index + 1);
  };

  const onKey = (key: PadKey) => {
    setWrong(false);
    setInput((value) => applyKey(value, key, true));
  };

  const submit = () => {
    if (!problem || input === '') return;
    if (sequenceAnswerMatches(input, problem.answer)) {
      // A wrong try records nothing, as on the site, so only a right one takes a turn.
      if (!takeTurn(lastAnswer)) return;
      hapticCorrect();
      setScore((s) => s + 1);
      advance();
    } else {
      hapticWrong();
      setWrong(true);
    }
  };

  const skip = () => {
    if (!problem || !takeTurn(lastAnswer)) return;
    skipped.current = [...skipped.current, problem];
    advance();
  };

  if (!problem) return null;
  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <RunHeader left={`Score ${score}`} seconds={seconds} total={SPRINT_SECONDS} short />
      <View style={[kitStyles.board, styles.flex]}>
        <View style={styles.prompt}>
          <Text
            style={[styles.terms, Tabular, { color: palette.text }]}
            accessibilityRole="header"
            accessibilityLabel={`Sequence: ${problem.terms.join(', ')}, then what?`}
            adjustsFontSizeToFit
            numberOfLines={3}>
            {sequenceText(problem.terms)}
          </Text>
        </View>
        <View
          style={[
            styles.answer,
            { backgroundColor: palette.surface, borderColor: wrong ? palette.danger : palette.tint },
          ]}
          accessible
          accessibilityLabel={input === '' ? 'Your answer, empty' : `Your answer, ${input}`}
          accessibilityLiveRegion="polite">
          <Text style={[styles.answerText, Tabular, { color: input === '' ? palette.faint : palette.text }]}>
            {input === '' ? '?' : input}
          </Text>
        </View>
        <Text
          style={[styles.flash, { color: wrong ? palette.danger : 'transparent' }]}
          accessibilityLiveRegion="assertive">
          {wrong ? 'Not quite. Try again or skip.' : ' '}
        </Text>
        <View style={styles.spacer} />
        <NumberPad onKey={onKey} onEnter={submit} fraction canSubmit={input !== ''} />
        <View style={kitStyles.footerRow}>
          <TextButton label="Skip" onPress={skip} />
          <Text style={[styles.hint, { color: palette.textSecondary }]}>Return to submit. 7/10 works.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  prompt: {
    minHeight: 96,
    justifyContent: 'center',
  },
  terms: {
    fontSize: 32,
    fontWeight: '700',
    textAlign: 'center',
  },
  answer: {
    alignSelf: 'center',
    minWidth: 200,
    alignItems: 'center',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.five,
    borderWidth: 2,
    borderRadius: Radius.card,
  },
  answerText: {
    fontSize: 32,
    fontWeight: '600',
  },
  flash: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '500',
  },
  spacer: {
    flex: 1,
  },
  hint: {
    fontSize: 13,
  },
  review: {
    gap: Spacing.three,
  },
  siblings: {
    gap: Spacing.one,
  },
  sibling: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
