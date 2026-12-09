import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { KingdomCrest } from '@/components/kingdoms/kingdom-crest';
import { Text } from '@/components/text';
import { Card, Chip, Kicker, type Icon } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { ProgressSummary } from '@/lib/dashboard/progress';
import { formatPoints } from '@/lib/dashboard/progress';
import type { CvScore } from '@/lib/dashboard/queries';
import { WEEKLY_TARGET_OPTIONS } from '@/lib/dashboard/focus';
import { targetLine } from '@/lib/dashboard/weekly-target';
import { describeFailure } from '@/lib/failure';
import { saveWeeklyTarget } from '@/lib/site-api';

/**
 * The pieces of simplytk.com/progress that the Progress tab and the Rewards screen share:
 * a thin progress bar, the readiness card, the badge wall, the quest road and the CV score.
 */

/** A thin rounded bar, 0 to 1. */
export function Bar({ value, color, label }: { value: number; color?: string; label?: string }) {
  const palette = usePalette();
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={[styles.track, { backgroundColor: palette.raised }]}>
      <View style={[styles.fill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color ?? palette.tint }]} />
    </View>
  );
}

/**
 * "This week" on simplytk.com/progress: pick how many applications to send this week, then
 * see how many have gone. Saved on the account (POST /api/app/progress/target), so the site
 * shows the same target. A pick shows at once and goes back if the site refuses it.
 */
export function WeeklyTargetCard({ target: saved, sent }: { target: number | null; sent: number }) {
  const palette = usePalette();
  const [target, setTarget] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const [shownFrom, setShownFrom] = useState(saved);
  // A refresh that brings a different target from the site replaces the one on screen.
  if (saved !== shownFrom) {
    setShownFrom(saved);
    setTarget(saved);
  }

  // One save at a time: a tap while one is in flight is ignored, so they can't land out of order.
  const savingRef = useRef(false);

  const choose = (next: number | null) => {
    if (savingRef.current) return;
    savingRef.current = true;
    const before = target;
    setTarget(next);
    setError(null);
    saveWeeklyTarget(next)
      .then(
      (result) => {
        if (result?.saved === false) {
          setTarget(before);
          setError('simplytk.com couldn’t save that target. Try again in a moment.');
        }
      },
      (failure: unknown) => {
        setTarget(before);
        setError(describeFailure(failure).text);
      },
    )
      .finally(() => {
        savingRef.current = false;
      });
  };

  return (
    <Card style={styles.card}>
      <Kicker color={palette.tint}>This week</Kicker>
      {target === null ? (
        <>
          <Text style={[styles.componentLabel, { color: palette.text }]}>Applications to send this week</Text>
          <View style={styles.targetChoices} accessibilityRole="radiogroup" accessibilityLabel="Weekly target">
            {WEEKLY_TARGET_OPTIONS.map((option) => (
              <Chip
                key={option}
                label={String(option)}
                selected={false}
                accessibilityLabel={`${option} a week`}
                onPress={() => choose(option)}
              />
            ))}
          </View>
        </>
      ) : (
        <>
          <View style={styles.scoreLine}>
            <Text style={[styles.big, Tabular, { color: palette.text }]}>
              {Math.min(sent, target)}
              <Text style={[styles.unit, { color: palette.textSecondary }]}>{` of ${target} sent`}</Text>
            </Text>
            <Pressable accessibilityRole="button" hitSlop={12} onPress={() => choose(null)}>
              <Text style={[styles.change, { color: palette.tint }]}>Change target</Text>
            </Pressable>
          </View>
          <Bar value={sent / target} label={`${Math.min(sent, target)} of ${target} applications sent this week`} />
          <Text style={[styles.note, { color: palette.textSecondary }]}>{targetLine(sent, target)}</Text>
        </>
      )}
      {error ? <Text style={[styles.note, { color: palette.danger }]}>{error}</Text> : null}
    </Card>
  );
}

