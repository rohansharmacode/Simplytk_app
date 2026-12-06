import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { draftFromHabit, EMPTY_DRAFT, HabitForm, type HabitDraft } from '@/components/habit-form';
import { Text } from '@/components/text';
import { GroupTitle, longDate, PrivacyLine, RelatedTools, TalkSupport, TextButton } from '@/components/tool-kit';
import { Card, Chip, Kicker, Loading, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useHabitStore } from '@/hooks/use-daily-log-sync';
import { usePalette } from '@/hooks/use-palette';
import { fetchApplications } from '@/lib/applications/queries';
import { localDay } from '@/lib/applications/stages';
import { hapticCorrect } from '@/lib/haptics';
import {
  APP_LINKED_SOURCES,
  applicationCounts,
  diaryCounts,
  EMPTY_DAILY_LOG,
  habitsWithDays,
  syncLinkedHabits,
  type HabitInput,
  type LinkedCounts,
} from '@/lib/self-improvement/daily-log';
import { localDayKey } from '@/lib/self-improvement/day';
import {
  bandFor,
  CONSISTENCY_DAYS,
  groupByCategory,
  HABIT_CATEGORY_INFO,
  HABIT_SUGGESTIONS,
  LINKED_SOURCE_INFO,
  LINKED_SOURCES,
  MAX_HABITS,
  monthGrid,
  nextDayStatus,
  summariseAll,
  summariseHabit,
  targetLabel,
  WEEKDAY_INITIALS,
  WEEKDAY_ORDER,
  WEIGHT_LABELS,
  type DayStatus,
  type HabitDay,
  type HabitWithDays,
  type OverallSummary,
} from '@/lib/self-improvement/habits';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

function dayInitial(day: string) {
  return WEEKDAY_INITIALS[new Date(`${day}T00:00:00Z`).getUTCDay()];
}

function statusWord(entry: HabitDay) {
  if (entry.status === 'done') return 'done';
  if (entry.status === 'skipped') return 'skipped';
  if (!entry.planned) return 'not planned';
  return 'not done';
}

