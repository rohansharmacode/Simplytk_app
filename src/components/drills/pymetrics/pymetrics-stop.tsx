import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { stopReadout } from '@/lib/drills/pymetrics';
import { scoreStop, STOP_SHOW_MS, STOP_TRIALS } from '@/lib/drills/site/pymetrics-games';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { GAME_COLOURS, gameStyles, Meta, Prompt, TapPad, type PymetricsGameProps } from './pymetrics-shared';

/** Stop: a go/no-go. Tap on red, hold back on green, sixty circles. */
export function PymetricsStop({ session, onDone }: PymetricsGameProps) {
  const palette = usePalette();
  const trials = session.stop;
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [flash, setFlash] = useState<'none' | 'hit' | 'miss'>('none');
  const responded = useRef<boolean[]>(trials.map(() => false));
  /** The most recent circle, which a tap counts for until the next appears. */
  const current = useRef(-1);
  const onset = useRef(0);
  const reactions = useRef<number[]>([]);
  const trial = trials[Math.min(index, trials.length - 1)];

  const show = useEffectEvent(() => {
    current.current = index;
    onset.current = Date.now();
    setFlash('none');
    setVisible(true);
  });

  const hide = useEffectEvent(() => {
    setVisible(false);
    if (index + 1 >= trials.length) {
      onDone(
        scoreStop(trials, responded.current),
        stopReadout(trials, responded.current, reactions.current),
      );
      return;
    }
    setIndex(index + 1);
  });

  // A jittered blank, then the circle for its fixed time, then the next.
  useEffect(() => {
    if (index >= trials.length) return;
    const timer = visible ? setTimeout(hide, STOP_SHOW_MS) : setTimeout(show, trials[index].gapMs);
    return () => clearTimeout(timer);
  }, [index, visible, trials]);

  const respond = () => {
    const at = current.current;
    if (at < 0 || at >= trials.length || responded.current[at]) return;
    responded.current[at] = true;
    if (trials[at].red) {
      reactions.current.push(Date.now() - onset.current);
      hapticCorrect();
    } else {
      hapticWrong();
    }
    setFlash(trials[at].red ? 'hit' : 'miss');
  };

  return (
    <View style={gameStyles.game}>
      <Prompt>Tap on red. Do nothing on green.</Prompt>
      <TapPad onTap={respond} label={visible ? (trial.red ? 'Red' : 'Green') : 'Wait'} tone={flash === 'none' ? 'idle' : flash}>
        {visible ? (
          <View style={[styles.circle, { backgroundColor: trial.red ? GAME_COLOURS.red : GAME_COLOURS.green }]}>
            <Text style={[styles.circleText, { color: GAME_COLOURS.onColour }]}>{trial.red ? 'Red' : 'Green'}</Text>
          </View>
        ) : (
          <Text style={[styles.blank, { color: palette.textSecondary }]}>·</Text>
        )}
      </TapPad>
      <Meta>
        {Math.min(index + 1, STOP_TRIALS)}/{STOP_TRIALS}
      </Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  circleText: {
    fontSize: 16,
    fontWeight: '600',
  },
  blank: {
    fontSize: 24,
  },
});
