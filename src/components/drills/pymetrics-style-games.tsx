import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { PymetricsCards } from '@/components/drills/pymetrics/pymetrics-cards';
import { PymetricsEasyHard } from '@/components/drills/pymetrics/pymetrics-easy-hard';
import { PymetricsFaces } from '@/components/drills/pymetrics/pymetrics-faces';
import { PymetricsKeypresses } from '@/components/drills/pymetrics/pymetrics-keypresses';
import { PymetricsLengths } from '@/components/drills/pymetrics/pymetrics-lengths';
import { PymetricsMagnitudes } from '@/components/drills/pymetrics/pymetrics-magnitudes';
import { PymetricsMoney } from '@/components/drills/pymetrics/pymetrics-money';
import type { PymetricsGameProps } from '@/components/drills/pymetrics/pymetrics-shared';
import { PymetricsStop } from '@/components/drills/pymetrics/pymetrics-stop';
import { PymetricsTowers } from '@/components/drills/pymetrics/pymetrics-towers';
import { Text } from '@/components/text';
import { Radius, Readable, Spacing, Tabular } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  clampPoints,
  PYMETRICS,
  PYMETRICS_GAMES,
  pymetricsBars,
  pymetricsStrongRun,
  pymetricsTotal,
  typicalMinutes,
  type PymetricsResult,
} from '@/lib/drills/pymetrics';
import { facePhotoCredits } from '@/lib/drills/site/faces-bank';
import {
  generatePymetricsSession,
  PYMETRICS_TOTAL_MINUTES,
  type PymetricsGameKey,
  type PymetricsSession,
} from '@/lib/drills/site/pymetrics-games';
import { hapticFinished } from '@/lib/haptics';

const GAMES: Record<PymetricsGameKey, ComponentType<PymetricsGameProps>> = {
  towers: PymetricsTowers,
  cards: PymetricsCards,
  keypresses: PymetricsKeypresses,
  easy_hard: PymetricsEasyHard,
  lengths: PymetricsLengths,
  magnitudes: PymetricsMagnitudes,
  stop: PymetricsStop,
  money_exchange: PymetricsMoney,
  faces: PymetricsFaces,
};

type Phase = 'setup' | 'ready' | 'playing' | 'finished';

/** After the screen has settled in, so drawing the next run never holds up a transition. */
const PREPARE_DELAY_MS = 400;

/**
 * The Pymetrics-Style Games battery, as on simplytk.com/pymetrics-style-games: nine short
 * games back to back, each explained before it starts and none of them paused. A game
 * reports its points and a readout line; the end shows the total against a strong run and
 * every readout, because the real battery reports traits rather than a mark. Practice runs:
 * the best total is kept on this phone.
 */
