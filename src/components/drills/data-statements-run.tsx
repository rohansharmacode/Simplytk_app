import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular, cardShadow } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  acceptsAnswer,
  emptyTally,
  formatClock,
  liveTally,
  missTabLine,
  missVerdict,
  resultDetail,
  rightTabLine,
  runOver,
  settleStatement,
  type StatementAnswer,
  type StatementProblem,
  type StatementTally,
} from '@/lib/drills/data-statements';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';

type Phase = 'ready' | 'playing' | 'done';

const ANSWERS: readonly StatementAnswer[] = ['true', 'false', 'cannot_say'];
const ANSWER_LABELS: Record<StatementAnswer, string> = { true: 'True', false: 'False', cannot_say: 'Cannot say' };

/** Practice bests are kept per drill under one variant: the site's single 12 minute run. */
const VARIANT = 'best';

type Props<Tab extends string, Source> = {
  slug: string;
  intro: string;
  rules: string[];
  /** A worked example, under the rules. */
  example: string;
  /** Seconds on the clock. */
  duration: number;
  tabs: readonly Tab[];
  tabNames: Record<Tab, string>;
  firstTab: Tab;
  /** A fresh run: its statements and the six tabs they are about. */
  newRun: () => { problems: StatementProblem<Tab>[]; source: Source };
  /** The company's name, over the open tab. */
  company: (source: Source) => string;
  /** The open tab's content. */
  renderTab: (source: Source, tab: Tab) => ReactNode;
};

type Run<Tab extends string, Source> = { problems: StatementProblem<Tab>[]; source: Source };

type Result<Tab extends string> = { tally: StatementTally<Tab>; total: number; newBest: boolean; best: number | null };

/**
 * The frame both statement drills share (Data Statements, Verbal Statements): six tabs of
 * source material that scroll on their own, a statement and its three answers pinned under
 * them, a clock, and a review of every miss at the end. As on simplytk.com, one point per
 * right answer, nothing off for a wrong one, skips are final, and the run ends when the clock
 * runs out or the last statement is settled. Practice runs only, kept on the device.
 */
