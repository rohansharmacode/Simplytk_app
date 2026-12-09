import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DrillShell } from '@/components/drills/drill-shell';
import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { SITE_GAMES } from '@/lib/drills/ranked';
import { ARROWS, arrowTrial, arrowsSummary, type ArrowDirection } from '@/lib/drills/arrows';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

const ICONS = {
  left: { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' },
  right: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
} as const;

export function ArrowsDrill() {
  return (
    <DrillShell
      slug="arrows"
      intro="Answer the centre arrow, ignore the rest. On red rounds, answer the opposite."
      rules={[`${ARROWS.durations[0]} seconds. Tap left or right. +1 right, -1 wrong.`]}
      durations={ARROWS.durations}
      defaultDuration={ARROWS.durations[0]}
      summary={arrowsSummary}
      site={{ game: SITE_GAMES.arrows }}>
      {({ addPoint, losePoint }) => <Board onRight={addPoint} onWrong={losePoint} />}
    </DrillShell>
  );
}

function Board({ onRight, onWrong }: { onRight: () => void; onWrong: () => void }) {
  const palette = usePalette();
  const [trial, setTrial] = useState(() => arrowTrial());
  const [flash, setFlash] = useState<'right' | 'wrong' | null>(null);
  const [answered, setAnswered] = useState(0);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), ARROWS.flashMs);
    return () => clearTimeout(timer);
  }, [flash, answered]);

  const answer = (direction: ArrowDirection) => {
    const correct = direction === trial.answer;
    if (correct) {
      onRight();
      hapticCorrect();
    } else {
      onWrong();
      hapticWrong();
    }
    setFlash(correct ? 'right' : 'wrong');
    setAnswered((n) => n + 1);
    setTrial(arrowTrial());
  };

  const arrowColor = trial.reversed ? palette.danger : palette.text;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.arrows,
          flash === 'right' && { backgroundColor: palette.successSoft },
          flash === 'wrong' && { backgroundColor: palette.dangerSoft },
        ]}
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${trial.reversed ? 'Red round, answer the opposite. ' : ''}Centre arrow points ${trial.arrows[2]}`}>
        {trial.arrows.map((direction, index) => (
          <SymbolView key={index} name={ICONS[direction]} tintColor={arrowColor} size={44} weight="bold" />
        ))}
      </View>
      <Text style={[styles.caption, { color: trial.reversed ? palette.danger : palette.textSecondary }]}>
        {trial.reversed ? 'RED: ANSWER THE OPPOSITE' : 'ANSWER THE CENTRE'}
      </Text>
      <View style={styles.buttons}>
        {(['left', 'right'] as const).map((direction) => (
          <Pressable
            key={direction}
            accessibilityRole="button"
            accessibilityLabel={direction === 'left' ? 'Left' : 'Right'}
            onPress={() => answer(direction)}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: pressed ? palette.tintSoft : palette.muted },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <SymbolView name={ICONS[direction]} tintColor={palette.text} size={28} weight="bold" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.five,
  },
  arrows: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.six,
    marginTop: Spacing.four,
    borderRadius: Radius.card,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  buttons: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: Spacing.four,
  },
  button: {
    flex: 1,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
  },
});
