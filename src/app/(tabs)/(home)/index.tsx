import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AccountButton } from '@/components/avatar';
import { GestureScrollView } from '@/components/gesture-scroll-view';
import { EditGrid } from '@/components/home-widgets/edit-grid';
import { HomeWidget, type HomeData } from '@/components/home-widgets/widgets';
import { LaunchPassCard } from '@/components/launch-pass-card';
import { Button, Empty, GlassButton, Screen, Title, useLargeText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { refreshDaily, useDaily } from '@/lib/daily/store';
import {
  defaultLayout,
  gridColumns,
  moveWidget,
  packRows,
  removeWidget,
  resizeWidget,
  visibleItems,
  type WidgetSize,
} from '@/lib/home-widgets/layout';
import { editLayout, finishEditing, startEditing, useHomeLayout } from '@/lib/home-widgets/store';
import { ensureLaunchPass, useLaunchPass } from '@/lib/launch-pass/store';
import { markOnboardingOffered, shouldOfferOnboarding } from '@/lib/onboarding/store';
import { refreshProfileSometimes, useProfile } from '@/lib/profile-store';
import { useSession } from '@/lib/session';
import { hideSplash } from '@/lib/splash';
import { loadStars, useStars } from '@/lib/stars';
import { daysLeft, upcomingStarred } from '@/lib/tracker/openings';

/** Between cards side by side, as in the edit grid. */
const GAP = Spacing.three;

function greeting(now: Date) {
  const hour = Number(now.toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }));
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function today(now: Date) {
  return now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

// The screen reader's moves and the drag both work on the order Home shows; map them back to
// the saved one, which can hold a card this platform hides.
function moveShown(from: number, to: number) {
  editLayout((layout) => {
    const shown = visibleItems(layout, Platform.OS);
    if (from < 0 || from >= shown.length || to < 0 || to >= shown.length) return layout;
    const indexOf = (index: number) => layout.items.findIndex((item) => item.id === shown[index].id);
    return moveWidget(layout, indexOf(from), indexOf(to));
  });
}

function removeCard(id: string) {
  editLayout((layout) => removeWidget(layout, id));
}

function resizeCard(id: string, size: WidgetSize) {
  editLayout((layout) => resizeWidget(layout, id, size));
}

function confirmReset() {
  Alert.alert('Reset Home?', 'Home goes back to the cards it started with.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Reset', style: 'destructive', onPress: () => editLayout(() => defaultLayout()) },
  ]);
}

/**
 * Home: the student's own cards, in their order. By default today's challenge on the app's one
 * blue card with the numbers that matter under it, then what needs doing (starred openings about
 * to close, a streak at risk), the week at a glance, and the starred openings. "Edit Home"
 * reorders, resizes, adds and removes cards, and any feature in More can be one.
 */
