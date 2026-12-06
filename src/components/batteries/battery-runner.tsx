import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  breakdownBars,
  clampPoints,
  formatSeconds,
  minutesLabel,
  strongRun,
  totalPoints,
  type GameResult,
} from '@/lib/batteries/runner';
import { hapticFinished } from '@/lib/haptics';

/** What a game is handed while it plays. */
export type SubGameProps<S> = {
  /** Everything the sitting drew before the first game, so nothing is drawn mid-play. */
  session: S;
  /** Call once when the game is over, with its points and an optional one line readout. */
  onDone: (points: number, readout?: string) => void;
  /** The game's clock, for the games that end on one. */
  seconds: number;
};

export type SubGame<S> = {
  key: string;
  name: string;
  /** The rules, on the screen before the game starts. */
  brief: string;
  /** What it measures, under the brief and under its bar at the end. */
  measures: string;
  /** For a game that ends on its clock: its seconds, shown as a countdown over it. */
  seconds?: number;
  /** For a game that ends after a fixed number of rounds: says so on the ready screen. */
  rounds?: boolean;
  /** Roughly how long it takes, for the list before the start. */
  typicalSeconds?: number;
  /** A short tag after the name in that list, like Arctic's trait. */
  tag?: string;
  /** What a strong run scores: the bar's denominator, not a bound. */
  maxPoints: number;
  /** The bound: what the game reports is clamped here. */
  ceiling: number;
  render: (props: SubGameProps<S>) => ReactNode;
};

type Phase = 'setup' | 'ready' | 'playing' | 'finished';

type Props<S> = {
  /** The catalogue slug, which keys the personal best. */
  slug: string;
  /** The heading of the setup card, like "Nine games, about 21 minutes". */
  heading: string;
  intro: string;
  games: SubGame<S>[];
  /** Draws the sitting's content. Called at every start. */
  makeSession: () => S;
  /** Offer to skip a game from its ready screen, as Arctic does. Skipped games score 0. */
  allowSkip?: boolean;
  /** Show "out of" the sum of the ceilings with the total, and draw bars against the ceilings. */
  outOfCeiling?: boolean;
  /** The note under the result's breakdown. */
  footnote?: string;
};

/**
 * The shared runner for the multi-game sittings: a list of the games, then each game's
 * brief, the game, and the next, back to back; at the end a total, a bar and readout per
 * game, and the total against the best kept on this phone. Each game owns its own rules
 * and calls onDone; the runner owns the order, the clamp and the tally.
 */
export function BatteryRunner<S>({
  slug,
  heading,
  intro,
  games,
  makeSession,
  allowSkip = false,
  outOfCeiling = false,
  footnote,
}: Props<S>) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('setup');
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<GameResult[]>([]);
  const [session, setSession] = useState<S | null>(null);
  const [newBest, setNewBest] = useState(false);
  const best = getBestScore(slug, 'best');
  const game = games[index];
  const ceilingTotal = games.reduce((sum, g) => sum + g.ceiling, 0);

  const start = () => {
    setSession(makeSession());
    setResults([]);
    setIndex(0);
    setNewBest(false);
    setPhase('ready');
  };

  const finishGame = (points: number, readout?: string) => {
    const next = [...results, { key: game.key, points: clampPoints(points, game.ceiling), readout }];
    setResults(next);
    if (index + 1 >= games.length) {
      setNewBest(recordScore(slug, 'best', totalPoints(next)));
      hapticFinished();
      setPhase('finished');
      return;
    }
    setIndex(index + 1);
    setPhase('ready');
  };

  if (phase === 'playing' && session) {
    return (
      <ScrollView
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={styles.playing}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={[styles.headerText, { color: palette.textSecondary }]}>
            {index + 1} / {games.length} · {game.name}
          </Text>
          {game.seconds ? <GameClock key={`${index}`} seconds={game.seconds} /> : null}
        </View>
        <View key={`${index}`}>
          {game.render({ session, onDone: (points, readout) => finishGame(points, readout), seconds: game.seconds ?? 0 })}
        </View>
      </ScrollView>
    );
  }

  const card = [styles.card, { backgroundColor: palette.surface, borderColor: palette.border }];

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'ready' ? (
        <View style={card}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>
            GAME {index + 1} OF {games.length}
          </Text>
          <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">
            {game.name}
          </Text>
          <Text style={[styles.body, { color: palette.text }]}>{game.brief}</Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {game.seconds
              ? `${game.seconds} seconds, from when you press start. `
              : game.rounds
                ? 'A fixed number of rounds, no overall clock. '
                : ''}
            Measures {lowerFirst(game.measures)}.
          </Text>
          <PrimaryButton label="Start" onPress={() => setPhase('playing')} />
          {allowSkip ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Skip ${game.name}`}
              onPress={() => finishGame(0, 'Skipped.')}
              style={styles.skip}>
              <Text style={[styles.skipLabel, { color: palette.tint }]}>Skip</Text>
            </Pressable>
          ) : null}
        </View>
      ) : phase === 'finished' ? (
        <Result
          games={games}
          results={results}
          best={best}
          newBest={newBest}
          outOf={outOfCeiling ? ceilingTotal : null}
          footnote={footnote}
          onAgain={start}
        />
      ) : (
        <View style={card}>
          <Text style={[styles.heading, { color: palette.text }]} accessibilityRole="header">
            {heading}
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{intro}</Text>
          <View style={styles.list}>
            {games.map((entry, i) => (
              <View key={entry.key} style={styles.listRow}>
                <Text style={[styles.listName, { color: palette.text }]}>
                  <Text style={[styles.listName, { color: palette.textSecondary }]}>{i + 1}  </Text>
                  {entry.name}
                  {entry.tag ? <Text style={[styles.note, { color: palette.textSecondary }]}>  {entry.tag}</Text> : null}
                </Text>
                <Text style={[styles.note, { color: palette.textSecondary }]}>
                  {entry.typicalSeconds
                    ? minutesLabel(entry.typicalSeconds)
                    : entry.seconds
                      ? formatSeconds(entry.seconds)
                      : ''}
                </Text>
              </View>
            ))}
          </View>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${best}` : 'No score yet'}
            {outOfCeiling ? ` · out of ${ceilingTotal}` : ` · a strong run is around ${strongRun(games)}`}
          </Text>
          <PrimaryButton label="Start" onPress={start} />
        </View>
      )}

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
        simplytk.com for now. These are practice formats written by simplytk, not real
        assessment questions, and simplytk is not connected to any firm or assessment provider.
      </Text>
    </ScrollView>
  );
}

