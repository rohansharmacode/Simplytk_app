import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { Platform } from 'react-native';

/**
 * How far a screen that isn't a scroll view must start below the top, so it isn't under the
 * navigation bar. iOS draws the bar over the screen (header-options.ts); Android's sits above it.
 */
export function useHeaderInset(): number {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  return Platform.OS === 'ios' ? headerHeight : 0;
}
