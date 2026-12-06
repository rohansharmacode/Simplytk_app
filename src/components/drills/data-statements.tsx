import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DataGrid } from '@/components/drills/data-grid';
import {
  DrillScroll,
  Lobby,
  ResultCard,
  ReviewCard,
  ReviewHeading,
  ReviewText,
  RunHeader,
  TextButton,
  ToggleSetting,
  kitStyles,
  useCountdown,
} from '@/components/drills/oa-kit';
import { PaperShell } from '@/components/drills/paper-shell';
import { Card } from '@/components/ui';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticFinished } from '@/lib/haptics';
import { takeTurn } from '@/lib/oa/drills';
import {
  DATA_ANSWER_LABELS,
  DATA_ANSWERS,
  DATA_STATEMENTS_COUNT,
  DATA_STATEMENTS_DURATION,
  DATA_TAB_NAMES,
  DATA_TABS,
  formatValue,
  generateDataStatementsSession,
  sessionData,
  type CompanyData,
  type DataAnswer,
  type DataStatementsProblem,
  type DataTabKey,
} from '@/lib/oa/data-statements';
import { paperStates, tallyPaper, type PaperReviewItem } from '@/lib/oa/paper-run';

const SLUG = 'data-statements';

type ReviewItem = PaperReviewItem<DataStatementsProblem, DataAnswer, DataTabKey>;
type Tally = { correct: number; wrong: number; skipped: number; onTab: number; review: ReviewItem[] };
type Done = Tally & { paper: boolean; newBest: boolean };

const variantFor = (paper: boolean) => (paper ? 'paper' : 'run');

/**
 * Data Statements (simplytk.com/data-statements): six tabs of one company's figures, 37
 * statements, twelve minutes, each statement true, false or cannot say. Real-test navigation
 * sits it as a paper instead, with going back and changing answers.
 */
export function DataStatementsDrill() {
  const [paper, setPaper] = useState(false);
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const best = getBestScore(SLUG, variantFor(paper));

  if (playing) {
    const onFinish = (tally: Tally) => {
      const newBest = recordScore(SLUG, variantFor(paper), tally.correct);
      hapticFinished();
      setDone({ ...tally, paper, newBest });
      setPlaying(false);
    };
    return paper ? <PaperRun key={run} onFinish={onFinish} /> : <Board key={run} onFinish={onFinish} />;
  }

  return (
    <DrillScroll>
      {done ? <DataResult done={done} /> : null}
      <Lobby
        heading={`${DATA_STATEMENTS_COUNT} statements, 12 minutes`}
        intro="Six tabs of company data. Is each statement true, false, or cannot say?"
        rules={[
          `One point for every statement judged correctly, out of ${DATA_STATEMENTS_COUNT}. Nothing is deducted for a wrong answer.`,
          'A skipped statement scores nothing and cannot be returned to. The run ends when the clock runs out or the last statement is answered.',
          'The tab you have open when you answer is noted, as the real test is reported to check it. It never changes the score.',
        ]}
        settings={
          <ToggleSetting
            label="Real-test navigation"
            note="Go back, jump between statements and change answers, as the real screen allows. Not ranked."
            on={paper}
            onChange={setPaper}
          />
        }
        best={
          best !== null
            ? `${paper ? 'Your best with real-test navigation' : 'Your best'}: ${best}/${DATA_STATEMENTS_COUNT}`
            : 'No score yet'
        }
        startLabel={done ? 'Play again' : 'Start'}
        onStart={() => {
          setRun((n) => n + 1);
          setPlaying(true);
        }}>
        <ExampleCard />
      </Lobby>
    </DrillScroll>
  );
}

function ExampleCard() {
  const palette = usePalette();
  return (
    <Card>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>HOW ONE IS SOLVED</Text>
      <ReviewText>
        Retail revenue went from £120m to £142m. “Rose by more than 15%” is true (18%). “Rose because of a price
        increase” is cannot say: nothing says why.
      </ReviewText>
    </Card>
  );
}

