import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BATTERY_GAMES } from '@/components/drills/battery-games';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useHeaderInset } from '@/hooks/use-header-inset';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  batteryBreakdown,
  batteryMaxPoints,
  clampGamePoints,
  type BatteryGameSpec,
  type BatteryResult,
} from '@/lib/drills/battery';
import { BALLOON_MAX_PUMPS, balloonOptimalPumps } from '@/lib/drills/site/battery-games';
import { hapticFinished } from '@/lib/haptics';

type Phase = 'intro' | 'ready' | 'playing' | 'done';

const VARIANT = 'best';

type Props = {
  slug: string;
  intro: string;
  /** The line under the game list about what a strong run scores. */
  strongRun: string;
  games: BatteryGameSpec[];
};

/**
 * A battery, as on simplytk.com/battery and /neuro: short unrelated games back to back,
 * each with its own ready card, and the breakdown only at the end. The total is a practice
 * best kept on the device.
 */
export function BatteryRun({ slug, intro, strongRun, games }: Props) {
  const palette = usePalette();
  const headerInset = useHeaderInset();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>('intro');
  // Between games the run is still on: back asks first from a ready card or a game.
  useLeaveGuard(phase === 'ready' || phase === 'playing');
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<BatteryResult[]>([]);
  const [newBest, setNewBest] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  // Which game has reported, so a double tap on a game's last move can't count it twice.
  const reported = useRef(-1);
  const best = getBestScore(slug, VARIANT);
  const game = games[index];

  useEffect(() => {
    if (phase !== 'playing' || game.bounded !== 'time') return;
    const endsAt = Date.now() + game.seconds * 1000;
    const timer = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    }, 250);
    return () => clearInterval(timer);
  }, [phase, game]);

  const begin = () => {
    reported.current = -1;
    setIndex(0);
    setResults([]);
    setNewBest(false);
    setPhase('ready');
  };

  const finishGame = (points: number) => {
    if (reported.current === index) return;
    reported.current = index;
    const next = [...results, { key: game.key, points: clampGamePoints(game, points) }];
    setResults(next);
    if (index + 1 >= games.length) {
      const total = next.reduce((sum, item) => sum + item.points, 0);
      setNewBest(recordScore(slug, VARIANT, total));
      hapticFinished();
      setPhase('done');
      return;
    }
    setIndex(index + 1);
    setPhase('ready');
  };

  if (phase === 'playing') {
    const Game = BATTERY_GAMES[game.key];
    return (
      <View style={[styles.flex, { backgroundColor: palette.background, paddingTop: headerInset }]}>
        <View style={[styles.statusBar, { borderColor: palette.border, backgroundColor: palette.surface }]}>
          <Text style={[styles.statusLabel, { color: palette.textSecondary }]} numberOfLines={1}>
            {index + 1} / {games.length} · {game.name}
          </Text>
          {game.bounded === 'time' ? (
            <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel={`${secondsLeft} seconds left`}>
              {secondsLeft}s
            </Text>
          ) : null}
        </View>
        <ScrollView
          key={index}
          style={styles.flex}
          contentContainerStyle={[styles.board, { paddingBottom: Spacing.six + insets.bottom }]}
          keyboardShouldPersistTaps="handled">
          <Game onDone={finishGame} seconds={game.seconds} />
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'intro' ? (
        <>
          <View style={styles.intro}>
            <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
            {games.map((item) => (
              <View key={item.key} style={styles.rule}>
                <Text style={[styles.body, { color: palette.tint }]}>•</Text>
                <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>
                  <Text style={[styles.body, styles.strong, { color: palette.text }]}>{item.name}.</Text> {item.brief}
                </Text>
              </View>
            ))}
            <Text style={[styles.note, { color: palette.textSecondary }]}>{strongRun}</Text>
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              {best !== null ? `Your best: ${best} points` : 'No score yet'}
            </Text>
          </View>
          <StartButton label="Start" onPress={begin} />
        </>
      ) : phase === 'ready' ? (
        <>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.caption, { color: palette.textSecondary }]}>
              GAME {index + 1} OF {games.length}
            </Text>
            <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">
              {game.name}
            </Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>{game.brief}</Text>
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              {game.bounded === 'time'
                ? `${game.seconds} seconds, from when you press start.`
                : 'A fixed number of rounds, no clock.'}
            </Text>
          </View>
          <StartButton
            label="Start"
            onPress={() => {
              setSecondsLeft(game.seconds);
              setPhase('playing');
            }}
          />
        </>
      ) : (
        <Result games={games} results={results} best={best} newBest={newBest} onAgain={begin} />
      )}

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
        simplytk.com for now.
      </Text>
    </ScrollView>
  );
}

