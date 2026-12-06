import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Note, Points } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { CvRatingFeedbackCard } from '@/components/tools/cv-rater-feedback';
import { Button, Card, Hero, Kicker, SectionHeader } from '@/components/ui';
import { Radius, Spacing, Tabular, type Tone, toneColors } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { tierNote } from '@/lib/ai-tools';
import {
  CV_NOTE_LABEL,
  deltaLine,
  rescoredLine,
  shareMessage,
  shownPercentile,
  standingLine,
} from '@/lib/cv-rater';
import { shareLink } from '@/lib/open';
import type { CvJobMatch, CvRating } from '@/lib/site-api';
import { openSitePath, openWebPage } from '@/lib/web-pages';

/** A mark out of `max` as a bar, in the one accent colour. */
export function ScoreBar({ value, max }: { value: number; max: number }) {
  const palette = usePalette();
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.track, { backgroundColor: palette.raised }]}>
      <View style={[styles.fill, { width: `${Math.round(share * 100)}%`, backgroundColor: palette.tint }]} />
    </View>
  );
}

/** A row with a tick or a cross in front of it. */
export function CheckLine({ passed, title, detail, failTone = 'red' }: { passed: boolean; title?: string; detail: string; failTone?: Tone }) {
  const palette = usePalette();
  const colors = toneColors(palette, passed ? 'green' : failTone);
  return (
    <View
      accessible
      accessibilityLabel={`${title ? `${title}: ` : ''}${passed ? 'passed' : 'needs work'}. ${detail}`}
      style={styles.checkLine}>
      <SymbolView
        name={passed ? { ios: 'checkmark', android: 'check', web: 'check' } : { ios: 'xmark', android: 'close', web: 'close' }}
        tintColor={colors.fg}
        size={15}
        weight="bold"
        style={styles.checkIcon}
      />
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        {title ? <Text style={[styles.strong, { color: palette.text }]}>{`${title}. `}</Text> : null}
        {detail}
      </Text>
    </View>
  );
}

