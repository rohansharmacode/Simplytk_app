import * as Haptics from 'expo-haptics';
import { forwardRef, type ElementRef } from 'react';
import { Platform, Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Press } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const ease = Easing.out(Easing.cubic);
const pressIn = { duration: Press.inMs, easing: ease, reduceMotion: ReduceMotion.System };
const pressOut = { duration: Press.outMs, easing: ease, reduceMotion: ReduceMotion.System };

const ignore = () => {};

/**
 * The light tick of a picker wheel: a filter, tab or segment changing. A haptic never stops
 * the tap it rides on, so a missing or failing module is ignored.
 */
export function hapticSelection() {
  try {
    if (Platform.OS === 'android') {
      Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick).catch(ignore);
    } else if (Platform.OS === 'ios') {
      Haptics.selectionAsync().catch(ignore);
    }
  } catch {
    // No haptics here (a test double or an old Android build).
  }
}

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Scale while held. `Press.scale` (0.97) for buttons and chips, `Press.cardScale` for large cards, 1 for none. */
  scaleTo?: number;
  /** Opacity while held: `Press.dim` for text links. */
  opacityTo?: number;
  /** A fill that fades in while held, for list rows (Settings highlights a row rather than shrinking it). */
  highlight?: string;
  /** A selection tick on press. */
  haptic?: boolean;
};

/**
 * The one press feedback in the app: eases to `scaleTo` in 120 ms and back in 180 ms, both
 * ease-out, on the UI thread. Reduce Motion skips the tween and jumps to the end state.
 */
export const PressableScale = forwardRef<ElementRef<typeof Pressable>, PressableScaleProps>(function PressableScale(
  { scaleTo = Press.scale, opacityTo = 1, highlight, haptic, style, onPressIn, onPressOut, onPress, disabled, ...rest },
  ref,
) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => {
    const p = pressed.get();
    return {
      opacity: 1 - (1 - opacityTo) * p,
      transform: [{ scale: 1 - (1 - scaleTo) * p }],
      ...(highlight ? { backgroundColor: interpolateColor(p, [0, 1], ['rgba(0,0,0,0)', highlight]) } : null),
    };
  });
  return (
    <AnimatedPressable
      ref={ref}
      {...rest}
      disabled={disabled}
      onPressIn={(event: GestureResponderEvent) => {
        pressed.set(withTiming(1, pressIn));
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        pressed.set(withTiming(0, pressOut));
        onPressOut?.(event);
      }}
      onPress={(event: GestureResponderEvent) => {
        if (haptic) hapticSelection();
        onPress?.(event);
      }}
      style={[style, animated]}
    />
  );
});
