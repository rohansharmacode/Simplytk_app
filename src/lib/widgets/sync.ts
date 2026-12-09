import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useDaily } from '@/lib/daily/store';
import { useStars } from '@/lib/stars';

import {
  deadlineTimeline,
  leagueProps,
  SIGNED_OUT_DEADLINE,
  SIGNED_OUT_LEAGUE,
  SIGNED_OUT_STREAK,
  streakTimeline,
} from './snapshot';

type Entry = { date: Date; props: object };
type NativeWidget = { updateTimeline(entries: Entry[]): void };
type Widgets = { NextDeadline: NativeWidget; Streak: NativeWidget; League: NativeWidget };

let widgets: Widgets | null | undefined;

/**
 * The widgets, or null where there are none: Android and web, Expo Go and any build made
 * before expo-widgets was added. `createWidget` needs the native module, so the widget
 * files are only loaded once it is known to be there.
 */
function loadWidgets(): Widgets | null {
  if (widgets !== undefined) return widgets;
  widgets = null;
  if (Platform.OS !== 'ios') return widgets;
  try {
    if (!requireOptionalNativeModule('ExpoWidgets')) return widgets;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    widgets = require('@/widgets') as Widgets;
  } catch {
    widgets = null;
  }
  return widgets;
}

const written = new Map<keyof Widgets, string>();

/** Writes a widget's timeline when what it shows has changed. A failure never reaches the app. */
function write(name: keyof Widgets, entries: Entry[]) {
  const target = loadWidgets()?.[name];
  if (!target) return;
  const key = JSON.stringify(entries.map((entry) => entry.props));
  if (written.get(name) === key) return;
  try {
    target.updateTimeline(entries);
    written.set(name, key);
  } catch {
    // The widget keeps what it showed last.
  }
}

/**
 * Keeps the home screen widgets in step with the app: the starred openings, the streak and
 * the league, written whenever they load. Signed out, the widgets stop showing the last
 * student's data. `userId` is undefined while the stored session is still being read.
 */
export function useWidgetSync(userId: string | null | undefined) {
  const { list } = useStars();
  const { streak, league } = useDaily();

  useEffect(() => {
    if (userId === undefined) return;
    const now = new Date();
    if (userId === null) {
      write('NextDeadline', [{ date: now, props: SIGNED_OUT_DEADLINE }]);
      write('Streak', [{ date: now, props: SIGNED_OUT_STREAK }]);
      write('League', [{ date: now, props: SIGNED_OUT_LEAGUE }]);
      return;
    }
    if (list) write('NextDeadline', deadlineTimeline(list, now));
    if (streak) write('Streak', streakTimeline(streak, now));
    if (league) write('League', [{ date: now, props: leagueProps(league) }]);
  }, [userId, list, streak, league]);
}