export function StatementsRun<Tab extends string, Source>({
  slug,
  intro,
  rules,
  example,
  duration,
  tabs,
  tabNames,
  firstTab,
  newRun,
  company,
  renderTab,
}: Props<Tab, Source>) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('ready');
  const [run, setRun] = useState<Run<Tab, Source> | null>(null);
  const [tally, setTally] = useState<StatementTally<Tab>>(emptyTally);
  const [activeTab, setActiveTab] = useState<Tab>(firstTab);
  const [remaining, setRemaining] = useState(duration);
  const [result, setResult] = useState<Result<Tab> | null>(null);
  // The tally the next answer builds on. A ref, so two taps between renders never both
  // settle the same statement.
  const tallyRef = useRef<StatementTally<Tab>>(emptyTally());
  const lastAnswerAt = useRef<number | null>(null);
  const endsAt = useRef(0);
  const best = getBestScore(slug, VARIANT);

  const start = () => {
    const next = newRun();
    const fresh = emptyTally<Tab>();
    tallyRef.current = fresh;
    lastAnswerAt.current = null;
    endsAt.current = Date.now() + duration * 1000;
    setRun(next);
    setTally(fresh);
    setActiveTab(firstTab);
    setRemaining(duration);
    setResult(null);
    setPhase('playing');
  };

  const finish = (final: StatementTally<Tab>) => {
    const newBest = recordScore(slug, VARIANT, final.correct);
    setResult({ tally: final, total: run?.problems.length ?? 0, newBest, best: getBestScore(slug, VARIANT) });
    hapticFinished();
    setPhase('done');
  };

  // An effect event, so the clock ends the run with the latest tally without restarting.
  const timeUp = useEffectEvent(() => finish(tallyRef.current));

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

  const settle = (picked: StatementAnswer | null) => {
    if (phase !== 'playing' || !run) return;
    const now = Date.now();
    // Out of time, the clock's next tick ends the run; nothing counts in between.
    if (now >= endsAt.current || !acceptsAnswer(lastAnswerAt.current, now)) return;
    const current = tallyRef.current;
    const problem = run.problems[current.index];
    if (!problem) return;
    lastAnswerAt.current = now;
    const next = settleStatement(current, run.problems, picked, activeTab);
    tallyRef.current = next;
    setTally(next);
    if (picked !== null) {
      if (picked === problem.answer) hapticCorrect();
      else hapticWrong();
    }
    if (runOver(next, run.problems.length)) finish(next);
  };

  if (phase === 'playing' && run) {
    const problem = run.problems[tally.index];
    return (
      <PlayBoard
        problem={problem}
        number={tally.index + 1}
        total={run.problems.length}
        remaining={remaining}
        duration={duration}
        tally={tally}
        tabs={tabs}
        tabNames={tabNames}
        activeTab={activeTab}
        onTab={setActiveTab}
        company={company(run.source)}
        content={renderTab(run.source, activeTab)}
        onAnswer={settle}
      />
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' && result ? (
        <View style={[styles.card, styles.resultCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>CORRECT</Text>
          <View style={styles.scoreRow}>
            <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel="Final score">
              {result.tally.correct}
            </Text>
            <Text style={[styles.outOf, { color: palette.textSecondary }]}>/{result.total}</Text>
          </View>
          <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
            {resultDetail(result.tally)}
          </Text>
          <Text style={[styles.body, { color: result.newBest ? palette.success : palette.textSecondary }]}>
            {result.newBest
              ? 'New personal best'
              : result.best !== null
                ? `Your best: ${result.best}`
                : 'No score this time'}
          </Text>
          {rightTabLine(result.tally) ? (
            <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
              {rightTabLine(result.tally)}
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.intro}>
          <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
          {rules.map((rule) => (
            <View key={rule} style={styles.rule}>
              <Text style={[styles.body, { color: palette.tint }]}>•</Text>
              <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
            </View>
          ))}
          <View style={[styles.example, { backgroundColor: palette.raised }]}>
            <Text style={[styles.caption, { color: palette.textSecondary }]}>EXAMPLE</Text>
            <Text style={[styles.note, { color: palette.text }]}>{example}</Text>
          </View>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${best}` : 'No score yet'}
          </Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={start}
        style={({ pressed }) => [
          styles.start,
          { backgroundColor: palette.tint },
          pressed && { transform: [{ scale: 0.97 }] },
        ]}>
        <Text style={[styles.startLabel, { color: palette.onTint }]}>
          {phase === 'done' ? 'Play again' : 'Start'}
        </Text>
      </Pressable>

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
        simplytk.com for now.
      </Text>

      {phase === 'done' && result && result.tally.review.length > 0 ? (
        <View style={styles.review}>
          <Text style={[styles.reviewTitle, { color: palette.text }]}>What you missed</Text>
          {result.tally.review.map((miss, index) => (
            <View
              key={index}
              style={[styles.missItem, index > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <Text style={[styles.missStatement, { color: palette.text }]}>{miss.problem.statement}</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{missVerdict(miss)}</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{missTabLine(miss, tabNames)}</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{miss.problem.explanation}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

type BoardProps<Tab extends string> = {
  problem: StatementProblem<Tab> | undefined;
  number: number;
  total: number;
  remaining: number;
  duration: number;
  tally: StatementTally<Tab>;
  tabs: readonly Tab[];
  tabNames: Record<Tab, string>;
  activeTab: Tab;
  onTab: (tab: Tab) => void;
  company: string;
  content: ReactNode;
  onAnswer: (picked: StatementAnswer | null) => void;
};

/**
 * The playing screen, top to bottom: counter and clock, the six tabs (all in view, two rows
 * of three, so none hides off screen), the open tab's content scrolling on its own, and the
 * statement with its answers pinned at the bottom so they never scroll away from the source.
 */
function PlayBoard<Tab extends string>({
  problem,
  number,
  total,
  remaining,
  duration,
  tally,
  tabs,
  tabNames,
  activeTab,
  onTab,
  company,
  content,
  onAnswer,
}: BoardProps<Tab>) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const scroll = useRef<ScrollViewInstance>(null);
  // iOS draws the navigation bar over the screen (header-options.ts); Android's sits above it.
  const top = Platform.OS === 'ios' ? headerHeight : 0;
  const fraction = Math.max(0, Math.min(1, remaining / duration));

  const pickTab = (tab: Tab) => {
    if (tab === activeTab) return;
    onTab(tab);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <View style={[styles.flex, { backgroundColor: palette.background, paddingTop: top }]}>
      <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
        <Text style={[styles.counter, { color: palette.textSecondary }]} accessibilityLabel={`Statement ${Math.min(number, total)} of ${total}`}>
          {Math.min(number, total)} / {total}
        </Text>
        <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel={`Time left ${formatClock(remaining)}`}>
          {formatClock(remaining)}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: palette.muted }]}>
        <View style={[styles.progress, { backgroundColor: palette.tint, width: `${fraction * 100}%` }]} />
      </View>

      <View accessibilityRole="tablist" style={[styles.tabs, { backgroundColor: palette.raised }]}>
        {tabs.map((tab) => {
          const selected = tab === activeTab;
          return (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => pickTab(tab)}
              style={({ pressed }) => [
                styles.tab,
                selected && [{ backgroundColor: palette.surface }, cardShadow(palette.shadow)],
                pressed && !selected && { opacity: 0.7 },
              ]}>
              <Text
                numberOfLines={2}
                style={[
                  styles.tabLabel,
                  { color: selected ? palette.text : palette.textSecondary },
                  selected && styles.tabLabelSelected,
                ]}>
                {tabNames[tab]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.source}>
        <Text style={[styles.company, { color: palette.text }]}>
          {company}
          <Text style={[styles.companyTab, { color: palette.textSecondary }]}> · {tabNames[activeTab]}</Text>
        </Text>
        {content}
      </ScrollView>

      <View
        style={[
          styles.dock,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            paddingBottom: Math.max(insets.bottom, Spacing.three),
          },
        ]}>
        {problem ? (
          <Animated.View key={number} entering={FadeIn.duration(160)}>
            <Text style={[styles.statement, { color: palette.text }]} accessibilityLiveRegion="polite">
              {problem.statement}
            </Text>
          </Animated.View>
        ) : null}
        <View style={styles.answers} accessibilityLabel="Your answer">
          {ANSWERS.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={ANSWER_LABELS[option]}
              onPress={() => onAnswer(option)}
              style={({ pressed }) => [
                styles.answer,
                { backgroundColor: pressed ? palette.tintSoft : palette.muted },
                pressed && { transform: [{ scale: 0.97 }] },
              ]}>
              <Text style={[styles.answerLabel, { color: palette.text }]}>{ANSWER_LABELS[option]}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="A skipped statement cannot be returned to"
            onPress={() => onAnswer(null)}
            hitSlop={12}
            style={({ pressed }) => [styles.skip, pressed && { opacity: 0.6 }]}>
            <Text style={[styles.skipLabel, { color: palette.tint }]}>Skip</Text>
          </Pressable>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{liveTally(tally)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  intro: {
    gap: Spacing.two,
  },
  rule: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  small: {
    fontSize: 12,
    ...Tabular,
  },
  centered: {
    textAlign: 'center',
  },
  example: {
    gap: Spacing.one,
    marginTop: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.small,
  },
  card: {
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  resultCard: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.one,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
    ...Tabular,
  },
  outOf: {
    fontSize: 24,
    fontWeight: '600',
    ...Tabular,
  },
  start: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    borderRadius: Radius.pill,
  },
  startLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  review: {
    gap: Spacing.three,
  },
  reviewTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  missItem: {
    gap: Spacing.one,
    paddingTop: Spacing.three,
  },
  missStatement: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  counter: {
    fontSize: 15,
    fontWeight: '600',
    ...Tabular,
  },
  clock: {
    fontSize: 20,
    fontWeight: '700',
    ...Tabular,
  },
  track: {
    height: 3,
  },
  progress: {
    height: 3,
  },
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    margin: Spacing.three,
    marginBottom: 0,
    padding: 2,
    borderRadius: Radius.small,
  },
  tab: {
    flexBasis: '32%',
    flexGrow: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.small - 2,
  },
  tabLabel: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  tabLabelSelected: {
    fontWeight: '600',
  },
  source: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  company: {
    fontSize: 15,
    fontWeight: '600',
  },
  companyTab: {
    fontSize: 15,
    fontWeight: '400',
  },
  dock: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statement: {
    fontSize: 17,
    lineHeight: 23,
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
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.small,
  },
  answerLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skip: {
    minHeight: 32,
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
