import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { lengthsFeedback, lengthsReadout, PYMETRICS } from '@/lib/drills/pymetrics';
import { LENGTHS_TRIALS, type LengthKind } from '@/lib/drills/site/pymetrics-games';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { ChoiceButton, Feedback, gameStyles, Meta, Prompt, type PymetricsGameProps } from './pymetrics-shared';

/** The reference bar's share of the track; a trial's bar is its scale times this. */
const REFERENCE_SHARE = 0.6;

/** Lengths: long or short, learnt from the feedback after each of forty bars. */
export function PymetricsLengths({ session, onDone }: PymetricsGameProps) {
  const palette = usePalette();
  const trials = session.lengths;
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; right: boolean } | null>(null);
  const [correct, setCorrect] = useState(0);
  const results = useRef<boolean[]>([]);
  const trial = trials[index];

  const answer = (kind: LengthKind) => {
    if (feedback || !trial) return;
    const right = trial.kind === kind;
    results.current.push(right);
    if (right) {
      setCorrect(correct + 1);
      hapticCorrect();
    } else {
      hapticWrong();
    }
    setFeedback({ text: lengthsFeedback(trial, right), right });
  };

  const next = useEffectEvent(() => {
    if (index + 1 >= trials.length) {
      onDone(correct, lengthsReadout(results.current));
      return;
    }
    setFeedback(null);
    setIndex(index + 1);
  });
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(next, PYMETRICS.feedbackMs);
    return () => clearTimeout(timer);
  }, [feedback]);

  return (
    <View style={gameStyles.game}>
      <Prompt>Long or short? Learn the reference from the feedback.</Prompt>
      <View style={styles.stage}>
        <View style={styles.track}>
          {trial ? (
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel="A horizontal bar"
              style={[
                styles.bar,
                { width: `${trial.scale * REFERENCE_SHARE * 100}%`, backgroundColor: palette.tint },
              ]}
            />
          ) : null}
        </View>
      </View>
      <View style={gameStyles.row}>
        {(['short', 'long'] as const).map((kind) => (
          <ChoiceButton
            key={kind}
            onPress={() => answer(kind)}
            label={kind === 'short' ? 'Short' : 'Long'}
            style={[gameStyles.flex, styles.answer]}>
            <Text style={[gameStyles.choiceTitle, { color: palette.text }]}>
              {kind === 'short' ? 'Short' : 'Long'}
            </Text>
          </ChoiceButton>
        ))}
      </View>
      <Feedback
        center
        text={feedback?.text ?? null}
        color={feedback ? (feedback.right ? palette.success : palette.danger) : undefined}
      />
      <Meta>
        {Math.min(index + 1, LENGTHS_TRIALS)}/{LENGTHS_TRIALS} · {correct} right
      </Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
  },
  track: {
    width: '100%',
    maxWidth: 320,
  },
  bar: {
    alignSelf: 'center',
    height: 16,
    borderRadius: Radius.pill,
  },
  answer: {
    height: 64,
  },
});
