import { NativeTabs } from 'expo-router/native-tabs';

import { usePalette } from '@/hooks/use-palette';

/**
 * The app's five native tabs, the website's own destinations: Home, Tracker, Community,
 * Progress and More. The site has six; Explore's tools and Account live under More here,
 * because a tab bar holds five at most. The daily challenge and the leaderboards open
 * from Home and Progress.
 *
 * This is the system tab bar, so on iOS 26 it is Liquid Glass and shrinks while you
 * scroll down, as in Music and the App Store. The colours below only apply on iOS 18 and
 * earlier and on Android.
 */
export default function TabsLayout() {
  const palette = usePalette();

  return (
    <NativeTabs
      backgroundColor={palette.surface}
      tintColor={palette.tint}
      indicatorColor={palette.tintSoft}
      iconColor={{ default: palette.textSecondary, selected: palette.tint }}
      labelStyle={{
        default: { color: palette.textSecondary },
        selected: { color: palette.tint },
      }}
      minimizeBehavior="onScrollDown"
      disableTransparentOnScrollEdge>
      <NativeTabs.Trigger name="(home)" contentStyle={{ backgroundColor: palette.background }}>
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="tracker" contentStyle={{ backgroundColor: palette.background }}>
        <NativeTabs.Trigger.Label>Tracker</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'star', selected: 'star.fill' }} md="star" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="community" contentStyle={{ backgroundColor: palette.background }}>
        <NativeTabs.Trigger.Label>Community</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'bubble.left.and.bubble.right', selected: 'bubble.left.and.bubble.right.fill' }}
          md="forum"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="progress" contentStyle={{ backgroundColor: palette.background }}>
        <NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'trophy', selected: 'trophy.fill' }} md="emoji_events" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="more" contentStyle={{ backgroundColor: palette.background }}>
        <NativeTabs.Trigger.Label>More</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="line.3.horizontal" md="menu" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