/** One day. Three states on one button, cycled by tapping: done, skipped, clear. */
function DayCell({
  entry,
  name,
  size,
  interactive,
  onCycle,
}: {
  entry: HabitDay;
  name: string;
  size: 'week' | 'month';
  interactive: boolean;
  onCycle: (day: string, next: DayStatus) => void;
}) {
  const palette = usePalette();
  const dims = size === 'week' ? styles.cellWeek : styles.cellMonth;
  if (entry.future) return <View style={dims} />;
  const background =
    entry.status === 'done'
      ? palette.tint
      : entry.status === 'skipped'
        ? palette.raised
        : entry.isToday
          ? palette.tintSoft
          : entry.planned
            ? palette.raised
            : 'transparent';
  const color =
    entry.status === 'done' ? palette.onTint : entry.isToday ? palette.tint : entry.planned ? palette.textSecondary : palette.faint;
  const canEdit = interactive && entry.editable;
  const glyph = entry.status === 'done' ? '✓' : entry.status === 'skipped' ? '–' : dayInitial(entry.day);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} on ${entry.isToday ? 'today' : longDate(entry.day)}: ${statusWord(entry)}`}
      accessibilityState={{ disabled: !canEdit }}
      disabled={!canEdit}
      onPress={() => {
        hapticCorrect();
        onCycle(entry.day, nextDayStatus(entry.status));
      }}
      style={({ pressed }) => [dims, styles.cell, { backgroundColor: background }, pressed && { transform: [{ scale: 0.94 }] }]}>
      <Text style={[size === 'week' ? styles.cellText : styles.cellTextSmall, { color, fontWeight: entry.isToday ? '700' : '500' }]}>
        {glyph}
      </Text>
    </Pressable>
  );
}

function MonthGrid({ habit, today, interactive, onCycle }: { habit: HabitWithDays; today: string; interactive: boolean; onCycle: (day: string, next: DayStatus) => void }) {
  const palette = usePalette();
  const weeks = useMemo(
    () => monthGrid(new Set(habit.days), today, new Set(habit.skipped), habit.scheduleMask),
    [habit.days, habit.skipped, habit.scheduleMask, today],
  );
  return (
    <View style={styles.month}>
      <View style={styles.monthRow}>
        {WEEKDAY_ORDER.map((weekday) => (
          <Text key={weekday} style={[styles.cellMonth, styles.monthHead, { color: palette.textSecondary }]}>
            {WEEKDAY_INITIALS[weekday]}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0].day} style={styles.monthRow}>
          {week.map((entry) => (
            <DayCell key={entry.day} entry={entry} name={habit.name} size="month" interactive={interactive} onCycle={onCycle} />
          ))}
        </View>
      ))}
    </View>
  );
}

function HabitCard({
  habit,
  today,
  onCycle,
  editing,
  onEdit,
  editor,
}: {
  habit: HabitWithDays;
  today: string;
  onCycle: (habitId: string, day: string, next: DayStatus) => void;
  editing: boolean;
  onEdit: () => void;
  editor: ReactNode;
}) {
  const palette = usePalette();
  const summary = useMemo(() => summariseHabit(habit, today), [habit, today]);
  const [showMonth, setShowMonth] = useState(false);
  const linked = habit.linkedSource ? LINKED_SOURCE_INFO[habit.linkedSource] : null;
  const interactive = linked == null;
  const cycle = (day: string, next: DayStatus) => onCycle(habit.id, day, next);
  const rota = habit.scheduleMask > 0;
  const meta = [
    `${targetLabel(habit.targetPerWeek, habit.scheduleMask)} · ${summary.doneThisWeek}/${summary.targetThisWeek}${rota ? ' planned' : ''} this week`,
    summary.skippedThisWeek > 0 ? `${summary.skippedThisWeek} skipped` : null,
    summary.onTarget ? 'On target' : null,
    habit.weight !== 2 ? WEIGHT_LABELS[habit.weight] : null,
    linked ? 'Auto' : null,
  ].filter(Boolean);

  return (
    <Card>
      <View style={styles.cardHead}>
        <View style={styles.flex}>
          <Text style={[styles.habitName, { color: palette.text }]} numberOfLines={2}>
            {habit.name}
          </Text>
          <Text style={[styles.small, Tabular, { color: summary.onTarget ? palette.success : palette.textSecondary }]}>
            {meta.join(' · ')}
          </Text>
        </View>
        <TextButton label={editing ? 'Close' : 'Edit'} accessibilityLabel={`${editing ? 'Close' : 'Edit'} ${habit.name}`} onPress={onEdit} />
      </View>

      {editing ? (
        editor
      ) : (
        <>
          {/*
           * Consistency leads and the streak sits under it in small type: the 30 day figure
           * is what the evidence says matters, and one missed day does not undo the month.
           */}
          <View style={styles.statsRow}>
            <View>
              <Text style={[styles.consistency, Tabular, { color: palette.text }]}>{`${summary.consistency}%`}</Text>
              <Text style={[styles.small, { color: palette.textSecondary }]}>
                {summary.consistencyDays >= CONSISTENCY_DAYS
                  ? `last ${CONSISTENCY_DAYS} days`
                  : summary.consistencyDays === 1
                    ? 'today'
                    : `last ${summary.consistencyDays} days`}
              </Text>
            </View>
            <View style={styles.minor}>
              <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
                {`Streak ${summary.currentStreak} ${summary.currentStreak === 1 ? 'day' : 'days'} · Best ${summary.bestStreak}`}
              </Text>
              {habit.targetPerWeek < 7 ? (
                <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
                  {`${summary.weeksOnTarget} ${summary.weeksOnTarget === 1 ? 'week' : 'weeks'} on target`}
                </Text>
              ) : null}
            </View>
          </View>

          {linked ? (
            <Text style={[styles.small, { color: palette.textSecondary }]}>
              {`From ${linked.where}. `}
              {linked.countable
                ? `Today: ${habit.linkedToday ?? 0} of ${habit.linkedCount} ${habit.linkedCount === 1 ? linked.unit : linked.units}. `
                : summary.doneToday
                  ? 'Done today. '
                  : 'Nothing yet today. '}
              {!summary.doneToday ? (
                <Text
                  accessibilityRole="link"
                  onPress={() => openSitePath(linked.to, linked.label)}
                  style={{ color: palette.tint, fontWeight: '600' }}>
                  Do it now
                </Text>
              ) : null}
            </Text>
          ) : null}

          <View style={styles.weekRow}>
            {summary.week.map((entry) => (
              <DayCell key={entry.day} entry={entry} name={habit.name} size="week" interactive={interactive} onCycle={cycle} />
            ))}
          </View>
          <TextButton label={showMonth ? 'Hide month' : 'Show month'} tone="muted" onPress={() => setShowMonth((value) => !value)} />
          {showMonth ? <MonthGrid habit={habit} today={today} interactive={interactive} onCycle={cycle} /> : null}
        </>
      )}
    </Card>
  );
}

/** The verdict for the week, across every habit, weighted by how much each one matters. */
function WeekScore({ overall }: { overall: OverallSummary }) {
  const palette = usePalette();
  if (overall.week == null || overall.month == null) return null;
  const band = bandFor(overall.week);
  const tone =
    band.band === 'excellent' || band.band === 'good' ? palette.success : band.band === 'getting_there' ? palette.warning : palette.textSecondary;
  return (
    <Card>
      <View style={styles.scoreRow}>
        <View style={styles.flex}>
          <Text style={[styles.small, { color: palette.textSecondary }]}>This week</Text>
          <Text style={[styles.score, Tabular, { color: palette.text }]}>{`${overall.week}%`}</Text>
          <Text style={[styles.label, { color: tone }]}>{band.label}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{`${CONSISTENCY_DAYS} days`}</Text>
          <Text style={[styles.score, Tabular, { color: palette.text }]}>{`${overall.month}%`}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={[styles.small, { color: palette.textSecondary }]}>Today</Text>
          <Text style={[styles.score, Tabular, { color: palette.text }]}>
            {overall.doneToday}
            <Text style={[styles.label, { color: palette.textSecondary }]}>{`/${overall.total}`}</Text>
          </Text>
          {overall.openToday > 0 ? (
            <Text style={[styles.small, { color: palette.textSecondary }]}>{`${overall.openToday} open`}</Text>
          ) : null}
        </View>
      </View>
      <Text style={[styles.body, { color: palette.textSecondary }]}>{band.blurb}</Text>
      <Text style={[styles.small, { color: palette.textSecondary }]}>Tap a day once: done. Twice: skipped. Three times: clear.</Text>
    </Card>
  );
}

/** simplytk.com/habit-tracker: up to eight habits, scored on consistency rather than streaks. */
export default function HabitTrackerScreen() {
  const palette = usePalette();
  const store = useHabitStore();
  const { log, updateLog: update, mode } = store;
  // On simplytk.com the site ticks linked habits itself, OA prep included.
  const onSite = mode === 'site';
  const today = localDayKey();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ key: number; value: HabitDraft }>({ key: 0, value: EMPTY_DRAFT });
  const [applied, setApplied] = useState<Map<string, number> | null>(null);

  const usesApplications = !onSite && log.habits.some((habit) => habit.archivedAt === null && habit.linkedSource === 'applications');
  const loadApplied = useCallback(() => {
    if (!usesApplications) return;
    fetchApplications()
      .then((rows) => setApplied(applicationCounts(rows ?? [], (iso) => localDay(new Date(iso)))))
      .catch(() => {
        // The tracker still works with what was ticked last time.
      });
  }, [usesApplications]);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      loadApplied();
    }, [loadApplied]),
  );

  const counts: LinkedCounts = useMemo(
    () => ({ diary: diaryCounts(log), ...(applied ? { applications: applied } : {}) }),
    [log, applied],
  );

  // Linked habits tick themselves from their sources for the last week, as on the website.
  useEffect(() => {
    if (onSite) return;
    if (syncLinkedHabits(log, counts, today) !== log) update((current) => syncLinkedHabits(current, counts, today));
  }, [onSite, log, counts, today, update]);

  const siteHabits = store.siteHabits;
  const list = useMemo(
    () => (onSite ? (siteHabits ?? []) : habitsWithDays(log, counts, today)),
    [onSite, siteHabits, log, counts, today],
  );
  const atCap = list.length >= MAX_HABITS;
  const overall = useMemo(() => summariseAll(list, today), [list, today]);
  const groups = useMemo(() => groupByCategory(list), [list]);
  const showHeadings = groups.length > 1;

  const add = async (input: HabitInput) => {
    try {
      await store.add(input);
      setDraft((current) => ({ key: current.key + 1, value: EMPTY_DRAFT }));
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const cycle = async (habitId: string, day: string, status: DayStatus) => {
    try {
      await store.cycle(habitId, day, status);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const save = async (id: string, input: HabitInput) => {
    try {
      await store.save(id, input);
      setEditing(null);
      setEditError(null);
    } catch (err) {
      setEditError((err as Error).message);
    }
  };

  const archive = (habit: HabitWithDays) =>
    Alert.alert(`Archive ${habit.name}?`, 'It leaves your list. The days you ticked are kept.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Yes, archive it',
        style: 'destructive',
        onPress: () => {
          store.archive(habit.id).then(
            () => setEditing(null),
            (err: Error) => setEditError(err.message),
          );
        },
      },
    ]);

  const clearAll = () =>
    Alert.alert('Delete your daily log?', 'Every habit, tick and diary entry goes, straight away.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete every habit, tick and diary entry', style: 'destructive', onPress: () => update(() => EMPTY_DAILY_LOG) },
    ]);

  const linkedSources = onSite ? [...LINKED_SOURCES] : APP_LINKED_SOURCES;

  const ideas = (
    <View style={styles.section}>
      <GroupTitle>Ideas</GroupTitle>
      <View style={styles.chips}>
        {HABIT_SUGGESTIONS.map((suggestion) => {
          // OA prep sessions are counted on simplytk.com only, so here that idea is a habit you tick.
          const linkedSource =
            suggestion.linkedSource && linkedSources.includes(suggestion.linkedSource) ? suggestion.linkedSource : null;
          return (
            <Chip
              key={suggestion.name}
              label={linkedSource ? `Auto · ${suggestion.name}` : `+ ${suggestion.name}`}
              selected={false}
              onPress={() =>
                setDraft((current) => ({
                  key: current.key + 1,
                  value: {
                    ...EMPTY_DRAFT,
                    name: suggestion.name,
                    category: suggestion.category,
                    targetPerWeek: suggestion.targetPerWeek,
                    linkedSource,
                    linkedCount: linkedSource ? (suggestion.linkedCount ?? 1) : 1,
                  },
                }))
              }
            />
          );
        })}
      </View>
    </View>
  );

  const addForm = (
    <Card>
      <Kicker>Add a habit</Kicker>
      <HabitForm
        key={draft.key}
        linkedSources={linkedSources}
        initial={draft.value}
        submitLabel="Add habit"
        disabled={atCap}
        error={error}
        onSubmit={add}
      />
      {atCap ? (
        <Text style={[styles.small, { color: palette.textSecondary }]}>{`${MAX_HABITS} is the limit. Archive one from its edit link.`}</Text>
      ) : null}
    </Card>
  );

  return (
    <Screen>
      <Title eyebrow="Self-improvement" title="Habit tracker" subtitle={`Up to ${MAX_HABITS} habits, scored on consistency rather than streaks.`} />

      {mode === 'offline' ? (
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          Can’t reach simplytk.com, so this is the copy on this phone. Changes made now stay on this phone.{' '}
          <Text accessibilityRole="button" onPress={() => void store.refresh()} style={{ color: palette.tint, fontWeight: '600' }}>
            Try again
          </Text>
        </Text>
      ) : null}

      {mode === 'loading' ? (
        <Loading />
      ) : list.length === 0 ? (
        <>
          {addForm}
          {ideas}
        </>
      ) : (
        <>
          <WeekScore overall={overall} />
          {error && !editing ? (
            <Text accessibilityRole="alert" style={[styles.error, { backgroundColor: palette.dangerSoft, color: palette.text }]}>
              {error}
            </Text>
          ) : null}
          {groups.map((group) => (
            <View key={group.category} style={styles.section}>
              {showHeadings ? <GroupTitle>{HABIT_CATEGORY_INFO[group.category].label}</GroupTitle> : null}
              {group.habits.map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  today={today}
                  onCycle={cycle}
                  editing={editing === habit.id}
                  onEdit={() => {
                    setEditError(null);
                    setEditing(editing === habit.id ? null : habit.id);
                  }}
                  editor={
                    <HabitForm
                      linkedSources={linkedSources}
                      initial={draftFromHabit(habit)}
                      submitLabel="Save changes"
                      error={editError}
                      onSubmit={(input) => save(habit.id, input)}
                      footer={<TextButton label="Archive" tone="danger" onPress={() => archive(habit)} />}
                    />
                  }
                />
              ))}
            </View>
          ))}
          {!atCap ? addForm : null}
          {!atCap ? ideas : null}
        </>
      )}

      <PrivacyLine>
        {onSite
          ? 'Private to your account and the same as on simplytk.com: never shown to anyone, never on a leaderboard, never read by a model.'
          : 'Private to your account and kept on this phone: never shown to anyone, never on a leaderboard, never read by a model.'}
      </PrivacyLine>
      {/* The site has no way to wipe the log in one go, so this only shows for the phone's copy. */}
      {!onSite && mode !== 'loading' && (list.length > 0 || log.diary.length > 0) ? (
        <TextButton label="Delete my daily log" tone="danger" onPress={clearAll} />
      ) : null}

      <RelatedTools
        tools={[
          { to: '/diary', title: 'Daily diary', body: 'One private entry a day.' },
          { to: '/stacks', title: 'Stack tracker', body: 'What you are trying, and whether it works.' },
          { to: '/focus', title: 'Focus timer', body: 'Timed study sessions and where the time went.' },
        ]}
      />
      <TalkSupport />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  section: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  small: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 15, lineHeight: 21 },
  label: { fontSize: 15, fontWeight: '600' },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  habitName: { fontSize: 17, fontWeight: '600' },
  statsRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.three },
  minor: { alignItems: 'flex-end', gap: 2, flexShrink: 1 },
  consistency: { fontSize: 32, fontWeight: '700', letterSpacing: -0.8 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: { alignItems: 'center', justifyContent: 'center' },
  cellWeek: { width: 42, height: 44, borderRadius: 12 },
  cellMonth: { width: 36, height: 36, borderRadius: 9, textAlign: 'center' },
  cellText: { fontSize: 14 },
  cellTextSmall: { fontSize: 12 },
  month: { gap: 4 },
  monthRow: { flexDirection: 'row', justifyContent: 'space-between' },
  monthHead: { fontSize: 11, height: 16, lineHeight: 16 },
  scoreRow: { flexDirection: 'row', gap: Spacing.three },
  score: { fontSize: 30, fontWeight: '700', letterSpacing: -0.8 },
  error: { borderRadius: Radius.small, padding: Spacing.three, fontSize: 14, overflow: 'hidden' },
});
