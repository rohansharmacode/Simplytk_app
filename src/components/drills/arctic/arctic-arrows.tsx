import { SymbolView } from 'expo-symbols';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  EMPTY_ARROW_TALLY,
  arrowsNoticeShown,
  arrowsReadout,
  pacedDueAt,
  tallyArrow,
} from '@/lib/drills/arctic-shores-style-tasks';
import {
  ARROWS_COUNT,
  ARROWS_INTERVAL_MS,
  oppositeSide,
  scoreCorrectMinusWrong,
  type Side,
} from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Pad, TaskPrompt, TaskStatus, kitStyles, useTaskEnd, type ArcticTaskProps } from './arctic-kit';

const ICONS = {
  left: { ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' },
  right: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
} as const;

/**
 * A flanker task with a reversal rule: an arrow every 900ms whether answered or not, each
 * due on the clock from the start, so a slow frame never pushes the rest back.
 */
export function ArrowsTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const arrows = session.arrows;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<'none' | 'hit' | 'miss'>('none');
  const startedAt = useRef(0);
  const shownRef = useRef(0);
  const answeredRef = useRef(false);
  const tally = useRef(EMPTY_ARROW_TALLY);

  const next = useEffectEvent((at: number) => {
    if (!answeredRef.current) tally.current = tallyArrow(tally.current, arrows[at], false);
    if (at + 1 >= arrows.length) {
      const counts = tally.current;
      end(scoreCorrectMinusWrong(counts.correct, counts.wrong, ARROWS_COUNT), arrowsReadout(counts));
      return;
    }
    shownRef.current = at + 1;
    answeredRef.current = false;
    setFlash('none');
    setIndex(at + 1);
  });

  useEffect(() => {
    if (startedAt.current === 0) startedAt.current = Date.now();
    const due = pacedDueAt(startedAt.current, index, ARROWS_INTERVAL_MS);
    const timer = setTimeout(() => next(index), Math.max(0, due - Date.now()));
    return () => clearTimeout(timer);
  }, [index]);

  const answer = (side: Side) => {
    if (answeredRef.current || isEnded()) return;
    answeredRef.current = true;
    const trial = arrows[shownRef.current];
    const right = side === trial.answer;
    tally.current = tallyArrow(tally.current, trial, right);
    if (right) hapticCorrect();
    else hapticWrong();
    setFlash(right ? 'hit' : 'miss');
  };

  const trial = arrows[Math.min(index, arrows.length - 1)];
  const flanker: Side = trial.congruent ? trial.centre : oppositeSide(trial.centre);
  const ink = trial.red ? palette.danger : palette.text;
  const row: Side[] = [flanker, flanker, trial.centre, flanker, flanker];
  const panel = flash === 'hit' ? palette.successSoft : flash === 'miss' ? palette.dangerSoft : palette.muted;

  return (
    <View style={styles.container}>
      <TaskPrompt>Which way does the middle arrow point?</TaskPrompt>
      <Text style={[styles.notice, { color: palette.danger }]} accessibilityLiveRegion="polite">
        {arrowsNoticeShown(index) ? 'New rule: a red arrow means answer the opposite direction.' : ''}
      </Text>
      <View
        style={[styles.arrows, { backgroundColor: panel }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Arrow ${Math.min(index + 1, ARROWS_COUNT)}: the middle arrow points ${trial.centre}, the others point ${flanker}, ${trial.red ? 'red' : 'black'}`}>
        {row.map((side, i) => (
          <SymbolView key={i} name={ICONS[side]} tintColor={ink} size={i === 2 ? 44 : 40} weight="bold" />
        ))}
      </View>
      <View style={kitStyles.row}>
        {(['left', 'right'] as const).map((side) => (
          <Pad
            key={side}
            label={side === 'left' ? 'Left' : 'Right'}
            onTap={() => answer(side)}
            disabled={ended}
            style={[kitStyles.flex, styles.button]}>
            <SymbolView name={ICONS[side]} tintColor={palette.text} size={28} weight="bold" />
          </Pad>
        ))}
      </View>
      <TaskStatus>
        Arrow {Math.min(index + 1, ARROWS_COUNT)} of {ARROWS_COUNT}
        {trial.red ? ' · red' : ''}
      </TaskStatus>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  notice: {
    minHeight: 20,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  arrows: {
    height: 144,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.card,
  },
  button: {
    height: 88,
  },
});
