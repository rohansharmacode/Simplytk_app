import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  DrillScroll,
  Lobby,
  OptionButton,
  ResultCard,
  ReviewCard,
  ReviewHeading,
  ReviewText,
  RunHeader,
  TextButton,
  kitStyles,
  useCountdown,
  type OptionState,
} from '@/components/drills/oa-kit';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import { deadlineIn, expiredClocks, netScore, takeTurn } from '@/lib/oa/drills';
import { writeOption, type ProbabilityNotation, type ProbabilityProblem } from '@/lib/oa/probability-bank';
import { explainProbability, explanationVerdict, trapNote } from '@/lib/oa/probability-explain';
import { PROBABILITY_HARD, PROBABILITY_STANDARD, type ProbabilityMode } from '@/lib/oa/probability-modes';

const VARIANT = 'run';
/** How long the standard drill shows the right option after a pick, as on the site. */
const REVEAL_MS = 550;

type ReviewItem = { problem: ProbabilityProblem; picked: string | null; expired: boolean };
type Tally = { correct: number; wrong: number; skipped: number; review: ReviewItem[] };

type Copy = { slug: string; intro: string; rules: string[]; topics: string };

const STANDARD_COPY: Copy = {
  slug: 'probability',
  intro: 'Timed five-option probability, where a wrong answer costs a point.',
  rules: [
    'Six minutes of probability. No going back. Right +1, wrong -1, skip 0.',
    'Your score is what is left, floored at zero, so guessing at random loses marks on average.',
    'The right option shows after each pick. The fast route to every miss is shown at the end.',
  ],
  topics:
    'Cards and dice, Bayes, birthdays, gambler’s ruin, runs, rerolls, coupons and hats. Wrong options are common mistakes.',
};

const HARD_COPY: Copy = {
  slug: 'probability-hard',
  intro:
    'The Beat the Odds format: 30 questions, 90 seconds each, pick the closest of five round values. No feedback until the end, then the fast route to every question you missed.',
  rules: [
    '30 questions, each on its own 90 second clock. No going back. Right +1, wrong -1, skip 0.',
    'When a question’s clock runs out it is skipped for you.',
    'Up to 45 minutes; most finish in fifteen to twenty.',
  ],
  topics:
    'Coin pairings, grid escapes, martingales, stopping rolls, gambler’s ruin, runs, coupon collecting and Bayes. The options are round and far apart, so estimate and pick the closest: 0.31 is 0.3.',
};

export function ProbabilityDrill() {
  return <Probability mode={PROBABILITY_STANDARD} copy={STANDARD_COPY} />;
}

export function ProbabilityHardDrill() {
  return <Probability mode={PROBABILITY_HARD} copy={HARD_COPY} />;
}

