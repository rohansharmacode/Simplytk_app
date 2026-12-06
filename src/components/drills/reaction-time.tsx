import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LevelShell, type LevelRun } from '@/components/drills/level-shell';
import { SITE_GAMES } from '@/lib/drills/ranked';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { REACTION_TIME, averageTime, reactionSummary, reactionWait } from '@/lib/drills/reaction-time';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

export function ReactionTimeDrill() {
  return (
    <LevelShell
      slug="reaction-time"
      siteGame={SITE_GAMES['reaction-time']}
      intro={`Tap the moment the box turns green. Average of ${REACTION_TIME.rounds} rounds.`}
      rules={['Green comes after 1.5 to 5 seconds. Early taps restart the round.']}
      resultLabel="Average"
      unit="ms"
      lowerIsBetter>
      {(run) => <Board run={run} />}
    </LevelShell>
  );
}

type Phase = 'waiting' | 'ready' | 'early' | 'between';

function Board({ run }: { run: LevelRun }) {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('waiting');
  // Bumped to arm a round, so the same phase can start a new wait.
  const [armed, setArmed] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const greenAt = useRef(0);

  useEffect(() => {
    if (phase !== 'waiting') return;
    const timer = setTimeout(() => {
      greenAt.current = performance.now();
      setPhase('ready');
    }, reactionWait());
    return () => clearTimeout(timer);
  }, [phase, armed]);

  const arm = () => {
    setArmed((n) => n + 1);
    setPhase('waiting');
  };

  // On release, as a click on simplytk.com, so app and site times compare.
  const onPress = () => {
    if (phase === 'waiting') {
      hapticWrong();
      setPhase('early');
    } else if (phase === 'ready') {
      hapticCorrect();
      const next = [...times, Math.round(performance.now() - greenAt.current)];
      setTimes(next);
      if (next.length >= REACTION_TIME.rounds) {
        run.finish({ value: averageTime(next), detail: reactionSummary(next) });
      } else {
        setPhase('between');
      }
    } else {
      arm();
    }
  };

  const background = {
    waiting: palette.danger,
    ready: palette.success,
    early: palette.warning,
    between: palette.tint,
  }[phase];

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          phase === 'waiting'
            ? 'Wait for green'
            : phase === 'ready'
              ? 'Tap!'
              : phase === 'early'
                ? 'Too soon. Tap to retry.'
                : `${times.at(-1)} ms. ${times.length} of ${REACTION_TIME.rounds}. Tap to continue`
        }
        onPress={onPress}
        style={[styles.zone, { backgroundColor: background }]}>
        {phase === 'between' ? (
          <>
            <Text style={[styles.time, { color: palette.onTint }]}>{times.at(-1)} ms</Text>
            <Text style={[styles.note, { color: palette.onTint }]}>
              {times.length} of {REACTION_TIME.rounds}. Tap to continue
            </Text>
          </>
        ) : (
          <Text style={[styles.prompt, { color: palette.onTint }]}>
            {phase === 'waiting' ? 'Wait for green' : phase === 'ready' ? 'Tap!' : 'Too soon. Tap to retry.'}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
  },
  zone: {
    minHeight: 360,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.five,
    borderRadius: Radius.card,
  },
  prompt: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  time: {
    fontSize: 56,
    fontWeight: '700',
    ...Tabular,
  },
  note: {
    marginTop: Spacing.three,
    fontSize: 15,
    opacity: 0.85,
    ...Tabular,
  },
});