function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** The countdown over a timed game. Display only: each game ends itself on its clock. */
function GameClock({ seconds }: { seconds: number }) {
  const palette = usePalette();
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const started = Date.now();
    const tick = setInterval(() => setLeft(Math.max(0, seconds - (Date.now() - started) / 1000)), 250);
    return () => clearInterval(tick);
  }, [seconds]);
  return (
    <Text
      style={[styles.clock, { color: left <= 10 ? palette.danger : palette.text }]}
      accessibilityLabel={`${Math.ceil(left)} seconds left`}>
      {formatSeconds(left)}
    </Text>
  );
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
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

function Result<S>({
  games,
  results,
  best,
  newBest,
  outOf,
  footnote,
  onAgain,
}: {
  games: SubGame<S>[];
  results: GameResult[];
  best: number | null;
  newBest: boolean;
  outOf: number | null;
  footnote?: string;
  onAgain: () => void;
}) {
  const palette = usePalette();
  const total = totalPoints(results);
  const bars = breakdownBars(
    results,
    games.map((g) => ({ key: g.key, maxPoints: outOf !== null ? g.ceiling : g.maxPoints })),
  );
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.caption, styles.centered, { color: palette.textSecondary }]}>RESULT</Text>
      <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`Final score ${total}`}>
        {total}
        {outOf !== null ? <Text style={[styles.outOf, { color: palette.textSecondary }]}>/{outOf}</Text> : null}
      </Text>
      <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
        {outOf !== null
          ? `points across ${games.length} games`
          : `points · a strong run is around ${strongRun(games)}`}
      </Text>
      <Text style={[styles.body, styles.centered, { color: newBest ? palette.success : palette.textSecondary }]}>
        {newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No score this time'}
      </Text>
      <PrimaryButton label="Play again" onPress={onAgain} />
      <View style={styles.breakdown}>
        {results.map((result, i) => {
          const spec = games.find((g) => g.key === result.key);
          if (!spec) return null;
          const bar = bars[i];
          const denominator = outOf !== null ? spec.ceiling : spec.maxPoints;
          return (
            <View
              key={result.key}
              style={styles.barRow}
              accessible
              accessibilityLabel={`${spec.name}: ${result.points} of ${denominator}. ${result.readout ?? ''}`}>
              <View style={styles.barHead}>
                <Text style={[styles.barName, { color: palette.text }]}>{spec.name}</Text>
                <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
                  {result.points} / {denominator}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: palette.muted }]}>
                <View style={[styles.fill, { width: `${bar.fill * 100}%`, backgroundColor: palette.tint }]} />
                {bar.mark !== null ? (
                  <View style={[styles.mark, { left: `${bar.mark * 100}%`, backgroundColor: palette.textSecondary }]} />
                ) : null}
              </View>
              {result.readout ? <Text style={[styles.note, { color: palette.text }]}>{result.readout}</Text> : null}
              <Text style={[styles.small, { color: palette.textSecondary }]}>{spec.measures}.</Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.small, { color: palette.textSecondary }]}>
        {footnote ?? 'A real battery reports a profile, not a total, so read the bars.'}
        {bars.some((bar) => bar.mark !== null)
          ? ' A bar running past the mark means that game beat the strong run the bars are drawn against.'
          : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  playing: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 32,
  },
  headerText: {
    fontSize: 14,
    fontWeight: '600',
    ...Tabular,
  },
  clock: {
    fontSize: 24,
    fontWeight: '700',
    ...Tabular,
  },
  card: {
    padding: Spacing.five,
    gap: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    ...Tabular,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  small: {
    fontSize: 12,
    lineHeight: 17,
  },
  centered: {
    textAlign: 'center',
  },
  list: {
    gap: Spacing.two,
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  listName: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
    ...Tabular,
  },
  start: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    borderRadius: Radius.pill,
    marginTop: Spacing.two,
  },
  startLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  skip: {
    alignSelf: 'center',
    minHeight: 44,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
    textAlign: 'center',
    ...Tabular,
  },
  outOf: {
    fontSize: 24,
    fontWeight: '600',
  },
  breakdown: {
    gap: Spacing.four,
    marginTop: Spacing.three,
  },
  barRow: {
    gap: Spacing.one,
  },
  barHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  barName: {
    fontSize: 15,
    fontWeight: '600',
  },
  track: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: Radius.pill,
  },
  mark: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
  },
});
