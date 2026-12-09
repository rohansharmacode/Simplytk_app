import { useState, type ComponentProps, type ReactNode } from 'react';
import { Animated } from 'react-native';
import { ScrollView, type NativeGesture } from 'react-native-gesture-handler';

import { ScrollGestureContext } from '@/components/scroll-gesture';

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

/**
 * A `Screen`'s scroll view through Gesture Handler, for a page whose drags must hold the scroll
 * back: it shares its gesture with them through `useScrollGesture`.
 */
export function GestureScrollView({ children, ...props }: ComponentProps<typeof Animated.ScrollView>) {
  const [gesture, setGesture] = useState<NativeGesture | null>(null);
  return (
    <AnimatedScrollView {...props} onGestureUpdate_CAN_CAUSE_INFINITE_RERENDER={setGesture}>
      <ScrollGestureContext.Provider value={gesture}>{children as ReactNode}</ScrollGestureContext.Provider>
    </AnimatedScrollView>
  );
}