/** The whole of one rating, fresh or reopened from the locker, as the site's result card lays it out. */
export function CvRatingView({
  rating,
  targetRole,
  targetCompany,
}: {
  rating: CvRating;
  /** What it was rated for, for the hero and the share text. */
  targetRole?: string;
  targetCompany?: string | null;
}) {
  const palette = usePalette();
  const delta = deltaLine(rating.score, rating.previousBest);
  const rescored = rescoredLine(rating.score, rating.rescoredFrom);
  const target = [targetRole?.trim(), targetCompany?.trim()].filter(Boolean).join(' at ');

  return (
    <>
      <Note text={tierNote(rating.tier)} />
      <Hero>
        <Kicker color={palette.tint}>{target || 'Your CV'}</Kicker>
        <Text accessibilityLabel={`${rating.score} out of 100`} style={[styles.heroScore, { color: palette.text }, Tabular]}>
          {rating.score}
          <Text style={[styles.heroOutOf, { color: palette.textSecondary }]}>/100</Text>
        </Text>
        {delta ? <Text style={[styles.heroLine, { color: palette.textSecondary }, styles.strong]}>{delta.text}</Text> : null}
        {rating.earlierScale ? (
          <Text style={[styles.heroLine, { color: palette.textSecondary }]}>Rated on the earlier, easier scale, so it is off the leaderboard. Rate it again to rank.</Text>
        ) : (
          <>
            <Text style={[styles.heroLine, { color: palette.textSecondary }]}>{standingLine(rating)}</Text>
            {rescored ? <Text style={[styles.heroLine, { color: palette.textSecondary }, styles.heroSmall]}>{rescored}</Text> : null}
            <View style={styles.heroAction}>
              <Button
               
                label="Share my score"
                icon={{ ios: 'square.and.arrow.up', android: 'share' }}
                onPress={() =>
                  void shareLink({ title: 'My CV score', text: shareMessage(rating.score, shownPercentile(rating)) })
                }
              />
            </View>
          </>
        )}
      </Hero>

      {rating.atsChecks.length ? (
        <Card style={styles.card}>
          <Kicker>Recruiter checks</Kicker>
          {rating.atsChecks.map((check) => (
            <CheckLine key={check.name} passed={check.passed} title={check.name} detail={check.detail} />
          ))}
        </Card>
      ) : null}

      {rating.jobMatch ? <JobMatch match={rating.jobMatch} /> : null}

      {rating.categories.length ? (
        <>
          <SectionHeader title="Breakdown" icon={{ ios: 'square.grid.2x2.fill', android: 'grid_view' }} />
          <Card style={styles.card}>
            {rating.categories.map((category, index) => (
              <View
                key={category.name}
                style={[styles.category, index > 0 && [styles.divided, { borderTopColor: palette.hair }]]}>
                <View style={styles.categoryHead} accessible accessibilityLabel={`${category.name}, ${category.score} out of 10`}>
                  <Text style={[styles.categoryName, { color: palette.text }]}>{category.name}</Text>
                  <Text style={[styles.categoryScore, Tabular, { color: palette.text }]}>{`${category.score}/10`}</Text>
                </View>
                <ScoreBar value={category.score} max={10} />
                <Text style={[styles.small, { color: palette.textSecondary }]}>{category.comment}</Text>
                {category.note ? (
                  <Text style={[styles.small, { color: palette.textSecondary }]}>
                    <Text style={[styles.strong, { color: palette.text }]}>{`${CV_NOTE_LABEL} `}</Text>
                    {category.note}
                  </Text>
                ) : null}
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {rating.bulletRewrites.length ? (
        <>
          <SectionHeader
            title="Rewrite these bullets"
            icon={{ ios: 'pencil.line', android: 'edit_note' }}
            count={rating.bulletRewrites.length}
          />
          <Card style={styles.card}>
            {rating.bulletRewrites.map((rewrite, index) => (
              <View
                key={`${index}-${rewrite.original.slice(0, 24)}`}
                style={[styles.rewrite, index > 0 && [styles.divided, { borderTopColor: palette.hair }]]}>
                <Text style={[styles.rewriteNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
                <View style={styles.rewriteBody}>
                  <Text
                    accessibilityLabel={`Before: ${rewrite.original}`}
                    style={[styles.body, styles.struck, { color: palette.textSecondary }]}>
                    {rewrite.original}
                  </Text>
                  <Text selectable accessibilityLabel={`After: ${rewrite.improved}`} style={[styles.body, styles.strong, { color: palette.text }]}>
                    {rewrite.improved}
                  </Text>
                  <Text style={[styles.small, { color: palette.textSecondary }]}>{rewrite.why}</Text>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <Points title="What is working" points={rating.strengths} tone="green" />
      <Points title="Fix these first" points={rating.improvements} tone="red" />

      {rating.ratingId ? <CvRatingFeedbackCard ratingId={rating.ratingId} /> : null}

      <Card style={styles.card}>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Want a second opinion? Members swap CVs, cover letters and interview notes.
        </Text>
        <Button
          variant="secondary"
          label="Open the community"
          icon={{ ios: 'bubble.left.and.bubble.right.fill', android: 'forum' }}
          onPress={() => openSitePath('/community', 'Community')}
        />
        <Text
          accessibilityRole="link"
          onPress={() => openWebPage('/dashboard/settings#referrals', 'Invite a friend')}
          style={[styles.small, styles.strong, { color: palette.tint }]}>
          Invite a friend: you both get a free rating
        </Text>
      </Card>
    </>
  );
}

/** The advert's requirements, split into the ones the CV shows and the ones it does not. */
function JobMatch({ match }: { match: CvJobMatch }) {
  const palette = usePalette();
  const columns = [
    {
      title: 'Covered by your CV',
      items: match.met,
      empty: 'None of the advert’s requirements are clearly evidenced yet.',
      passed: true,
    },
    {
      title: 'Missing from your CV',
      items: match.missing,
      empty: 'Every requirement the advert names has something behind it.',
      passed: false,
    },
  ];
  return (
    <>
      <SectionHeader title="Match to the job advert" icon={{ ios: 'doc.text.magnifyingglass', android: 'find_in_page' }} />
      <Card style={styles.card}>
        {columns.map((column) => {
          const colors = toneColors(palette, column.passed ? 'green' : 'red');
          return (
            <View key={column.title} style={styles.matchColumn}>
              <Text style={[styles.matchTitle, { color: colors.fg }]}>{column.title}</Text>
              {column.items.length === 0 ? (
                <Text style={[styles.small, { color: palette.textSecondary }]}>{column.empty}</Text>
              ) : (
                column.items.map((item) => <CheckLine key={item} passed={column.passed} detail={item} />)
              )}
            </View>
          );
        })}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  checkLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  checkIcon: {
    marginTop: 3,
  },
  body: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
  },
  strong: {
    fontWeight: '600',
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  heroScore: {
    fontSize: 64,
    fontWeight: '800',
    letterSpacing: -2,
  },
  heroOutOf: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0,
  },
  heroLine: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: Spacing.one,
  },
  heroSmall: {
    fontSize: 13,
    lineHeight: 18,
  },
  heroAction: {
    marginTop: Spacing.three,
  },
  category: {
    gap: Spacing.two,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.three,
  },
  categoryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  categoryName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  categoryScore: {
    fontSize: 15,
    fontWeight: '700',
  },
  rewrite: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  rewriteNumber: {
    width: 16,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
  },
  rewriteBody: {
    flex: 1,
    gap: Spacing.two,
  },
  matchColumn: {
    gap: Spacing.two,
  },
  matchTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
});