function Probability({ mode, copy }: { mode: ProbabilityMode; copy: Copy }) {
  const palette = usePalette();
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState<(Tally & { newBest: boolean }) | null>(null);
  const best = getBestScore(copy.slug, VARIANT);
  const outOf = mode.clock.kind === 'question' ? mode.clock.questions : undefined;

  if (playing) {
    return (
      <Board
        key={run}
        mode={mode}
        onFinish={(tally) => {
          const newBest = recordScore(copy.slug, VARIANT, netScore(tally.correct, tally.wrong));
          hapticFinished();
          setDone({ ...tally, newBest });
          setPlaying(false);
        }}
      />
    );
  }

  return (
    <DrillScroll>
      {done ? (
        <>
          <ResultCard
            caption="Score"
            value={netScore(done.correct, done.wrong)}
            outOf={outOf}
            lines={[
              `${done.correct} correct, ${done.wrong} wrong, ${done.skipped} skipped`,
              ...(done.wrong > 0 && done.correct > 0 && done.wrong > done.correct
                ? ['More wrong than right. Skip when unsure.']
                : []),
            ]}
            newBest={done.newBest}
            best={getBestScore(copy.slug, VARIANT)}
          />
          {done.review.length > 0 ? (
            <View style={styles.section}>
              <ReviewHeading>Missed</ReviewHeading>
              {done.review.map((item, index) => (
                <ReviewCard key={index}>
                  <ReviewText strong>{item.problem.prompt}</ReviewText>
                  <ReviewText>
                    {writeOption(item.problem.answerLabel, mode.notation)}
                    {item.picked === null
                      ? item.expired
                        ? ' · timed out'
                        : ' · skipped'
                      : ` · you picked ${writeOption(item.picked, mode.notation)}`}
                  </ReviewText>
                  <Route problem={item.problem} notation={mode.notation} picked={item.picked} />
                </ReviewCard>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
      <Lobby
        heading={done ? 'Go again' : mode.title}
        intro={copy.intro}
        rules={copy.rules}
        best={best !== null ? `Your best: ${best}` : 'No score yet'}
        startLabel={done ? 'Again' : 'Start'}
        onStart={() => {
          setRun((n) => n + 1);
          setPlaying(true);
        }}>
        <View style={styles.topics}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>WHAT COMES UP</Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{copy.topics}</Text>
        </View>
      </Lobby>
    </DrillScroll>
  );
}

/** The fast route to one question, under it in the review (the site's ProbabilityRoute). */
function Route({
  problem,
  notation,
  picked,
}: {
  problem: ProbabilityProblem;
  notation: ProbabilityNotation;
  picked: string | null;
}) {
  const palette = usePalette();
  const explanation = explainProbability(problem, notation);
  if (!explanation) return <ReviewText>{problem.working}</ReviewText>;
  const note = trapNote(problem, explanation, picked, notation);
  return (
    <View style={[styles.route, { backgroundColor: palette.raised }]}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>
        {explanation.exact ? 'FAST ROUTE' : 'ESTIMATE'}
      </Text>
      <Text style={[styles.body, { color: palette.text }]}>{explanation.idea}</Text>
      {explanation.steps.map((step, i) => (
        <Text key={step} style={[styles.step, Tabular, { color: palette.textSecondary }]}>
          {i + 1}. {step}
        </Text>
      ))}
      <Text style={[styles.body, { color: palette.text }]}>{explanationVerdict(problem, explanation, notation)}</Text>
      {explanation.check ? (
        <Text style={[styles.step, { color: palette.textSecondary }]}>
          <Text style={[styles.strong, { color: palette.text }]}>Check. </Text>
          {explanation.check}
        </Text>
      ) : null}
      {explanation.trap ? (
        <Text style={[styles.step, { color: palette.textSecondary }]}>
          <Text style={[styles.strong, { color: palette.text }]}>Trap. </Text>
          {explanation.trap}
          {note ? ` ${note}` : ''}
        </Text>
      ) : null}
    </View>
  );
}

function Board({ mode, onFinish }: { mode: ProbabilityMode; onFinish: (tally: Tally) => void }) {
  const palette = usePalette();
  const perQuestion = mode.clock.kind === 'question';
  const clockMs = mode.clock.seconds * 1000;
  const [problems] = useState(() => mode.generate());
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [tally, setTally] = useState<Tally>({ correct: 0, wrong: 0, skipped: 0, review: [] });
  const [deadline, setDeadline] = useState(() => deadlineIn(clockMs));
  const tallyRef = useRef(tally);
  const lastAnswer = useRef<number | null>(null);
  const reveal = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ended = useRef(false);
  const problem = problems[index];

  useEffect(
    () => () => {
      if (reveal.current) clearTimeout(reveal.current);
    },
    [],
  );

  const update = (next: Tally) => {
    tallyRef.current = next;
    setTally(next);
  };

  const finish = () => {
    if (ended.current) return;
    ended.current = true;
    if (reveal.current) clearTimeout(reveal.current);
    onFinish(tallyRef.current);
  };

  /** Moves on to question `next`, or ends the run once the set is used up. */
  const moveTo = (next: number, nextDeadline: number) => {
    if (next >= problems.length) {
      finish();
      return;
    }
    setPicked(null);
    setIndex(next);
    if (perQuestion) setDeadline(nextDeadline);
  };

  const onClock = () => {
    if (!perQuestion) {
      finish();
      return;
    }
    // The question's clock ran out: it is skipped for you, and so is every later one whose
    // whole clock also passed while the phone was asleep.
    const count = expiredClocks(deadline, Date.now(), clockMs);
    const expired = problems.slice(index, index + count).map((p) => ({ problem: p, picked: null, expired: true }));
    const current = tallyRef.current;
    update({ ...current, skipped: current.skipped + expired.length, review: [...current.review, ...expired] });
    if (reveal.current) clearTimeout(reveal.current);
    moveTo(index + count, deadline + count * clockMs);
  };

  const secondsLeft = useCountdown(deadline, onClock);

  const pick = (option: string) => {
    if (!problem || picked !== null || !takeTurn(lastAnswer)) return;
    setPicked(option);
    const right = option === problem.answerLabel;
    const current = tallyRef.current;
    if (right) {
      hapticCorrect();
      update({ ...current, correct: current.correct + 1 });
    } else {
      hapticWrong();
      update({
        ...current,
        wrong: current.wrong + 1,
        review: [...current.review, { problem, picked: option, expired: false }],
      });
    }
    // The standard drill shows the right option for a moment; the hard mode gives nothing
    // away until the end, as the real round does.
    if (mode.feedback) {
      reveal.current = setTimeout(() => moveTo(index + 1, deadlineIn(clockMs)), REVEAL_MS);
    } else {
      moveTo(index + 1, deadlineIn(clockMs));
    }
  };

  const skip = () => {
    if (!problem || picked !== null || !takeTurn(lastAnswer)) return;
    const current = tallyRef.current;
    update({
      ...current,
      skipped: current.skipped + 1,
      review: [...current.review, { problem, picked: null, expired: false }],
    });
    moveTo(index + 1, deadlineIn(clockMs));
  };

  if (!problem) return null;
  const optionState = (option: string): OptionState => {
    if (picked === null) return 'idle';
    if (mode.feedback && option === problem.answerLabel) return 'right';
    if (option === picked) return mode.feedback ? 'wrong' : 'picked';
    return 'idle';
  };

  const counter = `${index + 1}${mode.clock.kind === 'question' ? `/${mode.clock.questions}` : ''}${
    mode.feedback ? ` · ${tally.correct} right, ${tally.wrong} wrong` : ''
  }`;

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <RunHeader
        left={counter}
        seconds={secondsLeft}
        total={mode.clock.seconds}
        urgent={perQuestion && secondsLeft <= 10}
        short={!perQuestion}
      />
      <ScrollView contentContainerStyle={kitStyles.board}>
        <Text style={[styles.prompt, { color: palette.text }]} accessibilityLiveRegion="polite">
          {problem.prompt}
        </Text>
        {mode.closest ? (
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            Pick the closest. The exact answer may not be listed.
          </Text>
        ) : null}
        <View style={kitStyles.options}>
          {problem.options.map((option) => (
            <OptionButton
              key={option}
              label={writeOption(option, mode.notation)}
              state={optionState(option)}
              disabled={picked !== null}
              onPress={() => pick(option)}
            />
          ))}
        </View>
        <View style={kitStyles.footerRow}>
          <TextButton label="Skip" onPress={skip} disabled={picked !== null} />
          <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>{tally.skipped} skipped</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  section: {
    gap: Spacing.three,
  },
  topics: {
    gap: Spacing.one,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  prompt: {
    fontSize: 18,
    lineHeight: 26,
  },
  small: {
    fontSize: 13,
  },
  route: {
    marginTop: Spacing.one,
    padding: Spacing.three,
    borderRadius: Radius.small,
    gap: Spacing.two,
  },
  step: {
    fontSize: 14,
    lineHeight: 20,
  },
  strong: {
    fontWeight: '600',
  },
});
