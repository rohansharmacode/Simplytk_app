import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/text';
import { Moment } from '@/constants/theme';
import { canCountUp, COUNT_UP_MS, countUpAt } from '@/lib/count-up';

/**
 * The game layer's small moments, shared so they feel the same everywhere: a pop when a star
 * or like turns on, a result's number counting up, a badge settling in. Each is under 300 ms,
 * ease-out, on the UI thread where it can be; Reduce Motion shows the end state at once.
 */

const ease = Easing.out(Easing.cubic);

/**
 * Pops its child to 1.2 and back (260 ms) each time `pulse` changes: a star or a like landing.
 * The caller bumps `pulse` from the press that turns the toggle on, never from data arriving,
 * so a list of starred cards stays still while the stars load.
 */
export function Pop({ pulse, children, style }: { pulse: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const scale = useSharedValue(1);
  const was = useRef(pulse);
  useEffect(() => {
    if (pulse !== was.current) {
      scale.set(
        withSequence(
          withTiming(Moment.popScale, { duration: Moment.popUpMs, easing: ease, reduceMotion: ReduceMotion.System }),
          withTiming(1, { duration: Moment.popDownMs, easing: ease, reduceMotion: ReduceMotion.System }),
        ),
      );
    }
    was.current = pulse;
  }, [pulse, scale]);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** The number to show while `value` counts up from 0; the value itself once done or under Reduce Motion. */
export function useCountUp(value: number | string): number | string {
  const reduce = useReducedMotion();
  const animate = !reduce && canCountUp(value);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!animate) return;
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      setShown(countUpAt(value, elapsed));
      if (elapsed < COUNT_UP_MS) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, value]);
  return animate ? shown : value;
}

/**
 * A result's big number, counting up as it lands. The real value keeps its place (sized,
 * labelled for the screen reader) under a copy that counts, so nothing shifts and a screen
 * reader only ever hears the final score.
 */
export function CountUpText({
  value,
  style,
  accessibilityLabel,
}: {
  value: number | string;
  style: StyleProp<TextStyle>;
  accessibilityLabel: string;
}) {
  const shown = useCountUp(value);
  const counting = shown !== value;
  return (
    <View>
      <Text style={[style, counting && styles.hidden]} accessibilityLabel={accessibilityLabel}>
        {value}
      </Text>
      {counting ? (
        <Text
          style={[style, styles.counter]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          {shown}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Settles its child in after a result's count: fades up from 0.9 (220 ms, 160 ms in). For the
 * "New personal best" badge and the Daily Challenge's marks.
 */
export function SettleIn({ children, delay = Moment.badgeDelayMs, style }: { children?: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withDelay(delay, withTiming(1, { duration: Moment.badgeMs, easing: ease, reduceMotion: ReduceMotion.System }), ReduceMotion.System));
  }, [delay, progress]);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: 0.9 + 0.1 * progress.get() }],
  }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  hidden: {
    opacity: 0,
  },
  counter: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    textAlign: 'right',
  },
});
