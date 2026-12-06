import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SittingRunner, type SittingControls } from '@/components/sitting/runner';
import { ActionRow, Choice, Prose, ReviewCard, ReviewList, Status, TextAction } from '@/components/sitting/parts';
import { Spacing } from '@/constants/theme';
import { readRecentRuns, rememberRun } from '@/lib/assessments/bank-rotation';
import {
  buildSprint,
  scoreSprint,
  SPRINT_QUESTIONS,
  SPRINT_SECONDS,
  type SprintItem,
} from '@/lib/assessments/cognitive-sprint';
import { clockText, durationWords, type SittingPlan } from '@/lib/sitting';

/** The site's session key for the test, which also keys the questions this phone has met. */
const GAME = 'cognitive_sprint';

const PLAN: SittingPlan = { sections: [{ key: 'paper', label: 'Wonderlic-style test', seconds: SPRINT_SECONDS }] };

type Paper = { items: SprintItem[]; picks: (number | null)[]; index: number };

/**
 * The Wonderlic-Style Test (simplytk.com/wonderlic-style-test): fifty mixed questions in
 * twelve minutes, getting harder as you go. Skip, but no going back. The verbal questions
 * are drawn from the ones this phone has not met in its recent papers.
 */
export function WonderlicDrill() {
  return (
    <SittingRunner<Paper>
      slug="wonderlic-style-test"
      intro={`${SPRINT_QUESTIONS} questions in ${durationWords(SPRINT_SECONDS)}, getting harder as you go.`}
      parts={[
        { label: 'Verbal, numerical, logical, spatial', detail: `${SPRINT_QUESTIONS} questions` },
        { label: 'One clock', detail: clockText(SPRINT_SECONDS) },
      ]}
      rules={[
        'Skip, but no going back: a speeded test measures what you can settle in about fourteen seconds.',
        'A point for each right answer, scored out of 50. An average score is about 20.',
        'Every question is listed with its answer and why at the end.',
      ]}
      plan={PLAN}
      build={() => {
        const seen = new Set(readRecentRuns(GAME).flat());
        const items = buildSprint(Math.floor(Math.random() * 2 ** 31), { seen });
        rememberRun(GAME, items);
        return { items, picks: items.map(() => null), index: 0 };
      }}
      board={(paper, controls) => <Board paper={paper} controls={controls} />}
      result={(paper) => {
        const answered = paper.picks.filter((pick) => pick !== null).length;
        return {
          score: scoreSprint(paper.items, paper.picks),
          max: paper.items.length,
          detail: `Reached ${answered} in ${clockText(SPRINT_SECONDS)}. Average is about 20.`,
        };
      }}
      review={(paper) => (
        <ReviewList title="Answers">
          {paper.items.map((item, i) => {
            const picked = paper.picks[i];
            const right = picked === item.answer;
            return (
              <ReviewCard
                key={item.id}
                kicker={`Question ${i + 1}`}
                status={picked === null ? 'Skipped' : right ? 'Right' : 'Wrong'}
                tone={picked === null ? 'blank' : right ? 'right' : 'wrong'}>
                <Prose>{item.prompt}</Prose>
                <Prose>
                  Answer: {item.options[item.answer]}
                  {picked !== null && !right ? ` (you picked ${item.options[picked]})` : ''}
                </Prose>
                <Prose muted size="small">
                  {item.explanation}
                </Prose>
              </ReviewCard>
            );
          })}
        </ReviewList>
      )}
    />
  );
}

function Board({ paper, controls }: { paper: Paper; controls: SittingControls<Paper> }) {
  const [index, setIndex] = useState(paper.index);
  const item = paper.items[index];
  if (!item) return null;

  const answer = (choice: number | null) => {
    controls.update((p) => {
      p.picks[index] = choice;
      p.index = index + 1;
    });
    if (index + 1 >= paper.items.length) controls.finish();
    else setIndex(index + 1);
  };

  return (
    <View style={styles.board}>
      <Status>
        {index + 1}/{paper.items.length}
      </Status>
      <Prose size="lead">{item.prompt}</Prose>
      <View style={styles.options}>
        {item.options.map((option, i) => (
          <Choice key={`${index}-${i}`} label={option} selected={false} onPress={() => answer(i)} />
        ))}
      </View>
      <ActionRow>
        <TextAction label="Skip" tone="muted" accessibilityLabel="Skip this question" onPress={() => answer(null)} />
      </ActionRow>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { gap: Spacing.four },
  options: { gap: Spacing.two },
});
