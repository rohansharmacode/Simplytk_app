import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ToggleRow } from '@/components/community';
import { LOAD_ERROR_BODY, REFRESH_ERROR_TEXT } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Hero, HeroStats, Kicker, Loading, onHero, Row, Screen, Segmented, Title, type Icon } from '@/components/ui';
import { Spacing, type Tone } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { formatDay, ROUND_STATUS_LABELS } from '@/lib/dashboard/application-rounds';
import {
  badgeText,
  BUCKET_LABELS,
  buildDeadlines,
  filterDeadlines,
  groupDeadlines,
  urgency,
  type DeadlineFilter,
  type DeadlineItem,
  type UrgencyTone,
} from '@/lib/dashboard/deadlines';
import { fetchTrackerRows, markRoundDone } from '@/lib/dashboard/queries';
import { hapticFinished } from '@/lib/haptics';
import { openOutside } from '@/lib/open';
import { hideSplash } from '@/lib/splash';

const FILTERS: [DeadlineFilter, string][] = [
  ['all', 'All'],
  ['deadline', 'Deadlines'],
  ['test', 'Tests'],
  ['interview', 'Interviews'],
];

const KIND_ICONS: Record<DeadlineItem['kind'], Icon> = {
  deadline: { ios: 'paperplane.fill', android: 'send' },
  test: { ios: 'checklist', android: 'assignment_turned_in' },
  interview: { ios: 'person.2.fill', android: 'groups' },
  reminder: { ios: 'bell.fill', android: 'notifications' },
  other: { ios: 'calendar', android: 'event' },
};

const TONES: Record<UrgencyTone, Tone> = { red: 'red', amber: 'amber', quiet: 'blue', past: 'blue' };

/**
 * simplytk.com/dashboard/deadlines: every deadline, online test, interview and reminder
 * across the student's applications, most urgent first, grouped into overdue, today, this
 * week and later. A round can be marked done from here.
 */
export default function DeadlinesScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { data, error, refreshing, refresh, reload } = useLoad(fetchTrackerRows);
  const [filter, setFilter] = useState<DeadlineFilter>('all');
  const [showDone, setShowDone] = useState(false);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const rows = useMemo(() => (data ?? []).filter((row) => row.kind !== 'event'), [data]);
  const items = useMemo(() => buildDeadlines(rows, { includeDone: showDone }), [rows, showDone]);
  const groups = groupDeadlines(filterDeadlines(items, filter));
  const open = items.filter((item) => !item.done && item.days >= 0);

  async function markDone(item: DeadlineItem) {
    if (!item.roundId) return;
    try {
      await markRoundDone(item.roundId, item.applicationId);
      hapticFinished();
      await reload();
    } catch (failure) {
      Alert.alert('Couldn’t save that', failure instanceof Error ? failure.message : String(failure));
    }
  }

  /** What can be done with an item: prepare for it, apply, or mark the round done. */
  function choose(item: DeadlineItem) {
    const prepare =
      item.done ? null : item.kind === 'test' ? '/oa-prep' : item.kind === 'interview' ? '/interview-prep' : null;
    const buttons = [
      ...(prepare ? [{ text: 'Prepare', onPress: () => router.push(prepare) }] : []),
      ...(item.kind === 'deadline' && item.url ? [{ text: 'Apply', onPress: () => void openOutside(item.url!, 'browser') }] : []),
      ...(item.roundId && !item.done ? [{ text: 'Mark done', onPress: () => void markDone(item) }] : []),
      { text: 'Close', style: 'cancel' as const },
    ];
    Alert.alert(`${item.company}: ${item.label}`, [item.role, formatDay(item.day)].filter(Boolean).join('\n'), buttons);
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="My tracker" title="Deadlines" />

      {rows.length > 0 ? (
        <Hero>
          <Kicker color={onHero.secondary}>What’s due</Kicker>
          <HeroStats
            stats={[
              { value: String(open.filter((item) => urgency(item.days) === 'red').length), label: 'In two days' },
              { value: String(open.filter((item) => item.days <= 7).length), label: 'This week' },
              {
                value: String(open.filter((item) => item.kind === 'test' || item.kind === 'interview').length),
                label: 'Tests, interviews',
              },
              { value: String(open.length), label: 'Open' },
            ]}
          />
        </Hero>
      ) : null}

      <Segmented
        options={FILTERS.map(([value, label]) => [value, `${label} ${filterDeadlines(items, value).length}`] as const)}
        value={filter}
        onChange={setFilter}
      />
      <Card>
        <ToggleRow title="Show done" subtitle="Rounds already submitted, passed or failed" value={showDone} onChange={setShowDone} />
      </Card>

      {error && !data ? (
        <Empty title="Couldn’t load your deadlines" body={LOAD_ERROR_BODY} action={<Button variant="secondary" label="Try again" onPress={refresh} />} />
      ) : !data ? (
        <Loading />
      ) : groups.length === 0 ? (
        rows.length === 0 ? (
          <Empty
            title="Nothing tracked yet"
            body="Star an opening in the Tracker and its deadline lands here."
            action={<Button variant="secondary" label="Open the tracker" onPress={() => router.navigate('/tracker')} />}
          />
        ) : (
          <Empty
            title="Nothing due"
            body="Add a round on your tracker when an invite arrives."
            action={<Button variant="secondary" label="My applications" onPress={() => router.push('/applications')} />}
          />
        )
      ) : (
        groups.map((group) => (
          <View key={group.bucket} style={styles.group}>
            <Text style={[styles.bucket, { color: palette.textSecondary }]}>{BUCKET_LABELS[group.bucket].toUpperCase()}</Text>
            <Group>
              {group.items.map((item) => {
                const tone = urgency(item.days);
                return (
                  <Row
                    key={item.key}
                    icon={KIND_ICONS[item.kind]}
                    tone={TONES[tone]}
                    title={`${item.company} · ${item.label}`}
                    subtitle={[
                      item.role,
                      `${formatDay(item.day)}${item.time ? `, ${item.time}` : ''}`,
                      item.status ? ROUND_STATUS_LABELS[item.status] : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    pill={{ label: badgeText(item.days), tone: TONES[tone] }}
                    onPress={() => choose(item)}
                  />
                );
              })}
            </Group>
          </View>
        ))
      )}

      {error && data ? <Text style={[styles.note, { color: palette.danger }]}>{REFRESH_ERROR_TEXT}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: Spacing.two,
  },
  bucket: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginLeft: Spacing.four,
  },
  note: {
    fontSize: 14,
    lineHeight: 19,
  },
});