export default function HomeScreen() {
  const session = useSession();
  const profile = useProfile();
  const stars = useStars();
  const daily = useDaily();
  const { saved, draft } = useHomeLayout();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  // Each return to Home: the live cards reload what is more than a minute old.
  const [focusKey, setFocusKey] = useState(0);
  const [dragging, setDragging] = useState(false);
  // Side by side, small cards cut off their numbers and notes at a large text size.
  const largeText = useLargeText();
  // Four columns on a wide window (an iPad in full screen), two on a phone or in a narrow split.
  const columns = gridColumns(useWindowDimensions().width);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void refreshDaily();
      // A picture or name changed on the website shows here too.
      refreshProfileSometimes();
      setFocusKey((key) => key + 1);
    }, []),
  );

  // A new account on this phone answers a few questions first, once, and gets a Home built
  // from them (src/app/welcome.tsx). Skipping keeps this one.
  const userId = session?.user.id ?? null;
  const launchPass = useLaunchPass(userId);
  // The launch week: the first 100 accounts on the app get one, claimed here once signed in.
  useFocusEffect(
    useCallback(() => {
      void ensureLaunchPass(userId);
    }, [userId]),
  );
  useFocusEffect(
    useCallback(() => {
      if (!shouldOfferOnboarding(userId)) return;
      markOnboardingOffered(userId);
      router.push('/welcome');
    }, [userId]),
  );

  async function refresh() {
    setRefreshing(true);
    setRefreshKey((key) => key + 1);
    await Promise.all([refreshDaily(), loadStars()]);
    setRefreshing(false);
  }

  const now = new Date();
  const upcoming = useMemo(() => upcomingStarred(stars.list ?? [], new Date()), [stars.list]);
  const name = profile.displayName?.split(' ')[0];

  if (draft) {
    const editItems = visibleItems(draft, Platform.OS);
    return (
      <Screen scrollEnabled={!dragging} scrollView={GestureScrollView}>
        <Title
          title="Edit Home"
          subtitle="Hold a card and drag it to move it. Choose the cards Home shows."
          actions={<GlassButton icon={{ ios: 'checkmark', android: 'check' }} label="Done" onPress={finishEditing} />}
        />
        {editItems.length === 0 ? (
          <Empty title="Home is empty" body="Add a card for anything you use often." />
        ) : (
          <EditGrid items={editItems} columns={columns} onMove={moveShown} onRemove={removeCard} onResize={resizeCard} onDragging={setDragging} />
        )}
        <View style={styles.editActions}>
          <Button label="Add widget" onPress={() => router.push('/home-widgets')} />
          <Button variant="secondary" label="Reset to default" onPress={confirmReset} />
        </View>
      </Screen>
    );
  }

  const closingSoon = upcoming.filter((o) => {
    if (!o.deadline) return false;
    const left = daysLeft(o.deadline, now);
    return left >= 0 && left <= 7;
  });
  const data: HomeData = {
    now,
    daily,
    starredLoaded: stars.list !== null,
    upcoming,
    closingSoon,
    streakAtRisk: !!daily.streak?.atRisk && !daily.daily?.result,
    refreshKey,
    focusKey,
    userId,
    onEdit: startEditing,
  };
  const items = visibleItems(saved, Platform.OS);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title
        title="Today"
        subtitle={`${today(now)}. ${name ? `${greeting(now)}, ${name}.` : `${greeting(now)}.`}`}
        actions={
          <>
            <GlassButton
              icon={{ ios: 'magnifyingglass', android: 'search' }}
              label="Search openings"
              onPress={() => router.navigate(`/tracker?search=${Date.now()}`)}
            />
            <GlassButton icon={{ ios: 'slider.horizontal.3', android: 'tune' }} label="Edit Home" onPress={startEditing} />
            <AccountButton onPress={() => router.push('/account')} />
          </>
        }
      />

      <LaunchPassCard pass={launchPass} now={now} />

      {items.length === 0 ? (
        <Empty
          title="Home is empty"
          body="Choose the cards you want here: today’s challenge, your deadlines, or any tool from More."
          action={<Button variant="secondary" label="Edit Home" onPress={startEditing} />}
        />
      ) : (
        packRows(items, columns).map((row) => {
          const first = items[row[0]];
          const span = (index: number) => (items[index].size === 'large' ? 2 : 1);
          const used = row.reduce((sum, index) => sum + span(index), 0);
          // Each card is `span` columns and the gaps between them wide, as in the edit grid.
          const width = (n: number) => ({ flexGrow: n, flexShrink: 1, flexBasis: (n - 1) * GAP });
          // A card that fills its row alone (a large one on a phone) needs no row around it.
          if (row.length === 1 && used === columns) return <HomeWidget key={first.id} id={first.id} size={first.size} data={data} />;
          // At a large text size each card takes the full width: side by side they cut off their numbers.
          if (largeText) {
            return row.map((index) => <HomeWidget key={items[index].id} id={items[index].id} size={items[index].size} data={data} />);
          }
          return (
            <View key={row.map((index) => items[index].id).join('+')} style={styles.row}>
              {row.map((index) => (
                // On a wide window a cell also clips what scrolls sideways (Starred), so its next
                // card peeks at the cell's edge instead of running into the gap.
                <View key={items[index].id} style={[styles.cell, width(span(index)), columns > 2 && styles.clip]}>
                  <HomeWidget id={items[index].id} size={items[index].size} data={data} />
                </View>
              ))}
              {used < columns ? <View style={[styles.cell, width(columns - used)]} /> : null}
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: GAP,
  },
  cell: {
    minWidth: 0,
  },
  clip: {
    overflow: 'hidden',
  },
  editActions: {
    gap: Spacing.three,
  },
});