/** The application readiness score out of 100, its band and what moves each track next. */
export function ReadinessCard({ summary, onPress }: { summary: ProgressSummary; onPress?: () => void }) {
  const palette = usePalette();
  const { readiness, band } = summary;
  const weakest = [...readiness.components].sort((a, b) => a.score - b.score).slice(0, 3);
  return (
    <Card style={styles.card} onPress={onPress} accessibilityLabel={`Readiness ${readiness.score} out of 100, ${band}`}>
      <Kicker color={palette.tint}>Application readiness</Kicker>
      <View style={styles.scoreLine}>
        <Text style={[styles.big, Tabular, { color: palette.text }]}>
          {readiness.score}
          <Text style={[styles.unit, { color: palette.textSecondary }]}>/100</Text>
        </Text>
        <Text style={[styles.band, { color: palette.tint }]}>{band}</Text>
      </View>
      <Bar value={readiness.score / 100} label="Readiness" />
      <View style={styles.list}>
        {weakest.map((component) => (
          <View key={component.track} style={styles.component}>
            <View style={styles.componentHead}>
              <Text style={[styles.componentLabel, { color: palette.text }]}>{component.label}</Text>
              <Text style={[styles.componentScore, Tabular, { color: palette.textSecondary }]}>{component.score}</Text>
            </View>
            <Bar value={component.score / 100} label={component.label} />
            <Text style={[styles.note, { color: palette.textSecondary }]}>{component.next}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const BADGE_ICONS: Record<string, Icon> = {
  cv_first: { ios: 'doc.text', android: 'description' },
  cv_70: { ios: 'star.fill', android: 'star' },
  cv_tailored: { ios: 'scissors', android: 'content_cut' },
  letter_first: { ios: 'pencil.line', android: 'edit' },
  outreach_first: { ios: 'paperplane.fill', android: 'send' },
  applied_5: { ios: 'checkmark.seal.fill', android: 'task_alt' },
  drill_first: { ios: 'gamecontroller.fill', android: 'sports_esports' },
  drill_25: { ios: 'scope', android: 'my_location' },
  daily_7: { ios: 'flame.fill', android: 'local_fire_department' },
  duel_first: { ios: 'person.2.fill', android: 'sports_kabaddi' },
  practice_50: { ios: 'text.bubble.fill', android: 'chat' },
  mock_first: { ios: 'mic.fill', android: 'mic' },
  tracked_first: { ios: 'bookmark.fill', android: 'bookmark_add' },
  alerts_on: { ios: 'bell.fill', android: 'notifications' },
  ps_draft: { ios: 'scroll', android: 'history_edu' },
};
const AWARD: Icon = { ios: 'rosette', android: 'military_tech' };

/** Every badge, earned ones lit, with how many of them are earned. */
export function BadgeWall({ summary }: { summary: ProgressSummary }) {
  const palette = usePalette();
  const { badges, earned } = summary;
  return (
    <Card style={styles.card}>
      <View style={styles.scoreLine}>
        <Kicker>Badges</Kicker>
        <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
          {earned} of {badges.length} earned
        </Text>
      </View>
      <Bar value={badges.length ? earned / badges.length : 0} label="Badges earned" />
      <View style={styles.grid}>
        {badges.map((badge) => {
          const icon = BADGE_ICONS[badge.key] ?? AWARD;
          return (
            <View
              key={badge.key}
              accessible
              accessibilityLabel={`${badge.label}, ${badge.earned ? 'earned' : 'not earned yet'}`}
              style={[styles.badge, { backgroundColor: badge.earned ? palette.tintSoft : palette.raised }]}>
              <View style={[styles.badgeIcon, { backgroundColor: badge.earned ? palette.tint : palette.surface }]}>
                <SymbolView
                  name={{ ...icon, web: icon.android }}
                  tintColor={badge.earned ? palette.onTint : palette.faint}
                  size={18}
                />
              </View>
              <Text
                style={[styles.badgeLabel, { color: badge.earned ? palette.text : palette.textSecondary }]}
                numberOfLines={2}>
                {badge.label}
              </Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

/** Where the student is on the quest road: the university, its title and the next one. */
export function QuestCard({ summary, onPress }: { summary: ProgressSummary; onPress?: () => void }) {
  const palette = usePalette();
  const { quest } = summary;
  return (
    <Card
      style={styles.card}
      onPress={onPress}
      accessibilityLabel={`Quest: ${quest.kingdom.name}, ${quest.kingdom.title}, ${formatPoints(quest.points)} points. Opens the road.`}>
      <Kicker color={palette.tint}>Quest</Kicker>
      <View style={styles.questLine}>
        <KingdomCrest kingdom={quest.kingdom} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.place, { color: palette.text }]}>{quest.kingdom.name}</Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>{quest.kingdom.title}</Text>
        </View>
        <Text style={[styles.points, Tabular, { color: palette.tint }]}>{formatPoints(quest.points)} pts</Text>
      </View>
      <Bar value={quest.progress} label={quest.next ? `Progress to ${quest.next.kingdom.name}` : 'Top of the road'} />
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {quest.next
          ? `${formatPoints(quest.next.points)} points to ${quest.next.kingdom.name}. Ranked drills, Daily Challenges and 1v1s earn quest points.`
          : 'Top of every league table. Keep playing to stay there.'}
      </Text>
    </Card>
  );
}

/** The CV score over time: the latest, the best and a bar per rating. */
export function CvScoreCard({ scores, onPress }: { scores: CvScore[]; onPress?: () => void }) {
  const palette = usePalette();
  const latest = scores.at(-1);
  const best = scores.reduce((top, row) => Math.max(top, Number(row.score)), 0);
  const shown = scores.slice(-12);
  return (
    <Card
      style={styles.card}
      onPress={onPress}
      accessibilityLabel={latest ? `CV score, ${Math.round(Number(latest.score))} out of 100, best ${Math.round(best)}` : 'CV score'}>
      <Kicker color={palette.tint}>CV score</Kicker>
      {latest ? (
        <>
          <View style={styles.scoreLine}>
            <Text style={[styles.big, Tabular, { color: palette.text }]}>
              {Math.round(Number(latest.score))}
              <Text style={[styles.unit, { color: palette.textSecondary }]}>/100</Text>
            </Text>
            <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>
              Best {Math.round(best)} · {scores.length} {scores.length === 1 ? 'rating' : 'ratings'}
            </Text>
          </View>
          <View style={styles.spark} accessibilityLabel={`Last ${shown.length} scores`}>
            {shown.map((row, index) => (
              <View
                key={`${row.created_at}-${index}`}
                style={[
                  styles.sparkBar,
                  {
                    height: Math.max(4, (Number(row.score) / 100) * 48),
                    backgroundColor: index === shown.length - 1 ? palette.tint : palette.tintSoft,
                  },
                ]}
              />
            ))}
          </View>
        </>
      ) : (
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          No ratings yet. Rate your CV and its score shows here.
        </Text>
      )}
    </Card>
  );
}

/**
 * Numbers in small flat cards, as the stat row on simplytk.com's tracker: a label, then the
 * figure. `good` and `bad` colour the figure; `tint` is the site's highlighted card, a blue
 * wash with the figure in blue. Two to a row by default, or three.
 */
export function StatTiles({
  items,
  columns = 2,
}: {
  items: { label: string; value: string; sub?: string | null; tone?: 'good' | 'bad' | 'tint' }[];
  columns?: 2 | 3;
}) {
  const palette = usePalette();
  return (
    <View style={styles.tiles}>
      {items.map((item) => (
        <Card
          key={item.label}
          style={[columns === 3 ? styles.tileThird : styles.tile, item.tone === 'tint' && { backgroundColor: palette.tintSoft }]}>
          <Text style={[styles.tileLabel, { color: palette.textSecondary }]} numberOfLines={2}>
            {item.label}
          </Text>
          <Text
            style={[
              styles.tileValue,
              Tabular,
              {
                color:
                  item.tone === 'good'
                    ? palette.success
                    : item.tone === 'bad'
                      ? palette.danger
                      : item.tone === 'tint'
                        ? palette.tint
                        : palette.text,
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {item.value}
          </Text>
          {item.sub ? <Text style={[styles.note, Tabular, { color: palette.faint }]}>{item.sub}</Text> : null}
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  tile: {
    width: '47%',
    flexGrow: 1,
    gap: 4,
  },
  // A row's tiles are one height, so a label that wraps to two lines ("Closing in 7 days")
  // pushes no figure out of line with its neighbours: each figure sits on the tile's floor.
  tileThird: {
    width: '30%',
    flexGrow: 1,
    gap: 4,
    justifyContent: 'space-between',
  },
  tileLabel: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  tileValue: {
    fontSize: 26,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  card: {
    gap: Spacing.three,
  },
  track: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  questLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  scoreLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  big: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -1,
  },
  unit: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0,
  },
  band: {
    fontSize: 15,
    fontWeight: '600',
  },
  list: {
    gap: Spacing.three,
  },
  component: {
    gap: 6,
  },
  componentHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  componentLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  componentScore: {
    fontSize: 14,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  targetChoices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  change: {
    fontSize: 13,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  badge: {
    width: '31.5%',
    flexGrow: 1,
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.small,
  },
  badgeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLabel: {
    fontSize: 12,
    lineHeight: 15,
    textAlign: 'center',
  },
  place: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  points: {
    fontSize: 15,
    fontWeight: '700',
  },
  spark: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 48,
  },
  sparkBar: {
    flex: 1,
    maxWidth: 18,
    borderRadius: 3,
  },
});
