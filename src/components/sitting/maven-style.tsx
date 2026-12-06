import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { NumberPad, type PadKey } from '@/components/number-pad';
import { ActionRow, AnswerBox, Choice, Prose, ReviewCard, ReviewList, Status, TallyRow, TextAction } from '@/components/sitting/parts';
import { SittingRunner, type SittingControls } from '@/components/sitting/runner';
import { Text } from '@/components/text';
import { Button, Card } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  describeInterval,
  describeMavenTally,
  emptyMavenTally,
  formatEstimate,
  generateMavenSession,
  intervalAnswer,
  MAVEN_BREAK_SECONDS,
  MAVEN_INTERVAL_CONFIDENCE,
  MAVEN_INTERVAL_MAX_RATIO,
  MAVEN_MAX_SCORE,
  MAVEN_SECTIONS,
  MAVEN_SITTING_SECONDS,
  MAVEN_SPECS,
  mavenAnswerText,
  mavenSectionAt,
  mavenSectionStart,
  parseEstimate,
  scoreMavenAnswer,
  sequencePromptText,
  totalMavenScore,
  type MavenItem,
  type MavenSection,
  type MavenSectionTally,
} from '@/lib/assessments/maven-style';
import { explainSequence } from '@/lib/assessments/sequence-explain';
import { applyKey } from '@/lib/daily/answers';
import { clockText, type SittingPlan } from '@/lib/sitting';

/** One missed, skipped or unreached item. `answer` is null for a skip, undefined when the clock ran out first. */
type ReviewItem = { index: number; item: MavenItem; answer: string | null | undefined; points: number };

type Paper = {
  items: MavenItem[];
  index: number;
  tallies: Record<MavenSection, MavenSectionTally>;
  review: ReviewItem[];
  itemStartedAt: number;
};

const PLAN: SittingPlan = {
  briefSeconds: MAVEN_BREAK_SECONDS,
  sections: MAVEN_SECTIONS.map((section) => ({
    key: section,
    label: MAVEN_SPECS[section].label,
    seconds: MAVEN_SPECS[section].seconds,
  })),
};

/** The brief before each section, in the site's words. */
const SECTION_BRIEFS: Record<MavenSection, string> = {
  maths: 'Type each answer and press Enter. About six seconds each. No calculator, no paper.',
  sequences:
    'Type the next term: a number, or a letter read as its place in the alphabet. About twelve seconds each.',
  probability: 'Pick one of five. A wrong answer costs a point and a skip costs nothing. About ninety seconds each.',
  estimation: `Give a ${MAVEN_INTERVAL_CONFIDENCE}% interval. It scores when the value is inside and the upper bound is at most ${MAVEN_INTERVAL_MAX_RATIO} times the lower. Reason out loud.`,
};

function questions(count: number) {
  return `${count} ${count === 1 ? 'question' : 'questions'}`;
}

/**
 * The Maven-Style Assessment (simplytk.com/maven-style-assessment): mental maths, sequences,
 * probability and one estimate, each on its own clock with a 30 second brief before it. No
 * feedback and no going back until the end, where every miss is listed with its answer.
 */
export function MavenStyleDrill() {
  return (
    <SittingRunner<Paper>
      slug="maven-style-assessment"
      intro={`Modelled on the Maven Securities trading OA. Four sections, ${clockText(MAVEN_SITTING_SECONDS)} at most: each has its own clock and a ${MAVEN_BREAK_SECONDS} second brief.`}
      parts={MAVEN_SECTIONS.map((section, i) => {
        const spec = MAVEN_SPECS[section];
        return { label: `${i + 1}. ${spec.label}`, detail: `${questions(spec.count)} in ${clockText(spec.seconds)}` };
      })}
      rules={[
        `A point a question, ${MAVEN_MAX_SCORE} in all. No feedback, no going back.`,
        'Nothing is deducted on the typed sections. On probability a wrong pick costs a point and a skip costs nothing; the section never goes below zero.',
        `The estimate scores when the true value is inside your interval and the upper bound is at most ${MAVEN_INTERVAL_MAX_RATIO} times the lower.`,
      ]}
      plan={PLAN}
      brief={(section) => {
        const key = MAVEN_SECTIONS[section];
        const spec = MAVEN_SPECS[key];
        return { title: `${spec.label}: ${questions(spec.count)} in ${clockText(spec.seconds)}`, body: SECTION_BRIEFS[key] };
      }}
      build={() => ({
        items: generateMavenSession(),
        index: 0,
        tallies: {
          maths: emptyMavenTally(),
          sequences: emptyMavenTally(),
          probability: emptyMavenTally(),
          estimation: emptyMavenTally(),
        },
        review: [],
        itemStartedAt: Date.now(),
      })}
      onSectionEnd={(paper, section) => {
        // The items the section's clock cut off are listed as not reached.
        const key = MAVEN_SECTIONS[section];
        while (paper.index < paper.items.length && mavenSectionAt(paper.index) === key) {
          paper.review.push({ index: paper.index, item: paper.items[paper.index], answer: undefined, points: 0 });
          paper.index += 1;
        }
        paper.itemStartedAt = Date.now();
      }}
      board={(paper, controls) => <Board paper={paper} controls={controls} />}
      result={(paper) => {
        const sectionsReached = MAVEN_SECTIONS.filter((section) => paper.tallies[section].answered > 0).length;
        return {
          score: totalMavenScore(paper.tallies),
          max: MAVEN_MAX_SCORE,
          detail: `${sectionsReached} of ${MAVEN_SECTIONS.length} sections answered.`,
        };
      }}
      review={(paper) => <Review paper={paper} />}
    />
  );
}

