import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { PREDICTION_PHASE_SIZES, predictionReadout } from '@/lib/drills/arctic-shores-style-tasks';
import { PREDICTION_DOORS, PREDICTION_TRIALS, predictionPhase, scorePrediction } from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Pad, TaskPrompt, TaskStatus, kitStyles, useTaskEnd, useTimeouts, type ArcticTaskProps } from './arctic-kit';

/** Three doors, one paying far more often, and which one silently changes twice. */
export function PredictionTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const trials = session.prediction.trials;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [index, setIndex] = useState(0);
  const [hits, setHits] = useState(0);
  const [feedback, setFeedback] = useState<{ door: number; paid: boolean } | null>(null);
  const indexRef = useRef(0);
  const hitsRef = useRef(0);
  const bestPicks = useRef<number[]>(PREDICTION_PHASE_SIZES.map(() => 0));
  const lockedRef = useRef(false);

  const choose = (door: number) => {
    const at = indexRef.current;
    if (lockedRef.current || isEnded() || at >= trials.length) return;
    lockedRef.current = true;
    const trial = trials[at];
    const paid = trial.pays[door];
    if (paid) {
      hitsRef.current += 1;
      setHits(hitsRef.current);
      hapticCorrect();
    } else {
      hapticWrong();
    }
    if (door === trial.best) bestPicks.current[predictionPhase(at + 1)] += 1;
    setFeedback({ door, paid });
    schedule(() => {
      lockedRef.current = false;
      setFeedback(null);
      if (at + 1 >= trials.length) {
        end(scorePrediction(hitsRef.current), predictionReadout(hitsRef.current, bestPicks.current));
        return;
      }
      indexRef.current = at + 1;
      setIndex(at + 1);
    }, 550);
  };

  return (
    <View style={styles.container}>
      <TaskPrompt>One door pays more often, and it changes. Pick a door.</TaskPrompt>
      <View style={kitStyles.row}>
        {Array.from({ length: PREDICTION_DOORS }, (_, door) => {
          const shown = feedback?.door === door;
          const tone = shown ? (feedback.paid ? palette.successSoft : palette.dangerSoft) : undefined;
          return (
            <Pad
              key={door}
              label={`Door ${door + 1}`}
              onTap={() => choose(door)}
              instant={false}
              disabled={ended}
              tone={tone}
              style={[kitStyles.flex, styles.door]}>
              <Text style={[styles.doorLabel, { color: palette.text }]}>Door {door + 1}</Text>
              <Text style={[styles.result, { color: palette.textSecondary }]}>
                {shown ? (feedback.paid ? 'paid' : 'nothing') : ' '}
              </Text>
            </Pad>
          );
        })}
      </View>
      <View accessibilityLiveRegion="polite">
        <TaskStatus>
          Trial {Math.min(index + 1, PREDICTION_TRIALS)} of {PREDICTION_TRIALS} · {hits} paid
          {feedback ? ` · door ${feedback.door + 1} ${feedback.paid ? 'paid' : 'paid nothing'}` : ''}
        </TaskStatus>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  door: {
    height: 128,
    borderRadius: Radius.card,
  },
  doorLabel: {
    fontSize: 18,
    fontWeight: '600',
  },
  result: {
    marginTop: Spacing.one,
    fontSize: 13,
  },
});