function DataResult({ done }: { done: Done }) {
  const answered = done.correct + done.wrong;
  const lines = [`${done.wrong} wrong, ${done.skipped} ${done.paper ? 'left blank' : 'skipped'}`];
  if (done.paper) lines.push('Real-test navigation is practice only, so on the site this run is not ranked.');
  if (answered > 0) lines.push(`Right tab open for ${done.onTab} of ${answered} answers.`);
  return (
    <>
      <ResultCard
        caption="Result"
        value={done.correct}
        outOf={DATA_STATEMENTS_COUNT}
        lines={lines}
        newBest={done.newBest}
        best={getBestScore(SLUG, variantFor(done.paper))}
      />
      {done.review.length > 0 ? (
        <View style={styles.section}>
          <ReviewHeading>What you missed</ReviewHeading>
          {done.review.map((entry, index) => (
            <ReviewCard key={index}>
              <ReviewText strong>{entry.problem.statement}</ReviewText>
              <ReviewText>
                {entry.picked === null
                  ? done.paper
                    ? 'You left this one blank.'
                    : 'You skipped this one.'
                  : `You said ${DATA_ANSWER_LABELS[entry.picked].toLowerCase()}.`}{' '}
                The answer is {DATA_ANSWER_LABELS[entry.problem.answer].toLowerCase()}.
              </ReviewText>
              <ReviewText>
                Tab: {DATA_TAB_NAMES[entry.problem.tab]}
                {entry.openTab === null
                  ? '.'
                  : entry.openTab === entry.problem.tab
                    ? ', which you had open.'
                    : `, and you had ${DATA_TAB_NAMES[entry.openTab]} open.`}
              </ReviewText>
              <ReviewText>{entry.problem.explanation}</ReviewText>
            </ReviewCard>
          ))}
        </View>
      ) : null}
    </>
  );
}

