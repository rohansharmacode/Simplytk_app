import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ReviewCard, ReviewHeading, RunShell, RunStatus, SkipRow, formatClock, useCountdown, useTally, type RunResult } from '@/components/drills/run-shell';
import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  generateVerbalStatementsSession,
  sessionBrief,
  VERBAL_ANSWER_LABELS,
  VERBAL_ANSWERS,
  VERBAL_CANNOT_SAY_COUNT,
  VERBAL_STATEMENTS_COUNT,
  VERBAL_STATEMENTS_DURATION,
  VERBAL_TAB_NAMES,
  VERBAL_TABS,
  type CompanyBrief,
  type VerbalAnswer,
  type VerbalStatementsProblem,
  type VerbalTabKey,
} from '@/lib/drills/verbal-statements';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

type Missed = { problem: VerbalStatementsProblem; picked: VerbalAnswer | null; openTab: VerbalTabKey };

export function VerbalStatementsDrill() {
  const palette = usePalette();
  return (
    <RunShell
      slug="verbal-statements"
      intro={`Read the company tabs, then call each statement true, false or cannot say. ${VERBAL_STATEMENTS_COUNT} in twelve minutes.`}
      rules={[
        `About ${VERBAL_CANNOT_SAY_COUNT} of ${VERBAL_STATEMENTS_COUNT} are cannot say.`,
        'No penalty for wrong. Skips are final.',
        'One point per statement. Having the right tab open never changes the score.',
      ]}
      example={
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          &quot;Priya Okafor, the CFO, joined the board in 2019.&quot; So &quot;She is the CEO&quot; is false, and &quot;She
          is the highest paid&quot; is cannot say.
        </Text>
      }
      resultLabel="Score">
      {({ finish }) => <Board onFinish={finish} />}
    </RunShell>
  );
}

function Board({ onFinish }: { onFinish: (result: RunResult) => void }) {
  const palette = usePalette();
  const [problems] = useState(() => generateVerbalStatementsSession());
  const [brief] = useState(() => sessionBrief(problems));
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState<VerbalTabKey>('structure');
  const [tally, tallyRef, updateTally] = useTally({ correct: 0, wrong: 0, skipped: 0, onTab: 0, missed: [] as Missed[] });
  const over = useRef(false);

  const end = () => {
    if (over.current) return;
    over.current = true;
    const { correct, wrong, skipped, onTab, missed } = tallyRef.current;
    const answered = correct + wrong;
    onFinish({
      value: correct,
      outOf: VERBAL_STATEMENTS_COUNT,
      detail: `${wrong} wrong, ${skipped} skipped${answered > 0 ? `. Right tab open for ${onTab} of ${answered} answers.` : ''}`,
      review: missed.length > 0 ? <Review missed={missed} /> : undefined,
    });
  };
  const left = useCountdown(VERBAL_STATEMENTS_DURATION, end);
  const problem = problems[index];

  const settle = (picked: VerbalAnswer | null) => {
    if (!problem || over.current) return;
    const right = picked !== null && picked === problem.answer;
    updateTally((t) => ({
      correct: t.correct + (right ? 1 : 0),
      wrong: t.wrong + (picked !== null && !right ? 1 : 0),
      skipped: t.skipped + (picked === null ? 1 : 0),
      onTab: t.onTab + (picked !== null && tab === problem.tab ? 1 : 0),
      missed: right ? t.missed : [...t.missed, { problem, picked, openTab: tab }],
    }));
    if (right) hapticCorrect();
    else if (picked !== null) hapticWrong();
    if (index + 1 >= problems.length) end();
    else setIndex(index + 1);
  };

  if (!problem) return null;
  const { correct, wrong, skipped } = tally;
  return (
    <>
      <RunStatus progress={`${index + 1}/${VERBAL_STATEMENTS_COUNT} · ${correct} right`} clock={formatClock(left)} />
      <View style={[styles.statement, { backgroundColor: palette.tintSoft }]}>
        <Text style={[styles.kicker, { color: palette.textSecondary }]}>STATEMENT</Text>
        <Text style={[styles.statementText, { color: palette.text }]} accessibilityLiveRegion="polite">
          {problem.statement}
        </Text>
      </View>
      <View style={styles.answers} accessibilityLabel="Your answer">
        {VERBAL_ANSWERS.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={VERBAL_ANSWER_LABELS[option]}
            onPress={() => settle(option)}
            style={({ pressed }) => [
              styles.answer,
              { backgroundColor: pressed ? palette.tintSoft : palette.muted },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <Text style={[styles.answerLabel, { color: palette.text }]}>{VERBAL_ANSWER_LABELS[option]}</Text>
          </Pressable>
        ))}
      </View>
      <SkipRow onSkip={() => settle(null)} tally={`${wrong} wrong, ${skipped} skipped`} />
      {brief ? <BriefTabs brief={brief} active={tab} onChange={setTab} /> : null}
    </>
  );
}

/** The six tabs of prose about the company, one open at a time. */
function BriefTabs({
  brief,
  active,
  onChange,
}: {
  brief: CompanyBrief;
  active: VerbalTabKey;
  onChange: (tab: VerbalTabKey) => void;
}) {
  const palette = usePalette();
  return (
    <View style={[styles.brief, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
        accessibilityRole="tablist"
        accessibilityLabel="Company tabs">
        {VERBAL_TABS.map((tab) => {
          const selected = tab === active;
          return (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => onChange(tab)}
              style={[styles.tab, { backgroundColor: selected ? palette.tint : palette.muted }]}>
              <Text style={[styles.tabLabel, { color: selected ? palette.onTint : palette.text }]}>
                {VERBAL_TAB_NAMES[tab]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.panel}>
        <Text style={[styles.body, styles.strong, { color: palette.text }]}>
          {brief.company}
          <Text style={[styles.body, { color: palette.textSecondary }]}> · {VERBAL_TAB_NAMES[active]}</Text>
        </Text>
        {brief.tabs[active].map((paragraph, index) => (
          <Text key={index} style={[styles.body, { color: palette.text }]}>
            {paragraph}
          </Text>
        ))}
      </View>
    </View>
  );
}

function Review({ missed }: { missed: Missed[] }) {
  const palette = usePalette();
  return (
    <>
      <ReviewHeading title="Missed" />
      {missed.map((entry, index) => (
        <ReviewCard key={index}>
          <Text style={[styles.body, styles.strong, { color: palette.text }]}>{entry.problem.statement}</Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {entry.picked === null ? 'Skipped.' : `You said ${VERBAL_ANSWER_LABELS[entry.picked].toLowerCase()}.`} The answer
            is {VERBAL_ANSWER_LABELS[entry.problem.answer].toLowerCase()}.
          </Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            Tab: {VERBAL_TAB_NAMES[entry.problem.tab]}
            {entry.openTab === entry.problem.tab
              ? ', which you had open.'
              : `, and you had ${VERBAL_TAB_NAMES[entry.openTab]} open.`}
          </Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>{entry.problem.explanation}</Text>
        </ReviewCard>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  strong: {
    fontWeight: '600',
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  statement: {
    padding: Spacing.four,
    borderRadius: Radius.small,
    gap: Spacing.two,
  },
  kicker: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  statementText: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '500',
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
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.one,
  },
  answerLabel: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  brief: {
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  tabs: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  tab: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  panel: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
});
