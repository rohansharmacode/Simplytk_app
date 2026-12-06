import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Chip, Kicker, SectionHeader } from '@/components/ui';
import { Spacing, Tabular, toneColors } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  compareRatings,
  CV_ONE_STEP_MAX,
  cvScoreTone,
  defaultBaseline,
  pointLabel,
  progressHeadline,
  shortDate,
  signed,
  summariseComparison,
  type CategoryDelta,
} from '@/lib/cv-rater';
import type { CvHistoryPoint } from '@/lib/site-api';

/**
 * Score history plus a category by category comparison between the latest rating and any earlier
 * one, so a student can tell a CV that got worse from a rater that read it differently.
 * `points` are oldest first; nothing shows until there are two.
 */
export function CvProgressCard({ points, rubricVersion }: { points: CvHistoryPoint[]; rubricVersion?: number }) {
  const palette = usePalette();
  const [baselineId, setBaselineId] = useState<string | null>(null);
  if (points.length < 2) return null;

  const latest = points[points.length - 1];
  const earlier = points.slice(0, -1);
  const baseline = earlier.find((point) => point.id === baselineId) ?? defaultBaseline(points) ?? earlier[0];
  const comparison = compareRatings(baseline, latest);
  const footingDiffers = baseline.againstAdvert !== latest.againstAdvert;

  return (
    <>
      <SectionHeader title="Your progress" icon={{ ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' }} />
      <Card style={styles.card}>
        <Text style={[styles.body, { color: palette.text }]}>{progressHeadline(points)}</Text>
        <View
          accessible
          accessibilityLabel={`Your scores, oldest first: ${points.map((point) => point.score).join(', ')}`}
          style={styles.trail}>
          {points.map((point, index) => (
            <Text key={point.id} style={[styles.trailScore, Tabular, { color: toneColors(palette, cvScoreTone(point.score)).fg }]}>
              {index > 0 ? <Text style={{ color: palette.faint }}>{'→  '}</Text> : null}
              {point.score}
            </Text>
          ))}
        </View>
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {`The same CV can score a step apart on two runs; a category that moved more than ${CV_ONE_STEP_MAX} points changed because the CV did. The scale also toughens now and then, so a drop across a change is the scale, not your CV.`}
        </Text>

        <View style={[styles.divided, { borderTopColor: palette.hair }]}>
          <Kicker>Latest vs an earlier rating</Kicker>
          <Text style={[styles.small, { color: palette.textSecondary }]} numberOfLines={2}>
            {`Latest: ${pointLabel(latest, rubricVersion)}`}
          </Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>Compare with</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {[...earlier].reverse().map((point) => (
              <Chip
                key={point.id}
                label={`${shortDate(point.createdAt)} · ${point.score}`}
                selected={point.id === baseline.id}
                onPress={() => setBaselineId(point.id)}
              />
            ))}
          </ScrollView>
          <Text style={[styles.small, { color: palette.faint }]} numberOfLines={2}>
            {pointLabel(baseline, rubricVersion)}
          </Text>
          <View style={styles.headline}>
            <Text style={[styles.body, styles.strong, Tabular, { color: palette.text }]}>
              {`${baseline.score} to ${latest.score}`}
            </Text>
            <Delta delta={comparison.scoreDelta} clear={comparison.clearChanges.length > 0} />
          </View>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{summariseComparison(comparison)}</Text>
          {footingDiffers ? (
            <Text style={[styles.small, { color: palette.textSecondary }]}>
              Only one of these was scored against a job advert. Pick two alike for a fair comparison.
            </Text>
          ) : null}
        </View>

        {comparison.categories.length ? (
          <View>
            {comparison.categories.map((category) => (
              <CategoryRow key={category.name} category={category} />
            ))}
          </View>
        ) : null}
      </Card>
    </>
  );
}

function CategoryRow({ category }: { category: CategoryDelta }) {
  const palette = usePalette();
  const label =
    category.before == null
      ? `${category.name}: not scored before, ${category.after} now`
      : `${category.name}: ${category.before} to ${category.after}`;
  return (
    <View accessible accessibilityLabel={label} style={styles.categoryRow}>
      <Text style={[styles.small, styles.categoryName, category.clear && styles.strong, { color: palette.text }]}>{category.name}</Text>
      <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
        {category.before == null ? `not scored / ${category.after}` : `${category.before} to ${category.after}`}
      </Text>
      {category.delta != null ? <Delta delta={category.delta} clear={category.clear} /> : <View style={styles.deltaSpace} />}
    </View>
  );
}

/** The move, coloured only when it is bigger than a one-step wobble. */
function Delta({ delta, clear }: { delta: number; clear: boolean }) {
  const palette = usePalette();
  const color = !clear ? palette.textSecondary : delta > 0 ? palette.success : palette.danger;
  return (
    <Text
      accessibilityLabel={delta === 0 ? 'No change' : `${delta > 0 ? 'Up' : 'Down'} ${Math.abs(delta)} points`}
      style={[styles.delta, Tabular, { color }]}>
      {signed(delta)}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
  },
  strong: {
    fontWeight: '700',
  },
  trail: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  trailScore: {
    fontSize: 16,
    fontWeight: '700',
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.three,
    gap: Spacing.two,
  },
  chips: {
    gap: Spacing.two,
    paddingRight: Spacing.three,
  },
  headline: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  categoryName: {
    flex: 1,
  },
  delta: {
    minWidth: 34,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
  },
  deltaSpace: {
    minWidth: 34,
  },
});