function Board({ paper, controls }: { paper: Paper; controls: SittingControls<Paper> }) {
  const section = MAVEN_SECTIONS[controls.section];
  const [index, setIndex] = useState(() => Math.max(paper.index, mavenSectionStart(section)));
  const [typed, setTyped] = useState('');
  const [low, setLow] = useState('');
  const [high, setHigh] = useState('');
  const item = paper.items[index];
  if (!item || item.section !== section) return null;
  const spec = MAVEN_SPECS[section];

  const settle = (answer: string | null) => {
    controls.update((p) => {
      const tally = p.tallies[section];
      tally.answered += 1;
      tally.seconds += (Date.now() - p.itemStartedAt) / 1000;
      if (answer === null) {
        tally.skipped += 1;
        p.review.push({ index, item, answer: null, points: 0 });
      } else {
        const points = scoreMavenAnswer(item, answer);
        tally.points += points;
        if (points > 0) tally.correct += 1;
        else {
          tally.wrong += 1;
          p.review.push({ index, item, answer, points });
        }
      }
      p.index = index + 1;
      p.itemStartedAt = Date.now();
    });
    setTyped('');
    setLow('');
    setHigh('');
    const next = paper.items[index + 1];
    if (!next || next.section !== section) controls.endSection();
    else setIndex(index + 1);
  };

  const submitTyped = () => {
    if (typed.trim()) settle(typed.trim());
  };

  const a = parseEstimate(low);
  const b = parseEstimate(high);
  const intervalOk = a !== null && b !== null && b >= a;

  return (
    <View style={styles.board}>
      <Status>
        {index - mavenSectionStart(section) + 1} / {spec.count}
      </Status>

      {item.section === 'maths' || (item.section === 'sequences' && !item.letters) ? (
        <>
          <Prompt text={item.section === 'maths' ? item.prompt : sequencePromptText(item)} />
          <Typed value={typed} />
          <NumberPad
            fraction={item.section === 'sequences'}
            canSubmit={typed.trim() !== ''}
            onKey={(key: PadKey) => setTyped((now) => applyKey(now, key, item.section === 'sequences'))}
            onEnter={submitTyped}
          />
        </>
      ) : null}

      {item.section === 'sequences' && item.letters ? (
        <>
          <Prompt text={sequencePromptText(item)} />
          <View style={styles.centre}>
            <AnswerBox
              value={typed}
              onChangeText={(text) => setTyped(text.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase())}
              label="The next letter"
              keyboardType="default"
              autoCapitalize="characters"
              autoFocus
              onSubmit={submitTyped}
              placeholder="Next letter"
            />
          </View>
          <Button label="Enter" onPress={submitTyped} disabled={!typed.trim()} />
        </>
      ) : null}

      {item.section === 'probability' ? (
        <>
          <Prose size="lead">{item.prompt}</Prose>
          <View style={styles.options}>
            {item.options.map((option, i) => (
              <Choice key={option} label={option} badge={String.fromCharCode(65 + i)} selected={false} onPress={() => settle(option)} />
            ))}
          </View>
        </>
      ) : null}

      {item.section === 'estimation' ? (
        <>
          <Prose size="lead">
            {item.prompt}, in {item.unit}.
          </Prose>
          <Prose muted size="small">
            A {MAVEN_INTERVAL_CONFIDENCE}% interval. Reason out loud. 2.5k, 40m and 1.2bn work.
          </Prose>
          <AnswerBox value={low} onChangeText={setLow} label="Lower bound" keyboardType="default" width="100%" placeholder="Lower bound" />
          <AnswerBox value={high} onChangeText={setHigh} label="Upper bound" keyboardType="default" width="100%" placeholder="Upper bound" />
          <Status>
            {!low.trim() && !high.trim()
              ? 'Both bounds above zero.'
              : a === null
                ? 'The lower bound needs to be a number above zero.'
                : b === null
                  ? 'The upper bound needs to be a number above zero.'
                  : b < a
                    ? 'The upper bound needs to be at least the lower one.'
                    : `${formatEstimate(a)} to ${formatEstimate(b)}, a factor of ${(b / a).toFixed(1)}.`}
          </Status>
          <Button
            label="Submit interval"
            disabled={!intervalOk}
            onPress={() => {
              if (a !== null && b !== null && b >= a) settle(intervalAnswer(a, b));
            }}
          />
        </>
      ) : null}

      <ActionRow>
        <TextAction label="Skip" tone="muted" onPress={() => settle(null)} accessibilityLabel="Skip this question" />
        <Status>{spec.penalty < 0 ? '+1 right · -1 wrong' : '+1 right · no penalty'}</Status>
      </ActionRow>
    </View>
  );
}

