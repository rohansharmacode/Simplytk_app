import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import { PYMETRICS } from '@/lib/drills/pymetrics';
import { FACE_EMOTION_LABELS, FACE_EMOTIONS, type FaceEmotion } from '@/lib/drills/site/faces-bank';
import { FACES_TRIALS, facesReadout, scoreFaces, type FacesAnswer } from '@/lib/drills/site/pymetrics-games';

import { PYMETRICS_FACE_SOURCES } from './pymetrics-photos';
import {
  ChoiceButton,
  gameStyles,
  Prompt,
  StatusRow,
  tenthsSeconds,
  type PymetricsGameProps,
} from './pymetrics-shared';

/**
 * Faces: fourteen photographs, the same ten words under each, seven seconds alone and thirty
 * with a story. No feedback until the end. The photographs ship with the app, so no trial
 * loses time to a download.
 */
export function PymetricsFaces({ session, onDone }: PymetricsGameProps) {
  const palette = usePalette();
  const { height } = useWindowDimensions();
  const trials = session.faces;
  const [index, setIndex] = useState(0);
  const [showing, setShowing] = useState(true);
  const answers = useRef<FacesAnswer[]>([]);
  const shownAt = useRef(0);
  const trial = trials[index];
  // The story and photograph share one box that gives way on a short phone, so the ten
  // words stay put and on screen without a scroll.
  const stageHeight = Math.round(Math.max(150, Math.min(360, height - 600)));

  const settle = (chosen: FaceEmotion | null) => {
    if (!showing || !trial) return;
    answers.current.push({ chosen, ms: Date.now() - shownAt.current });
    setShowing(false);
  };

  // One clock per trial, from when the photograph is put on screen; it times out to a blank
  // answer, exactly as the real one moves on.
  const left = useCountdown({ ms: trial?.ms ?? 0, active: showing, resetKey: index, tickMs: 100 }, () => settle(null));
  useEffect(() => {
    if (showing) shownAt.current = Date.now();
  }, [showing, index]);

  const next = useEffectEvent(() => {
    if (index + 1 >= trials.length) {
      onDone(scoreFaces(trials, answers.current), facesReadout(trials, answers.current));
      return;
    }
    setIndex(index + 1);
    setShowing(true);
  });
  useEffect(() => {
    if (showing) return;
    const timer = setTimeout(next, PYMETRICS.facesGapMs);
    return () => clearTimeout(timer);
  }, [showing]);

  return (
    <View style={gameStyles.game}>
      <Prompt>What is this person feeling? Use the story too, where there is one.</Prompt>
      <View style={[styles.stage, { height: stageHeight }]}>
        {showing && trial?.story ? (
          <Text style={[styles.story, { color: palette.text }]}>{trial.story}</Text>
        ) : null}
        <View style={[styles.photo, { backgroundColor: palette.muted }]}>
          {showing && trial ? (
            <Image
              source={PYMETRICS_FACE_SOURCES[trial.photo.file]}
              resizeMode="contain"
              style={styles.image}
              accessibilityLabel="A photograph of a person's face"
              accessibilityIgnoresInvertColors
            />
          ) : null}
        </View>
      </View>
      <View style={styles.words} accessibilityLabel="Emotions">
        {FACE_EMOTIONS.map((emotion) => (
          <ChoiceButton
            key={emotion}
            onPress={() => settle(emotion)}
            disabled={!showing}
            style={styles.word}>
            <Text style={[styles.wordLabel, { color: palette.text }]} numberOfLines={1} adjustsFontSizeToFit>
              {FACE_EMOTION_LABELS[emotion]}
            </Text>
          </ChoiceButton>
        ))}
      </View>
      <StatusRow
        left={`${Math.min(index + 1, FACES_TRIALS)}/${FACES_TRIALS}`}
        clock={showing ? tenthsSeconds(left) : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    gap: Spacing.three,
  },
  story: {
    fontSize: 15,
    lineHeight: 21,
  },
  photo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: Radius.card,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  words: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  word: {
    // Two to a row, with the gap between.
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 44,
  },
  wordLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
});
