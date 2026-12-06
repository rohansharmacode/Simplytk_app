import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useCallback, useContext, useRef, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, type ScrollViewInstance, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * The scrolling page of a practice screen, laid out as `Screen` lays out a pushed screen
 * (the root scroll view the large title follows), with one addition: it can bring a card
 * back into view, so "Next question" under a long worked solution shows the next stem
 * from its top.
 */
export function usePracticeScroll() {
  const scroll = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const anchor = useRef(0);
  const headerHeight = useContext(HeaderHeightContext) ?? 0;

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  }, []);

  const onAnchorLayout = useCallback((event: LayoutChangeEvent) => {
    anchor.current = event.nativeEvent.layout.y;
  }, []);

  /** Scrolls up to the anchored card, if its top has gone above the bar. */
  const revealAnchor = useCallback(() => {
    // iOS insets the content under the see-through bar; Android's bar sits above the page.
    const target = anchor.current - (Platform.OS === 'ios' ? headerHeight : 0) - Spacing.two;
    if (offset.current > target) scroll.current?.scrollTo({ y: Math.max(0, target), animated: false });
  }, [headerHeight]);

  /** Back to the top, for a new screen's worth of content (a marked set). */
  const toTop = useCallback(() => {
    scroll.current?.scrollTo({ y: Platform.OS === 'ios' ? -headerHeight : 0, animated: false });
  }, [headerHeight]);

  return { scroll, onScroll, onAnchorLayout, revealAnchor, toTop };
}

export function PracticeScroll({
  children,
  scrollRef,
  onScroll,
}: {
  children: ReactNode;
  scrollRef: React.RefObject<ScrollViewInstance | null>;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
}) {
  const palette = usePalette();
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      onScroll={onScroll}
      scrollEventThrottle={32}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Platform.OS === 'web' ? 112 : Spacing.six,
    gap: Spacing.five,
  },
});