function StartButton({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.start,
        { backgroundColor: palette.tint },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.startLabel, { color: palette.onTint }]}>{label}</Text>
    </Pressable>
  );
}

function Result({
  games,
  results,
  best,
  newBest,
  onAgain,
}: {
  games: BatteryGameSpec[];
  results: BatteryResult[];
  best: number | null;
  newBest: boolean;
  onAgain: () => void;
}) {
  const palette = usePalette();
  const { total, rows, mark } = batteryBreakdown(games, results);
  const hasBalloon = games.some((game) => game.key === 'balloon');
  return (
    <>
      <View style={[styles.card, styles.resultCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.caption, { color: palette.textSecondary }]}>RESULT</Text>
        <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`Final score ${total}`}>
          {total}
        </Text>
        <Text style={[styles.note, styles.centred, { color: palette.textSecondary }]}>
          points · a strong run is around {batteryMaxPoints(games)}
        </Text>
        <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>
          {newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No score this time'}
        </Text>
      </View>

      <StartButton label="Play again" onPress={onAgain} />

      <View style={[styles.card, styles.breakdown, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {rows.map((row) => (
          <View key={row.key} style={styles.breakdownRow}>
            <View style={styles.breakdownHead}>
              <Text style={[styles.body, styles.strong, { color: palette.text }]}>{row.name}</Text>
              <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
                {row.points} / {row.maxPoints}
              </Text>
            </View>
            <View
              style={[styles.barTrack, { backgroundColor: palette.muted }]}
              accessibilityLabel={`${row.name}: ${row.points} of a strong ${row.maxPoints}`}>
              <View style={[styles.barFill, { backgroundColor: palette.tint, width: `${row.fill * 100}%` }]} />
              {mark !== null ? (
                <View style={[styles.barMark, { backgroundColor: palette.text, left: `${mark * 100}%` }]} />
              ) : null}
            </View>
            <Text style={[styles.note, { color: palette.textSecondary }]}>{row.measures}</Text>
          </View>
        ))}
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          A real battery reports a profile, not a total, so read the bars.
          {hasBalloon
            ? ` On Balloon the expected value peaks at about ${balloonOptimalPumps()} pumps, as the burst point is uniform over ${BALLOON_MAX_PUMPS}.`
            : ''}
          {mark !== null
            ? ' A bar running past the mark means that game beat the strong run the bars are drawn against.'
            : ''}
        </Text>
      </View>
    </>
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
  board: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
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
  strong: {
    fontWeight: '600',
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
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
  centred: {
    textAlign: 'center',
  },
  card: {
    padding: Spacing.five,
    gap: Spacing.two,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  resultCard: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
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
  breakdown: {
    gap: Spacing.four,
  },
  breakdownRow: {
    gap: Spacing.one,
  },
  breakdownHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  barTrack: {
    height: 6,
    overflow: 'hidden',
    borderRadius: Radius.pill,
  },
  barFill: {
    height: 6,
    borderRadius: Radius.pill,
  },
  barMark: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    opacity: 0.4,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    ...Tabular,
  },
  clock: {
    fontSize: 22,
    fontWeight: '700',
    ...Tabular,
  },
});