function Prompt({ text }: { text: string }) {
  const palette = usePalette();
  return (
    <Text
      accessibilityRole="header"
      adjustsFontSizeToFit
      numberOfLines={2}
      style={[styles.prompt, Tabular, { color: palette.text }]}>
      {text}
    </Text>
  );
}

/** What has been typed on the keypad, in a box like a text field's. */
function Typed({ value }: { value: string }) {
  const palette = usePalette();
  return (
    <View
      accessible
      accessibilityLabel={value ? `Your answer, ${value}` : 'Your answer, empty'}
      style={[styles.typed, { backgroundColor: palette.surface, borderColor: palette.tint }]}>
      <Text style={[styles.typedText, Tabular, { color: value ? palette.text : palette.faint }]}>{value || 'Answer'}</Text>
    </View>
  );
}

function Review({ paper }: { paper: Paper }) {
  return (
    <>
      <Card>
        {MAVEN_SECTIONS.map((section) => {
          const tally = paper.tallies[section];
          return (
            <TallyRow
              key={section}
              label={MAVEN_SPECS[section].label}
              value={`${describeMavenTally(section, tally)} · ${tally.answered > 0 ? `${(tally.seconds / tally.answered).toFixed(1)}s a question` : 'Not reached'}`}
            />
          );
        })}
      </Card>
      {paper.tallies.probability.points < 0 ? (
        <Prose muted size="small">
          Probability went below zero and counts as zero. Skipping would have scored better.
        </Prose>
      ) : null}
      {paper.review.length > 0 ? (
        <ReviewList title="What you missed">
          {paper.review.map((entry) => (
            <ReviewEntry key={entry.index} entry={entry} />
          ))}
        </ReviewList>
      ) : null}
    </>
  );
}

function ReviewEntry({ entry }: { entry: ReviewItem }) {
  const { item, answer } = entry;
  const prompt =
    item.section === 'sequences' ? sequencePromptText(item) : item.section === 'estimation' ? `${item.prompt}, in ${item.unit}` : item.prompt;
  const yours =
    answer === undefined
      ? 'the clock ran out before this one'
      : answer === null
        ? 'you skipped this'
        : item.section === 'estimation'
          ? `you gave ${describeInterval(answer)}`
          : `you answered ${answer}`;
  const explanation =
    item.section === 'sequences'
      ? item.letters || item.answer === null
        ? item.explanation
        : (explainSequence({ terms: item.terms, answer: item.answer }) ?? item.explanation)
      : item.section === 'probability'
        ? item.working
        : item.section === 'estimation'
          ? `Scores when the value is inside and the upper bound is at most ${MAVEN_INTERVAL_MAX_RATIO} times the lower.`
          : null;
  return (
    <ReviewCard
      kicker={MAVEN_SPECS[item.section].label}
      status={answer === undefined ? 'Not reached' : answer === null ? 'Skipped' : 'Wrong'}
      tone={answer === undefined || answer === null ? 'blank' : 'wrong'}>
      <Prose>{prompt}</Prose>
      <Prose muted>
        Answer: {mavenAnswerText(item)} ({yours})
      </Prose>
      {explanation ? (
        <Prose muted size="small">
          {explanation}
        </Prose>
      ) : null}
    </ReviewCard>
  );
}

const styles = StyleSheet.create({
  board: { gap: Spacing.four },
  options: { gap: Spacing.two },
  centre: { alignItems: 'center' },
  prompt: { fontSize: 40, lineHeight: 48, fontWeight: '700', textAlign: 'center', marginTop: Spacing.three },
  typed: {
    alignSelf: 'center',
    minWidth: 200,
    minHeight: 56,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.card,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typedText: { fontSize: 30, fontWeight: '600' },
});
