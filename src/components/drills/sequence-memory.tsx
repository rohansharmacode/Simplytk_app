import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LevelShell, LevelStatus, type LevelRun } from '@/components/drills/level-shell';
import { SITE_GAMES } from '@/lib/drills/ranked';
import { TileGrid } from '@/components/drills/tile-grid';
import { useFlash } from '@/components/drills/use-flash';
import { Text } from '@/components/text';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { SEQUENCE_MEMORY, extendSequence, sequenceLevelReached, tapSequence } from '@/lib/drills/sequence-memory';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

export function SequenceMemoryDrill() {
  return (
    <LevelShell
      slug="sequence-memory"
      siteGame={SITE_GAMES['sequence-memory']}
      intro="Watch the squares light up, then repeat the order. Each level adds one step."
      rules={['One wrong square ends the game.']}
      resultLabel="Level reached">
      {(run) => <Board run={run} />}
    </LevelShell>
  );
}

function Board({ run }: { run: LevelRun }) {
  const palette = usePalette();
  const [sequence, setSequence] = useState(() => extendSequence([]));
  const [showing, setShowing] = useState(true);
  const [progress, setProgress] = useState(0);
  const level = sequence.length;
  const step = useFlash(showing, level, SEQUENCE_MEMORY.flashMs, SEQUENCE_MEMORY.gapMs, sequence, () =>
    setShowing(false),
  );

  const lit = step === null ? null : sequence[step];

  const onTile = (tile: number) => {
    if (showing) return;
    const tap = tapSequence(sequence, progress, tile);
    if (tap.kind === 'miss') {
      hapticWrong();
      run.finish({
        value: sequenceLevelReached(level),
        detail: `Next was square ${tap.expected + 1}. Average is about 8.`,
      });
    } else if (tap.kind === 'level') {
      hapticCorrect();
      setSequence(extendSequence(sequence));
      setProgress(0);
      setShowing(true);
    } else {
      hapticCorrect();
      setProgress(tap.progress);
    }
  };

  return (
    <View style={styles.container}>
      <LevelStatus value={level} label="Level">
        <Text style={[styles.label, { color: palette.textSecondary }]}>
          {showing ? 'Watch' : `Repeat ${progress}/${level}`}
        </Text>
      </LevelStatus>
      <View style={styles.board}>
        <TileGrid
          side={3}
          label={(index) => `Square ${index + 1}`}
          state={(index) => (lit === index ? 'lit' : 'idle')}
          disabled={showing}
          onPress={onTile}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
  },
  board: {
    paddingHorizontal: Spacing.five,
  },
  label: {
    fontSize: 15,
    ...Tabular,
  },
});
