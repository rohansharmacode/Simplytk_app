import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Stepper } from '@/components/focus/stepper';
import { Text } from '@/components/text';
import { Card, Empty, Kicker, SectionHeader, Stat } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { formatDay, sessionWhen, stepGoal, weekdayLetters, weekdayName } from '@/lib/focus/display';
import {
  calendarGrid,
  dayStreak,
  focusTotals,
  formatMinutes,
  goalPercent,
  INSIGHT_DAYS,
  MAX_GOAL_MINUTES,
  MIN_GOAL_MINUTES,
  minutesByLabel,
  type FocusSession,
  type GridDay,
} from '@/lib/focus/focus-timer';

/** Rows drawn in the recent list at first, and at most. Older ones still count in every total. */
const FIRST_LISTED = 20;
const MAX_LISTED = 300;

/** The grid's shades: a share of the tint by how the day compares with the goal. */
const SHADE: Record<GridDay['level'], number> = { 0: 0, 1: 0.25, 2: 0.5, 3: 0.75, 4: 1 };

export function FocusInsights({
  sessions,
  today,
  goalMinutes,
  onGoalChange,
  onDelete,
  saved,
}: {
  sessions: FocusSession[];
  today: string;
  goalMinutes: number;
  onGoalChange: (minutes: number) => void;
  onDelete: (id: string) => void;
  /** False when this phone's storage did not take the last change. */
  saved: boolean;
}) {
  const palette = usePalette();
  const totals = useMemo(() => focusTotals(sessions, today), [sessions, today]);
  const streak = useMemo(() => dayStreak(sessions, today), [sessions, today]);
  const grid = useMemo(() => calendarGrid(sessions, today, goalMinutes), [sessions, today, goalMinutes]);
  const labels = useMemo(() => minutesByLabel(sessions, today), [sessions, today]);
  const percent = goalPercent(totals.today, goalMinutes);

  return (
    <>
      <View style={styles.head}>
        <SectionHeader title="Your study time" />
        <Text style={[styles.footnote, { color: saved ? palette.faint : palette.warning }]}>
          {saved ? 'Saved on this phone' : 'Could not save on this phone. Kept until you close the app.'}
        </Text>
      </View>

      <Card>
        <View style={styles.stats}>
          <View style={styles.statCell}>
            <Stat value={formatMinutes(totals.today)} label="Today" />
          </View>
          <View style={styles.statCell}>
            <Stat
              value={`${percent}%`}
              label={`of ${formatMinutes(goalMinutes)} goal`}
              color={percent >= 100 ? palette.success : undefined}
            />
          </View>
          <View style={styles.statCell}>
            <Stat value={formatMinutes(totals.week)} label="This week" />
          </View>
          <View style={styles.statCell}>
            <Stat value={formatMinutes(totals.recent)} label={`${INSIGHT_DAYS} days`} />
          </View>
          <View style={styles.statCell}>
            <Stat value={String(totals.recentSessions)} label="Sessions" />
          </View>
          <View style={styles.statCell}>
            <Stat value={String(streak)} label="Day streak" />
          </View>
        </View>
      </Card>

      <Card>
        <View style={styles.goalRow}>
          <View style={styles.goalText}>
            <Kicker>Daily goal</Kicker>
            <Text style={[styles.small, { color: palette.textSecondary }]}>
              {formatMinutes(totals.today)} of {formatMinutes(goalMinutes)} today
            </Text>
          </View>
          <Stepper
            label="Daily goal"
            value={formatMinutes(goalMinutes)}
            onStep={(direction) => onGoalChange(stepGoal(goalMinutes, direction))}
            canDecrease={goalMinutes > MIN_GOAL_MINUTES}
            canIncrease={goalMinutes < MAX_GOAL_MINUTES}
          />
        </View>
        <View style={[styles.bar, { backgroundColor: palette.muted }]}>
          <View
            style={[
              styles.barFill,
              { width: `${percent}%`, backgroundColor: percent >= 100 ? palette.success : palette.tint },
            ]}
          />
        </View>
      </Card>

      {sessions.length === 0 ? (
        <Empty title="No sessions yet" body="Finish a session of a minute or more and your study time shows here." />
      ) : (
        <>
          <Card>
            <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
              Last {INSIGHT_DAYS} days
            </Text>
            <Calendar grid={grid} today={today} />
          </Card>

          <Card>
            <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
              What it went on
            </Text>
            {labels.length === 0 ? (
              <Text style={[styles.small, { color: palette.textSecondary }]}>Nothing in the last {INSIGHT_DAYS} days</Text>
            ) : (
              <View style={styles.labels}>
                {labels.map((entry) => (
                  <View
                    key={entry.label.toLowerCase()}
                    accessible
                    accessibilityLabel={`${entry.label}, ${formatMinutes(entry.minutes)}`}
                    style={styles.labelEntry}>
                    <View style={styles.labelLine}>
                      <Text style={[styles.labelName, { color: palette.text }]} numberOfLines={1}>
                        {entry.label}
                      </Text>
                      <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
                        {formatMinutes(entry.minutes)}
                      </Text>
                    </View>
                    <View style={[styles.bar, { backgroundColor: palette.muted }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.max(2, (entry.minutes / Math.max(1, labels[0].minutes)) * 100)}%`,
                            backgroundColor: palette.tint,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Card>

          <RecentSessions sessions={sessions} onDelete={onDelete} />
        </>
      )}
    </>
  );
}

function Calendar({ grid, today }: { grid: GridDay[]; today: string }) {
  const palette = usePalette();
  const [picked, setPicked] = useState<string | null>(null);
  const shown = grid.find((cell) => cell.day === (picked ?? today)) ?? grid[grid.length - 1];
  const weeks = [0, 7, 14, 21].map((start) => grid.slice(start, start + 7));

  return (
    <View style={styles.calendar}>
      <View style={styles.week} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {weeks[0].map((cell) => (
          <Text key={cell.day} style={[styles.weekday, { color: palette.textSecondary }]}>
            {weekdayLetters(cell.day)}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0].day} style={styles.week}>
          {week.map((cell) => {
            const selected = cell.day === shown.day;
            return (
              <Pressable
                key={cell.day}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${weekdayName(cell.day)} ${formatDay(cell.day, false)}: ${
                  cell.minutes > 0 ? formatMinutes(cell.minutes) : 'nothing logged'
                }${cell.day === today ? ' (today)' : ''}`}
                onPress={() => setPicked(cell.day)}
                style={({ pressed }) => [
                  styles.cell,
                  { backgroundColor: palette.muted },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.tint, opacity: SHADE[cell.level] }]} />
                {selected ? (
                  <View style={[styles.dot, { backgroundColor: cell.level >= 3 ? palette.onTint : palette.text }]} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={styles.calendarFoot}>
        <Text style={[styles.small, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
          <Text style={{ color: palette.text, fontWeight: '600' }}>
            {shown.day === today ? 'Today' : formatDay(shown.day)}
          </Text>
          : {shown.minutes > 0 ? formatMinutes(shown.minutes) : 'nothing logged'}
        </Text>
        <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>Less</Text>
          {([0, 1, 2, 3, 4] as const).map((level) => (
            <View key={level} style={[styles.legendCell, { backgroundColor: palette.muted }]}>
              <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.tint, opacity: SHADE[level] }]} />
            </View>
          ))}
          <Text style={[styles.legendText, { color: palette.textSecondary }]}>More</Text>
        </View>
      </View>
    </View>
  );
}

function RecentSessions({ sessions, onDelete }: { sessions: FocusSession[]; onDelete: (id: string) => void }) {
  const palette = usePalette();
  const [all, setAll] = useState(false);
  const listed = sessions.slice(0, all ? MAX_LISTED : FIRST_LISTED);
  const more = Math.min(sessions.length, MAX_LISTED) - listed.length;

  const confirmDelete = (session: FocusSession) => {
    Alert.alert('Delete this session?', `${session.label}, ${sessionWhen(session)}, ${formatMinutes(session.minutes)}.`, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(session.id) },
    ]);
  };

  return (
    <Card style={styles.recent}>
      <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
        Recent sessions
      </Text>
      <View>
        {listed.map((session, index) => (
          <View
            key={session.id}
            style={[styles.session, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.hair }]}>
            <View style={styles.sessionText}>
              <Text style={[styles.labelName, { color: palette.text }]} numberOfLines={1}>
                {session.label}
              </Text>
              <Text style={[styles.small, { color: palette.textSecondary }]}>{sessionWhen(session)}</Text>
            </View>
            <Text style={[styles.minutes, Tabular, { color: palette.textSecondary }]}>{formatMinutes(session.minutes)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Delete ${session.label}, ${sessionWhen(session)}`}
              hitSlop={8}
              onPress={() => confirmDelete(session)}
              style={({ pressed }) => [styles.delete, pressed && { opacity: 0.5 }]}>
              <SymbolView name={{ ios: 'trash', android: 'delete', web: 'delete' }} tintColor={palette.faint} size={17} />
            </Pressable>
          </View>
        ))}
      </View>
      {more > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setAll(true)}
          hitSlop={6}
          style={({ pressed }) => [styles.showAll, pressed && { opacity: 0.5 }]}>
          <Text style={[styles.showAllText, { color: palette.tint }]}>
            Show all {Math.min(sessions.length, MAX_LISTED)} sessions
          </Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: {
    gap: Spacing.three,
  },
  footnote: {
    fontSize: 13,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.four,
  },
  statCell: {
    width: '50%',
    paddingRight: Spacing.two,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  goalText: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  bar: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  labels: {
    gap: Spacing.three,
  },
  labelEntry: {
    gap: 6,
  },
  labelLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  labelName: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  calendar: {
    gap: 6,
  },
  week: {
    flexDirection: 'row',
    gap: 6,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 6,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  calendarFoot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    marginTop: 6,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendText: {
    fontSize: 12,
  },
  legendCell: {
    width: 12,
    height: 12,
    borderRadius: 3,
    overflow: 'hidden',
  },
  recent: {
    gap: Spacing.one,
  },
  session: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 56,
    paddingVertical: Spacing.two,
  },
  sessionText: {
    flex: 1,
    gap: 2,
  },
  minutes: {
    fontSize: 15,
  },
  delete: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showAll: {
    paddingTop: Spacing.two,
  },
  showAllText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
