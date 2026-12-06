import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LevelShell, LevelStatus, type LevelRun } from '@/components/drills/level-shell';
import { SITE_GAMES } from '@/lib/drills/ranked';
import { TileGrid } from '@/components/drills/tile-grid';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { VISUAL_MEMORY, pickTargets, tapVisual, visualLevel, visualLevelReached } from '@/lib/drills/visual-memory';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

export function VisualMemoryDrill() {
  return (
    <LevelShell
      slug="visual-memory"
      siteGame={SITE_GAMES['visual-memory']}
      intro="Tiles flash briefly. Tap every one. The grid grows each level."
      rules={[`Three wrong tiles cost a life. You have ${VISUAL_MEMORY.lives}.`]}
      resultLabel="Level reached">
      {(run) => <Board run={run} />}
    </LevelShell>
  );
}

type Round = { level: number; targets: Set<number> };

function newRound(level: number): Round {
  const { side, targets } = visualLevel(level);
  return { level, targets: pickTargets(side * side, targets) };
}

function Board({ run }: { run: LevelRun }) {
  const palette = usePalette();
  const [round, setRound] = useState(() => newRound(VISUAL_MEMORY.startLevel));
  const [showing, setShowing] = useState(true);
  const [lives, setLives] = useState<number>(VISUAL_MEMORY.lives);
  const [found, setFound] = useState<Set<number>>(() => new Set());
  const [wrong, setWrong] = useState<Set<number>>(() => new Set());
  // Set once a level is cleared or lost, so taps wait for the next one.
  const [between, setBetween] = useState(false);
  const { side } = visualLevel(round.level);

  useEffect(() => {
    if (!showing) return;
    const timer = setTimeout(() => setShowing(false), VISUAL_MEMORY.showMs);
    return () => clearTimeout(timer);
  }, [showing, round]);

  const goTo = (level: number) => {
    setBetween(true);
    setTimeout(() => {
      setRound(newRound(level));
      setFound(new Set());
      setWrong(new Set());
      setBetween(false);
      setShowing(true);
    }, VISUAL_MEMORY.nextLevelMs);
  };

  const onTile = (tile: number) => {
    if (showing || between) return;
    const tap = tapVisual(round.targets, found, wrong, tile);
    if (tap.kind === 'found') {
      hapticCorrect();
      setFound(new Set(found).add(tile));
      if (tap.levelCleared) goTo(round.level + 1);
    } else if (tap.kind === 'wrong') {
      hapticWrong();
      setWrong(new Set(wrong).add(tile));
      if (!tap.lifeLost) return;
      if (lives - 1 <= 0) {
        setLives(0);
        run.finish({ value: visualLevelReached(round.level), detail: 'Average is about 9.' });
      } else {
        setLives(lives - 1);
        goTo(round.level);
      }
    }
  };

  return (
    <View style={styles.container}>
      <LevelStatus value={round.level} label="Level">
        <View style={styles.lives} accessible accessibilityLabel={`${lives} of ${VISUAL_MEMORY.lives} lives left`}>
          {Array.from({ length: VISUAL_MEMORY.lives }, (_, i) => (
            <View key={i} style={[styles.life, { backgroundColor: i < lives ? palette.danger : palette.muted }]} />
          ))}
        </View>
        <Text style={[styles.label, { color: palette.textSecondary }]}>{showing ? 'Memorise' : 'Recall'}</Text>
      </LevelStatus>
      <TileGrid
        side={side}
        label={(index) => `Tile ${index + 1}`}
        state={(index) =>
          (showing && round.targets.has(index)) || found.has(index) ? 'lit' : wrong.has(index) ? 'wrong' : 'idle'
        }
        disabled={showing}
        onPress={onTile}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
  },
  lives: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  life: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  label: {
    fontSize: 15,
  },
});