export function PymetricsStyleGamesDrill() {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('setup');
  // Between games the run is still on, so the ready card asks too.
  useLeaveGuard(phase === 'ready' || phase === 'playing');
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<PymetricsResult[]>([]);
  const [session, setSession] = useState<PymetricsSession | null>(null);
  // The next run's puzzles, drawn while the start screen is read: the Towers search takes a
  // moment, and Start should not.
  const [prepared, setPrepared] = useState<PymetricsSession | null>(null);
  const [newBest, setNewBest] = useState(false);
  // The game whose result is in, so a second report from it can't count twice.
  const reported = useRef(-1);
  const best = getBestScore(PYMETRICS.slug, PYMETRICS.variant);
  const game = PYMETRICS_GAMES[index];

  useEffect(() => {
    if (prepared || phase === 'ready' || phase === 'playing') return;
    const timer = setTimeout(() => setPrepared(generatePymetricsSession()), PREPARE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [prepared, phase]);

  const start = () => {
    reported.current = -1;
    setSession(prepared ?? generatePymetricsSession());
    setPrepared(null);
    setResults([]);
    setIndex(0);
    setNewBest(false);
    setPhase('ready');
  };

  const finishGame = (points: number, readout: string) => {
    if (reported.current === index) return;
    reported.current = index;
    const next = [...results, { key: game.key, points: clampPoints(game.key, points), readout }];
    setResults(next);
    if (index + 1 >= PYMETRICS_GAMES.length) {
      setNewBest(recordScore(PYMETRICS.slug, PYMETRICS.variant, pymetricsTotal(next)));
      hapticFinished();
      setPhase('finished');
      return;
    }
    setIndex(index + 1);
    setPhase('ready');
  };

  if (phase === 'playing' && session) {
    const Game = GAMES[game.key];
    // The scroll view is the screen's root, so it clears the see-through navigation bar.
    return (
      <ScrollView
        key={index}
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={[styles.play, Readable]}
        contentInsetAdjustmentBehavior="automatic"
        alwaysBounceVertical={false}>
        <View style={styles.playHeader}>
          <Text style={[styles.statusName, { color: palette.text }]}>{game.name}</Text>
          <Text style={[styles.statusCount, { color: palette.textSecondary }]}>
            {index + 1}/{PYMETRICS_GAMES.length}
          </Text>
        </View>
        <Game session={session} onDone={finishGame} />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[styles.content, Readable]}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'ready' ? (
        <View style={styles.intro}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>
            GAME {index + 1}/{PYMETRICS_GAMES.length}
          </Text>
          <Text style={[styles.heading, { color: palette.text }]}>{game.name}</Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{game.brief}</Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>Measures {game.measures.toLowerCase()}.</Text>
          <Text style={[styles.note, { color: palette.text }]}>{game.advice}</Text>
          {game.key === 'faces' ? (
            <Text style={[styles.note, { color: palette.faint }]}>
              Stock portraits from Pexels, by {facePhotoCredits().join(', ')}.
            </Text>
          ) : null}
        </View>
      ) : phase === 'finished' ? (
        <Finished results={results} newBest={newBest} best={best} />
      ) : (
        <Setup best={best} />
      )}

      <Pressable
        accessibilityRole="button"
        onPress={phase === 'ready' ? () => setPhase('playing') : start}
        style={({ pressed }) => [
          styles.start,
          { backgroundColor: palette.tint },
          pressed && { transform: [{ scale: 0.97 }] },
        ]}>
        <Text style={[styles.startLabel, { color: palette.onTint }]}>
          {phase === 'finished' ? 'Play again' : 'Start'}
        </Text>
      </Pressable>

      {phase === 'ready' ? null : (
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          Practice run: your best is saved on this phone. Ranked runs and leaderboards are on
          simplytk.com for now.
        </Text>
      )}
    </ScrollView>
  );
}

function Setup({ best }: { best: number | null }) {
  const palette = usePalette();
  return (
    <View style={styles.intro}>
      <Text style={[styles.body, { color: palette.text }]}>
        Nine short pymetrics-style games, about {PYMETRICS_TOTAL_MINUTES} minutes. Each game is explained
        first and does not pause.
      </Text>
      <View style={[styles.card, styles.list, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {PYMETRICS_GAMES.map((entry, i) => (
          <View key={entry.key} style={styles.listRow}>
            <Text style={[styles.listNumber, { color: palette.textSecondary }]}>{i + 1}</Text>
            <Text style={[styles.listName, { color: palette.text }]}>{entry.name}</Text>
            <Text style={[styles.listTime, { color: palette.textSecondary }]}>~{typicalMinutes(entry.key)} min</Text>
          </View>
        ))}
      </View>
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {best !== null ? `Your best: ${best} points` : 'No score yet'}
      </Text>
      <Text style={[styles.note, { color: palette.faint }]}>
        Practice formats written by simplytk. Not affiliated with pymetrics, Harver or any firm.
      </Text>
    </View>
  );
}

function Finished({ results, newBest, best }: { results: PymetricsResult[]; newBest: boolean; best: number | null }) {
  const palette = usePalette();
  const total = pymetricsTotal(results);
  const { bars, mark } = pymetricsBars(results);
  return (
    <View style={styles.intro}>
      <View style={[styles.card, styles.result, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.caption, { color: palette.textSecondary }]}>SCORE</Text>
        <Text style={[styles.bigScore, { color: palette.text }]} accessibilityLabel={`Final score ${total}`}>
          {total}
        </Text>
        <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>
          A strong run is around {pymetricsStrongRun()}.
        </Text>
        <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>
          {newBest ? 'New personal best' : best !== null ? `Your best: ${best}` : 'No score this time'}
        </Text>
      </View>

      <View style={[styles.card, styles.breakdown, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {results.map((result, i) => {
          const spec = PYMETRICS_GAMES.find((candidate) => candidate.key === result.key);
          if (!spec) return null;
          const bar = bars[i];
          return (
            <View key={result.key} style={styles.game}>
              <View style={styles.gameHeader}>
                <Text style={[styles.gameName, { color: palette.text }]}>{spec.name}</Text>
                <Text style={[styles.gamePoints, { color: palette.textSecondary }]}>
                  {result.points}/{spec.maxPoints}
                </Text>
              </View>
              <View
                style={[styles.track, { backgroundColor: palette.muted }]}
                accessible
                accessibilityLabel={`${bar.share}% of a strong run`}>
                <View style={[styles.fill, { width: `${bar.fill * 100}%`, backgroundColor: palette.tint }]} />
                {mark !== null ? (
                  <View style={[styles.mark, { left: `${mark * 100}%`, backgroundColor: palette.textSecondary }]} />
                ) : null}
              </View>
              <Text style={[styles.readout, { color: palette.text }]}>{result.readout}</Text>
              <Text style={[styles.readout, { color: palette.textSecondary }]}>{spec.measures}</Text>
            </View>
          );
        })}
      </View>

      <Text style={[styles.note, { color: palette.textSecondary }]}>
        The real battery shows traits, not a total. Read the lines, not the number.
        {mark !== null ? ' A bar past the mark beat the strong run.' : ''}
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
  play: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  intro: {
    gap: Spacing.three,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  centered: {
    textAlign: 'center',
  },
  card: {
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  list: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  listNumber: {
    width: 16,
    fontSize: 15,
    ...Tabular,
  },
  listName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  listTime: {
    fontSize: 15,
    ...Tabular,
  },
  result: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
    ...Tabular,
  },
  breakdown: {
    padding: Spacing.four,
    gap: Spacing.five,
  },
  game: {
    gap: Spacing.one,
  },
  gameHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  gameName: {
    fontSize: 15,
    fontWeight: '600',
  },
  gamePoints: {
    fontSize: 15,
    ...Tabular,
  },
  track: {
    height: 6,
    marginTop: Spacing.one,
    marginBottom: Spacing.one,
    overflow: 'hidden',
    borderRadius: Radius.pill,
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  mark: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
  },
  readout: {
    fontSize: 13,
    lineHeight: 18,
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
  playHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: Spacing.four,
  },
  statusName: {
    fontSize: 17,
    fontWeight: '600',
  },
  statusCount: {
    fontSize: 15,
    ...Tabular,
  },
});
