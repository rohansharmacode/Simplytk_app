import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import {
  BALLOON_HEX,
  BALLOON_INK,
  BALLOON_MAX_DIAMETER,
  balloonDiameter,
  balloonReadout,
} from '@/lib/drills/arctic-shores-style-tasks';
import {
  BALLOON_COUNT,
  BALLOON_PENCE_PER_PUMP,
  BALLOON_SECONDS,
  scoreBalloon,
  type BalloonColour,
} from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { Pad, TaskMessage, TaskPrompt, TaskStatus, kitStyles, useTaskEnd, type ArcticTaskProps } from './arctic-kit';

const GROW = { duration: 120, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System };

/** The balloon, scaled rather than resized so it grows on the UI thread. */
function BalloonArt({ colour, pumps, atStake }: { colour: BalloonColour; pumps: number; atStake: number }) {
  const scale = useSharedValue(balloonDiameter(pumps) / BALLOON_MAX_DIAMETER);
  useEffect(() => {
    scale.set(withTiming(balloonDiameter(pumps) / BALLOON_MAX_DIAMETER, GROW));
  }, [pumps, scale]);
  const grown = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <View
      style={styles.stage}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${colour} balloon, pumped ${pumps} times, ${atStake}p at stake`}>
      <Animated.View style={[styles.balloon, { backgroundColor: BALLOON_HEX[colour] }, grown]} />
      <Text style={[styles.colour, { color: BALLOON_INK }]}>{colour.toUpperCase()}</Text>
    </View>
  );
}

export function BalloonTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const { balloons, ranges } = session.balloon;
  const { ended, end, isEnded } = useTaskEnd(onDone);
  const [index, setIndex] = useState(0);
  const [pumps, setPumps] = useState(0);
  const [banked, setBanked] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const indexRef = useRef(0);
  const pumpsRef = useRef(0);
  const bankedRef = useRef(0);
  const burstsRef = useRef(0);
  const pumpsByColour = useRef<Record<BalloonColour, number[]>>({ red: [], blue: [], green: [] });

  const finish = () => {
    end(
      scoreBalloon(bankedRef.current),
      balloonReadout(bankedRef.current, burstsRef.current, ranges, pumpsByColour.current),
    );
  };
  const secondsLeft = Math.ceil(useCountdown({ ms: BALLOON_SECONDS * 1000, resetKey: 'balloon', active: !ended, stepMs: 1000 }, finish) / 1000);

  const advance = () => {
    pumpsRef.current = 0;
    setPumps(0);
    if (indexRef.current + 1 >= balloons.length) {
      finish();
      return;
    }
    indexRef.current += 1;
    setIndex(indexRef.current);
  };

  const pump = () => {
    if (isEnded()) return;
    const balloon = balloons[indexRef.current];
    const next = pumpsRef.current + 1;
    if (next >= balloon.burstAt) {
      burstsRef.current += 1;
      pumpsByColour.current[balloon.colour].push(next);
      hapticWrong();
      setMessage(`Burst on pump ${next}. The ${balloon.colour} balloon's ${(next - 1) * BALLOON_PENCE_PER_PUMP}p is lost.`);
      advance();
      return;
    }
    pumpsRef.current = next;
    setPumps(next);
    setMessage(null);
  };

  const bank = () => {
    if (isEnded()) return;
    if (pumpsRef.current === 0) {
      setMessage('Pump at least once before banking.');
      return;
    }
    const balloon = balloons[indexRef.current];
    const pence = pumpsRef.current * BALLOON_PENCE_PER_PUMP;
    pumpsByColour.current[balloon.colour].push(pumpsRef.current);
    bankedRef.current += pence;
    setBanked(bankedRef.current);
    hapticCorrect();
    setMessage(`Banked ${pence}p.`);
    advance();
  };

  const balloon = balloons[Math.min(index, balloons.length - 1)];
  const atStake = pumps * BALLOON_PENCE_PER_PUMP;
  return (
    <View style={styles.container}>
      <TaskPrompt>{BALLOON_PENCE_PER_PUMP}p a pump. Bank before it bursts.</TaskPrompt>
      <BalloonArt key={index} colour={balloon.colour} pumps={pumps} atStake={atStake} />
      <View style={kitStyles.row}>
        <Pad label="Pump" onTap={pump} disabled={ended} style={kitStyles.flex}>
          <Text style={[kitStyles.padLabel, { color: palette.text }]}>Pump</Text>
        </Pad>
        <Pad label={`Bank ${atStake}p`} onTap={bank} disabled={ended} style={kitStyles.flex}>
          <Text style={[kitStyles.padLabel, { color: palette.text }]}>Bank {atStake}p</Text>
        </Pad>
      </View>
      <TaskStatus seconds={secondsLeft}>
        Balloon {Math.min(index + 1, BALLOON_COUNT)} of {BALLOON_COUNT} · {pumps} pumps · banked {banked}p
      </TaskStatus>
      <TaskMessage>{message}</TaskMessage>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  stage: {
    height: 224,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balloon: {
    position: 'absolute',
    width: BALLOON_MAX_DIAMETER,
    height: BALLOON_MAX_DIAMETER,
    borderRadius: BALLOON_MAX_DIAMETER / 2,
  },
  colour: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
});
