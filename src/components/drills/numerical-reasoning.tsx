import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DataGrid } from '@/components/drills/data-grid';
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
} from '@/components/drills/oa-kit';
import { Card } from '@/components/ui';
import { Text } from '@/components/text';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';
import { takeTurn } from '@/lib/oa/drills';
import {
  columnHeading,
  FAMILY_NAMES,
  formatCell,
  generateNumericalSession,
  NUMERICAL_DURATION,
  NUMERICAL_ITEM_COUNT,
  type NumericalProblem,
  type NumericalTable,
} from '@/lib/oa/numerical-reasoning';

const SLUG = 'numerical-reasoning';
const VARIANT = 'run';

/** The worked example on the site's start card. */
const EXAMPLE: NumericalProblem = {
  table: {
    title: 'Revenue and costs by region',
    rowLabel: 'Region',
    columns: [
      { key: 'prior', label: 'Revenue 2024', unit: '£000s' },
      { key: 'current', label: 'Revenue 2025', unit: '£000s' },
      { key: 'cost', label: 'Costs 2025', unit: '£000s' },
      { key: 'count', label: 'Headcount', unit: '' },
    ],
    rows: [
      { label: 'North', values: { prior: 1000, current: 1230, cost: 800, count: 37 } },
      { label: 'South', values: { prior: 2000, current: 1800, cost: 1500, count: 50 } },
      { label: 'East', values: { prior: 1500, current: 2090, cost: 1200, count: 40 } },
    ],
  },
  question: 'What was Revenue 2025 per employee for North, to the nearest £100?',
  options: ['£33,200', '£3,300', '£27,000', '£21,600', '£40,300'],
  answer: '£33,200',
  family: 'ratio',
  params: { row: 'North' },
  explanation:
    'Revenue 2025 for North is £1,230,000 and Headcount is 37, so 1,230,000 ÷ 37 = £33,243, which is £33,200 to the nearest £100. £3,300 is what you get by forgetting the table is in thousands; £40,300 is the whole table’s figure, not North’s.',
};

type ReviewItem = { problem: NumericalProblem; picked: string | null };
type Tally = { correct: number; wrong: number; skipped: number; review: ReviewItem[] };

export function TableView({ table, compact }: { table: NumericalTable; compact?: boolean }) {
  return (
    <DataGrid
      caption={table.title}
      corner={table.rowLabel}
      header={table.columns.map(columnHeading)}
      rows={table.rows.map((row) => ({
        label: row.label,
        cells: table.columns.map((column) => formatCell(row.values[column.key])),
      }))}
      compact={compact}
    />
  );
}

/**
 * Numerical Reasoning (simplytk.com/numerical-reasoning): twelve table questions in
 * eighteen minutes, five options each, nothing marked until the end, no deduction.
 */
