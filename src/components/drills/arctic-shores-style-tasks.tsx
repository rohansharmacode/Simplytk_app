import { useState, type ComponentType } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrowsTask } from '@/components/drills/arctic/arctic-arrows';
import { BalanceTask } from '@/components/drills/arctic/arctic-balance';
import { BalloonTask } from '@/components/drills/arctic/arctic-balloon';
import { DoorTask } from '@/components/drills/arctic/arctic-door';
import { GeneratorTask } from '@/components/drills/arctic/arctic-generator';
import type { ArcticTaskProps } from '@/components/drills/arctic/arctic-kit';
import { OrderTask } from '@/components/drills/arctic/arctic-order';
import { PatternsTask } from '@/components/drills/arctic/arctic-patterns';
import { PredictionTask } from '@/components/drills/arctic/arctic-prediction';
import { SequenceTask } from '@/components/drills/arctic/arctic-sequence';
import { TeamSalesTask } from '@/components/drills/arctic/arctic-team-sales';
import { TicketsTask } from '@/components/drills/arctic/arctic-tickets';
import { TokenSearchTask } from '@/components/drills/arctic/arctic-token-search';
import { Text } from '@/components/text';
import { Radius, Readable, Spacing, Tabular } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  ARCTIC,
  ARCTIC_TASKS,
  ARCTIC_TOTAL_LINE,
  batteryTotal,
  clampTaskPoints,
  typicalMinutes,
  type ArcticTaskResult,
} from '@/lib/drills/arctic-shores-style-tasks';
import {
  ARCTIC_TOTAL_MINUTES,
  generateArcticSession,
  type ArcticSession,
  type ArcticTaskKey,
} from '@/lib/drills/site/arctic-tasks';
import { hapticFinished } from '@/lib/haptics';

const TASK_VIEWS: Record<ArcticTaskKey, ComponentType<ArcticTaskProps>> = {
  balloon: BalloonTask,
  arrows: ArrowsTask,
  sequence: SequenceTask,
  tickets: TicketsTask,
  door: DoorTask,
  token_search: TokenSearchTask,
  generator: GeneratorTask,
  order: OrderTask,
  balance: BalanceTask,
  team_sales: TeamSalesTask,
  patterns: PatternsTask,
  prediction: PredictionTask,
};

type Phase = 'setup' | 'ready' | 'playing' | 'finished';

const PRACTICE_NOTE =
  'Practice run: your best is saved on this phone. Ranked runs and leaderboards are on simplytk.com for now.';

/**
 * Arctic Shores-Style Tasks: twelve short behaviour tasks back to back, each explained
 * before it starts, with a one line readout per task at the end. The game, its clocks and
 * its points are simplytk.com's (src/lib/drills/site/arctic-tasks.ts); every task's points
 * are clamped at its ceiling, so the total never passes the battery's.
 */
