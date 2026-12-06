import { createContext, useContext } from 'react';
import type { NativeGesture } from 'react-native-gesture-handler';

/**
 * The page's scroll as a gesture, inside a `GestureScrollView`, so a drag on the page can hold
 * the scroll back natively (`block`) instead of turning it off from JavaScript a frame late.
 */
export const ScrollGestureContext = createContext<NativeGesture | null>(null);

/** The enclosing scroll's gesture, or null outside a `GestureScrollView` (or before it is ready). */
export function useScrollGesture() {
  return useContext(ScrollGestureContext);
}