export function NumericalReasoningDrill() {
  const palette = usePalette();
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState<(Tally & { newBest: boolean }) | null>(null);
  const best = getBestScore(SLUG, VARIANT);

  if (playing) {
    return (
      <Board
        key={run}
        onFinish={(tally) => {
          const newBest = recordScore(SLUG, VARIANT, tally.correct);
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
            value={done.correct}
            outOf={NUMERICAL_ITEM_COUNT}
            lines={[`${done.wrong} wrong, ${done.skipped} skipped`]}
            newBest={done.newBest}
            best={getBestScore(SLUG, VARIANT)}
          />
          {done.review.length > 0 ? (
            <View style={styles.section}>
              <ReviewHeading>Missed</ReviewHeading>
              {done.review.map((entry, index) => (
                <ReviewCard key={index} kicker={FAMILY_NAMES[entry.problem.family]}>
                  <TableView table={entry.problem.table} compact />
                  <ReviewText strong>{entry.problem.question}</ReviewText>
                  <ReviewText>
                    {entry.picked === null ? 'Skipped.' : `You picked ${entry.picked}.`} Answer: {entry.problem.answer}.
                  </ReviewText>
                  <ReviewText>{entry.problem.explanation}</ReviewText>
                </ReviewCard>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
      <Lobby
        heading={`${NUMERICAL_ITEM_COUNT} questions, 18 minutes`}
        intro="Twelve table questions in eighteen minutes, SHL and Cappfinity style. One table, one question, five options."
        rules={[
          'One point for every right answer. Nothing is deducted for a wrong one, so a guess is never worse than a blank.',
          'A skipped question scores nothing and cannot be gone back to.',
          'Nothing is marked until the end. Read the units first: a table in £000s with options in pounds is the most common trap.',
        ]}
        best={best !== null ? `Your best: ${best}/${NUMERICAL_ITEM_COUNT}` : 'No score yet'}
        startLabel={done ? 'Play again' : 'Start'}
        onStart={() => {
          setRun((n) => n + 1);
          setPlaying(true);
        }}>
        <Card>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>HOW ONE IS SOLVED</Text>
          <TableView table={EXAMPLE.table} compact />
          <ReviewText strong>{EXAMPLE.question}</ReviewText>
          <ReviewText>Options: {EXAMPLE.options.join(', ')}.</ReviewText>
          <ReviewText>
            Answer: {EXAMPLE.answer}. {EXAMPLE.explanation}
          </ReviewText>
        </Card>
      </Lobby>
    </DrillScroll>
  );
}

function Board({ onFinish }: { onFinish: (tally: Tally) => void }) {
  const palette = usePalette();
  const [problems] = useState(() => generateNumericalSession(Math.random));
  const [index, setIndex] = useState(0);
  const [tally, setTally] = useState<Tally>({ correct: 0, wrong: 0, skipped: 0, review: [] });
  const [deadline] = useState(() => Date.now() + NUMERICAL_DURATION * 1000);
  const tallyRef = useRef(tally);
  const lastAnswer = useRef<number | null>(null);
  const ended = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const problem = problems[index];

  const finish = () => {
    if (ended.current) return;
    ended.current = true;
    onFinish(tallyRef.current);
  };
  const secondsLeft = useCountdown(deadline, finish);

  const record = (next: Tally) => {
    tallyRef.current = next;
    setTally(next);
    if (index + 1 >= problems.length) {
      finish();
      return;
    }
    setIndex(index + 1);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const pick = (option: string) => {
    if (!problem || !takeTurn(lastAnswer)) return;
    const current = tallyRef.current;
    record(
      option === problem.answer
        ? { ...current, correct: current.correct + 1 }
        : { ...current, wrong: current.wrong + 1, review: [...current.review, { problem, picked: option }] },
    );
  };

  const skip = () => {
    if (!problem || !takeTurn(lastAnswer)) return;
    const current = tallyRef.current;
    record({ ...current, skipped: current.skipped + 1, review: [...current.review, { problem, picked: null }] });
  };

  if (!problem) return null;
  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <RunHeader left={`${index + 1}/${NUMERICAL_ITEM_COUNT}`} seconds={secondsLeft} total={NUMERICAL_DURATION} />
      <ScrollView ref={scroll} contentContainerStyle={kitStyles.board}>
        <TableView table={problem.table} />
        <Text style={[styles.question, { color: palette.text }]} accessibilityLiveRegion="polite">
          {problem.question}
        </Text>
        <View style={kitStyles.options}>
          {problem.options.map((option, i) => (
            <OptionButton
              key={option}
              number={i + 1}
              label={option}
              align="left"
              accessibilityLabel={`Option ${i + 1}: ${option}`}
              onPress={() => pick(option)}
            />
          ))}
        </View>
        <View style={kitStyles.footerRow}>
          <TextButton label="Skip" onPress={skip} />
          <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
            {tally.correct + tally.wrong} answered, {tally.skipped} skipped
          </Text>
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
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  question: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
  small: {
    fontSize: 13,
  },
});