export function ArcticShoresStyleTasksDrill() {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>('setup');
  // Between tasks the run is still on, so the brief asks too.
  useLeaveGuard(phase === 'ready' || phase === 'playing');
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<ArcticTaskResult[]>([]);
  const [session, setSession] = useState<ArcticSession | null>(null);
  const [newBest, setNewBest] = useState(false);
  const best = getBestScore(ARCTIC.slug, ARCTIC.variant);
  const task = ARCTIC_TASKS[index];

  const start = () => {
    setSession(generateArcticSession());
    setResults([]);
    setIndex(0);
    setNewBest(false);
    setPhase('ready');
  };

  // Called once per task (or by Skip): clamp, keep, then the next brief or the result.
  const finishTask = (points: number, readout: string) => {
    const next = [...results, { key: task.key, points: clampTaskPoints(points, task.ceiling), readout }];
    setResults(next);
    if (index + 1 >= ARCTIC_TASKS.length) {
      setNewBest(recordScore(ARCTIC.slug, ARCTIC.variant, batteryTotal(next)));
      hapticFinished();
      setPhase('finished');
      return;
    }
    setIndex(index + 1);
    setPhase('ready');
  };

  if (phase === 'playing' && session) {
    const TaskView = TASK_VIEWS[task.key];
    return (
      <View style={[styles.flex, { backgroundColor: palette.background, paddingTop: headerInset }]}>
        <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
          <Text style={[styles.statusCount, { color: palette.textSecondary }]}>
            {index + 1} / {ARCTIC_TASKS.length}
          </Text>
          <Text style={[styles.statusName, { color: palette.text }]} accessibilityRole="header">
            {task.name}
          </Text>
        </View>
        <ScrollView
          style={styles.flex}
          // Below the bar already, so only the home indicator is left to clear.
          contentContainerStyle={[styles.playing, { paddingBottom: Spacing.six + insets.bottom }, Readable]}>
          <View style={styles.column}>
            <TaskView key={task.key} session={session} onDone={finishTask} />
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView
      // A new key per screen, so each brief and the result open at the top.
      key={`${phase}-${index}`}
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[styles.content, Readable]}
      contentInsetAdjustmentBehavior="automatic">
      <View style={styles.column}>
        {phase === 'ready' ? (
          <Brief index={index} onStart={() => setPhase('playing')} onSkip={() => finishTask(0, 'Skipped.')} />
        ) : phase === 'finished' ? (
          <Result results={results} best={best} newBest={newBest} onAgain={() => setPhase('setup')} />
        ) : (
          <Setup best={best} onStart={start} />
        )}
      </View>
    </ScrollView>
  );
}

function Setup({ best, onStart }: { best: number | null; onStart: () => void }) {
  const palette = usePalette();
  return (
    <View style={styles.stack}>
      <Text style={[styles.body, { color: palette.text }]}>
        The Arctic Shores behaviour tasks, every setting tighter than the real one.
      </Text>
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">
          {ARCTIC_TOTAL_LINE(ARCTIC_TOTAL_MINUTES)}
        </Text>
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          Each task starts on its own and does not pause once running.
        </Text>
        <View style={styles.list}>
          {ARCTIC_TASKS.map((entry, i) => (
            <View key={entry.key} style={styles.listRow}>
              <Text style={[styles.listText, styles.flex, { color: palette.textSecondary }]}>
                <Text style={[styles.listName, { color: palette.text }]}>
                  {i + 1}. {entry.name}.
                </Text>{' '}
                {entry.trait}.
              </Text>
              <Text style={[styles.listText, { color: palette.textSecondary }]}>~{typicalMinutes(entry.key)} min</Text>
            </View>
          ))}
        </View>
      </View>
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {best !== null ? `Your best: ${best} of ${ARCTIC.ceiling}` : 'No score yet'}
      </Text>
      <StartButton label="Start" onPress={onStart} />
      <Text style={[styles.note, { color: palette.textSecondary }]}>{PRACTICE_NOTE}</Text>
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        A practice format written by simplytk. It is not a real assessment, and simplytk is not
        affiliated with Arctic Shores or any employer. The points are ours: the real assessment
        shows no total and matches how you behave to a profile set for the role.
      </Text>
    </View>
  );
}

