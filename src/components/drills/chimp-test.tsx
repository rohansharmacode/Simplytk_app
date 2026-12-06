import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LevelShell, LevelStatus, type LevelRun } from '@/components/drills/level-shell';
import { SITE_GAMES } from '@/lib/drills/ranked';
import { Text } from '@/components/text';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { CHIMP_TEST, chimpScore, placeNumbers, tapChimp, type ChimpCell } from '@/lib/drills/chimp-test';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

export function ChimpTestDrill() {
  return (
    <LevelShell
      slug="chimp-test"
      siteGame={SITE_GAMES['chimp-test']}
      intro="Tap 1 and the rest hide. Tap the others in order from memory."
      rules={[
        `Starts at ${CHIMP_TEST.startCount}, one more each round. ${CHIMP_TEST.strikes} mistakes ends it.`,
      ]}
      resultLabel="Numbers cleared">
      {(run) => <Board run={run} />}
    </LevelShell>
  );
}

function Board({ run }: { run: LevelRun }) {
  const palette = usePalette();
  const [count, setCount] = useState<number>(CHIMP_TEST.startCount);
  const [cells, setCells] = useState(() => placeNumbers(CHIMP_TEST.startCount));
  const [nextNumber, setNextNumber] = useState(1);
  const [strikes, setStrikes] = useState(0);
  const hidden = nextNumber > 1;
  const byPosition = new Map(cells.map((cell) => [cell.position, cell]));

  const startRound = (numbers: number) => {
    setCount(numbers);
    setCells(placeNumbers(numbers));
    setNextNumber(1);
  };

  const onCell = (cell: ChimpCell) => {
    const tap = tapChimp(cell.number, nextNumber, count, strikes);
    if (tap.kind === 'next') {
      hapticCorrect();
      setNextNumber(tap.nextNumber);
    } else if (tap.kind === 'round') {
      hapticCorrect();
      startRound(count + 1);
    } else {
      hapticWrong();
      setStrikes(strikes + 1);
      if (tap.out) {
        const { cleared, saved } = chimpScore(count);
        run.finish({ value: cleared, saved, detail: 'Most people stall around 9.' });
      } else {
        startRound(count);
      }
    }
  };

  return (
    <View style={styles.container}>
      <LevelStatus value={count} label="Numbers">
        <Text style={[styles.label, { color: palette.textSecondary }]}>
          Strikes {strikes}/{CHIMP_TEST.strikes}
        </Text>
        {!hidden ? <Text style={[styles.label, { color: palette.textSecondary }]}>Tap 1</Text> : null}
      </LevelStatus>
      <View style={styles.board}>
        {Array.from({ length: CHIMP_TEST.rows }, (_, row) => (
          <View key={row} style={styles.row}>
            {Array.from({ length: CHIMP_TEST.columns }, (_, column) => {
              const position = row * CHIMP_TEST.columns + column;
              const cell = byPosition.get(position);
              if (!cell || cell.number < nextNumber) return <View key={position} style={styles.cell} />;
              return (
                <Pressable
                  key={position}
                  accessibilityRole="button"
                  accessibilityLabel={hidden ? 'Hidden number' : `Number ${cell.number}`}
                  onPress={() => onCell(cell)}
                  style={({ pressed }) => [
                    styles.cell,
                    styles.tile,
                    { backgroundColor: hidden ? palette.tintSoft : palette.muted },
                    pressed && { transform: [{ scale: 0.97 }] },
                  ]}>
                  {hidden ? null : (
                    <Text style={[styles.number, { color: palette.text }]}>{cell.number}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
  },
  label: {
    fontSize: 15,
    ...Tabular,
  },
  board: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  number: {
    fontSize: 22,
    fontWeight: '700',
    ...Tabular,
  },
});