/** The six tabs over the company's figures, and the open tab's tables. */
function DataTabs({
  data,
  active,
  onChange,
}: {
  data: CompanyData;
  active: DataTabKey;
  onChange: (tab: DataTabKey) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.tabsBlock}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.tabs} accessibilityRole="tablist">
          {DATA_TABS.map((tab) => {
            const selected = tab === active;
            return (
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => onChange(tab)}
                style={({ pressed }) => [
                  styles.tab,
                  { backgroundColor: selected ? palette.tint : palette.surface, borderColor: selected ? palette.tint : palette.hair },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <Text style={[styles.tabLabel, { color: selected ? palette.onTint : palette.text }]}>
                  {DATA_TAB_NAMES[tab]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <Text style={[styles.company, { color: palette.text }]}>
        {data.company}
        <Text style={{ color: palette.textSecondary }}> · {DATA_TAB_NAMES[active]}</Text>
      </Text>
      {data.tabs[active].map((table) => {
        const totalRow = table.hasTotal ? table.rows.length - 1 : -1;
        return (
          <DataGrid
            key={table.title}
            caption={table.title}
            header={table.cols}
            rows={table.rows.map((row, r) => ({
              label: row,
              strong: r === totalRow,
              cells: table.cells[r].map((cell) => formatValue(cell, table.rowUnits[r])),
              bars: active === 'market' ? table.cells[r] : undefined,
            }))}
          />
        );
      })}
    </View>
  );
}

function AnswerButtons({
  picked,
  onAnswer,
  radio,
}: {
  picked: DataAnswer | null;
  onAnswer: (answer: DataAnswer) => void;
  radio: boolean;
}) {
  const palette = usePalette();
  return (
    <View style={styles.answers} accessibilityRole={radio ? 'radiogroup' : undefined} accessibilityLabel="Your answer">
      {DATA_ANSWERS.map((option) => {
        const selected = picked === option;
        return (
          <Pressable
            key={option}
            accessibilityRole={radio ? 'radio' : 'button'}
            accessibilityState={radio ? { checked: selected } : undefined}
            onPress={() => onAnswer(option)}
            style={({ pressed }) => [
              styles.answer,
              {
                backgroundColor: selected ? palette.tint : palette.surface,
                borderColor: selected ? palette.tint : palette.border,
              },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <Text style={[styles.answerLabel, { color: selected ? palette.onTint : palette.text }]}>
              {DATA_ANSWER_LABELS[option]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function useRun() {
  const [problems] = useState(() => generateDataStatementsSession(Math.random));
  const data = useMemo(() => sessionData(problems), [problems]);
  const [deadline] = useState(() => Date.now() + DATA_STATEMENTS_DURATION * 1000);
  return { problems, data, deadline };
}

function Board({ onFinish }: { onFinish: (tally: Tally) => void }) {
  const palette = usePalette();
  const { problems, data, deadline } = useRun();
  const [index, setIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<DataTabKey>('income');
  const [tally, setTally] = useState<Tally>({ correct: 0, wrong: 0, skipped: 0, onTab: 0, review: [] });
  const tallyRef = useRef(tally);
  const lastAnswer = useRef<number | null>(null);
  const ended = useRef(false);
  const problem = problems[index];

  const finish = () => {
    if (ended.current) return;
    ended.current = true;
    onFinish(tallyRef.current);
  };
  const secondsLeft = useCountdown(deadline, finish);

  const settle = (next: Tally) => {
    tallyRef.current = next;
    setTally(next);
    if (index + 1 >= problems.length) finish();
    else setIndex(index + 1);
  };

  const answer = (picked: DataAnswer) => {
    if (!problem || !takeTurn(lastAnswer)) return;
    const current = tallyRef.current;
    const onTab = current.onTab + (activeTab === problem.tab ? 1 : 0);
    settle(
      picked === problem.answer
        ? { ...current, correct: current.correct + 1, onTab }
        : {
            ...current,
            wrong: current.wrong + 1,
            onTab,
            review: [...current.review, { problem, picked, openTab: activeTab }],
          },
    );
  };

  const skip = () => {
    if (!problem || !takeTurn(lastAnswer)) return;
    const current = tallyRef.current;
    settle({
      ...current,
      skipped: current.skipped + 1,
      review: [...current.review, { problem, picked: null, openTab: activeTab }],
    });
  };

  if (!problem) return null;
  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <RunHeader left={`${index + 1} / ${DATA_STATEMENTS_COUNT}`} seconds={secondsLeft} total={DATA_STATEMENTS_DURATION} />
      <ScrollView contentContainerStyle={kitStyles.board}>
        {data ? <DataTabs data={data} active={activeTab} onChange={setActiveTab} /> : null}
        <Text style={[styles.statement, { color: palette.text }]} accessibilityLiveRegion="polite">
          {problem.statement}
        </Text>
        <AnswerButtons picked={null} onAnswer={answer} radio={false} />
        <View style={kitStyles.footerRow}>
          <TextButton label="Skip" tone="tint" onPress={skip} />
          <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
            {tally.correct} right · {tally.wrong} wrong · {tally.skipped} skipped
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function PaperRun({ onFinish }: { onFinish: (tally: Tally) => void }) {
  const palette = usePalette();
  const { problems, data, deadline } = useRun();
  const [index, setIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<DataTabKey>('income');
  const [picks, setPicks] = useState<(DataAnswer | null)[]>(() => problems.map(() => null));
  const [openTabs, setOpenTabs] = useState<(DataTabKey | null)[]>(() => problems.map(() => null));
  const [seen, setSeen] = useState<boolean[]>(() => problems.map((_, i) => i === 0));
  const [confirming, setConfirming] = useState(false);
  const ended = useRef(false);

  const finish = () => {
    if (ended.current) return;
    ended.current = true;
    // A paper is marked once, from the answer left on each statement.
    const tally = tallyPaper(problems, picks, openTabs);
    onFinish({ correct: tally.correct, wrong: tally.wrong, skipped: tally.blank, onTab: tally.onTab, review: tally.review });
  };
  const secondsLeft = useCountdown(deadline, finish);
  const states = useMemo(() => paperStates(picks, seen, index), [picks, seen, index]);
  const problem = problems[index];

  const goTo = (next: number) => {
    if (next < 0 || next >= problems.length) return;
    setIndex(next);
    setSeen((current) => current.map((value, i) => value || i === next));
  };

  const answer = (picked: DataAnswer) => {
    if (confirming) return;
    setPicks((current) => current.map((value, i) => (i === index ? picked : value)));
    setOpenTabs((current) => current.map((value, i) => (i === index ? activeTab : value)));
    goTo(index + 1);
  };

  if (!problem) return null;
  return (
    <PaperShell
      noun="Statement"
      index={index}
      states={states}
      secondsLeft={secondsLeft}
      totalSeconds={DATA_STATEMENTS_DURATION}
      onGoTo={goTo}
      confirming={confirming}
      onConfirming={setConfirming}
      onSubmit={finish}
      blankNote="A blank scores nothing and a wrong answer costs nothing here, so answer everything you have time for. Nothing can be changed after you submit.">
      {data ? <DataTabs data={data} active={activeTab} onChange={setActiveTab} /> : null}
      <Text style={[styles.statement, { color: palette.text }]} accessibilityLiveRegion="polite">
        {problem.statement}
      </Text>
      <AnswerButtons picked={picks[index]} onAnswer={answer} radio />
    </PaperShell>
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
  tabsBlock: {
    gap: Spacing.three,
  },
  tabs: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tab: {
    minHeight: 44,
    paddingHorizontal: Spacing.four,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  company: {
    fontSize: 15,
    fontWeight: '600',
  },
  statement: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
  },
  answers: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  answer: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.small,
    borderWidth: 1,
  },
  answerLabel: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  small: {
    fontSize: 13,
    flexShrink: 1,
  },
});