function Brief({ index, onStart, onSkip }: { index: number; onStart: () => void; onSkip: () => void }) {
  const palette = usePalette();
  const task = ARCTIC_TASKS[index];
  return (
    <View style={styles.stack}>
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.caption, { color: palette.textSecondary }]}>
          TASK {index + 1} OF {ARCTIC_TASKS.length}
        </Text>
        <Text style={[styles.title, { color: palette.text }]} accessibilityRole="header">
          {task.name}
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>{task.brief}</Text>
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          Reads as {task.trait.toLowerCase()}: {task.measures}.
        </Text>
        <Text style={[styles.note, { color: palette.textSecondary }]}>Tip: {task.advice}</Text>
      </View>
      <View style={styles.actions}>
        <StartButton label="Start" onPress={onStart} />
        <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8} style={styles.skip}>
          {({ pressed }) => (
            <Text style={[styles.skipLabel, { color: palette.tint, opacity: pressed ? 0.6 : 1 }]}>Skip this task</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function Result({
  results,
  best,
  newBest,
  onAgain,
}: {
  results: readonly ArcticTaskResult[];
  best: number | null;
  newBest: boolean;
  onAgain: () => void;
}) {
  const palette = usePalette();
  const total = batteryTotal(results);
  return (
    <View style={styles.stack}>
      <View style={[styles.card, styles.resultCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.caption, { color: palette.textSecondary }]}>RESULT</Text>
        <View style={styles.scoreRow}>
          <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`${total} of ${ARCTIC.ceiling} points`}>
            {total}
          </Text>
          <Text style={[styles.unit, { color: palette.textSecondary }]}>/{ARCTIC.ceiling}</Text>
        </View>
        <Text style={[styles.note, { color: palette.textSecondary }]}>points across {ARCTIC_TASKS.length} tasks</Text>
        <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>
          {newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No score this time'}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {results.map((result, i) => {
          const spec = ARCTIC_TASKS.find((candidate) => candidate.key === result.key)!;
          return (
            <View key={result.key} style={[styles.taskResult, i > 0 && [styles.divider, { borderColor: palette.border }]]}>
              <View style={styles.taskHead}>
                <Text style={[styles.taskName, { color: palette.text }]}>{spec.name}</Text>
                <Text style={[styles.taskPoints, { color: palette.textSecondary }]}>
                  {result.points} / {spec.ceiling}
                </Text>
              </View>
              <View style={[styles.bar, { backgroundColor: palette.muted }]}>
                <View
                  style={[styles.barFill, { backgroundColor: palette.tint, width: `${(result.points / spec.ceiling) * 100}%` }]}
                />
              </View>
              <Text style={[styles.readout, { color: palette.text }]}>{result.readout}</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>
                Reads as {spec.trait.toLowerCase()}: {spec.measures}.
              </Text>
            </View>
          );
        })}
      </View>

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        The real test shows no total; it matches you to a role profile.
      </Text>
      <StartButton label="Play again" onPress={onAgain} />
      <Text style={[styles.note, { color: palette.textSecondary }]}>{PRACTICE_NOTE}</Text>
    </View>
  );
}

function StartButton({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.start, { backgroundColor: palette.tint }, pressed && styles.pressed]}>
      <Text style={[styles.startLabel, { color: palette.onTint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  playing: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  column: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  stack: {
    gap: Spacing.five,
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
  heading: {
    fontSize: 17,
    fontWeight: '700',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  actions: {
    gap: Spacing.two,
  },
  card: {
    padding: Spacing.four,
    gap: Spacing.two,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  list: {
    marginTop: Spacing.two,
    gap: Spacing.two,
  },
  listRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  listText: {
    fontSize: 14,
    lineHeight: 20,
    ...Tabular,
  },
  listName: {
    fontWeight: '600',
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
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  skip: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  skipLabel: {
    fontSize: 16,
    fontWeight: '600',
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
  unit: {
    fontSize: 24,
    fontWeight: '600',
    ...Tabular,
  },
  taskResult: {
    gap: Spacing.one + 2,
    paddingVertical: Spacing.three,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  taskHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  taskName: {
    fontSize: 15,
    fontWeight: '600',
  },
  taskPoints: {
    fontSize: 14,
    ...Tabular,
  },
  bar: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  barFill: {
    height: 6,
    borderRadius: Radius.pill,
  },
  readout: {
    fontSize: 13,
    lineHeight: 18,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusCount: {
    fontSize: 15,
    fontWeight: '600',
    ...Tabular,
  },
  statusName: {
    fontSize: 17,
    fontWeight: '700',
  },
});
