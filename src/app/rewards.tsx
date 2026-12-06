import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { LoadState } from '@/components/load-state';
import { Bar, ReadinessCard } from '@/components/progress-panels';
import { Text } from '@/components/text';
import { Button, Card, Hero, Kicker, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { refreshDaily, useDaily } from '@/lib/daily/store';
import { progressFrom } from '@/lib/dashboard/progress';
import { REWARD_STAGES, stageIndex } from '@/lib/dashboard/rewards';
import { getProgress } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/**
 * simplytk.com/rewards: four stages, from Cooked to Goat, set by the application readiness
 * score. Shows the student's stage, the points to the next one, every stage, today's
 * challenge and how the score is made.
 */
export default function RewardsScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { streak } = useDaily();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getProgress);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void refreshDaily();
      void reload();
    }, [reload]),
  );

  const summary = data ? progressFrom(data) : null;
  const current = summary ? stageIndex(summary.stage.id) : -1;
  const played = !!streak?.playedToday;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Rewards" title="From Cooked to Goat" subtitle="Four stages, set by your readiness score. Every tool you use moves you up." />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} />

      {summary ? (
        <Hero>
          <Kicker color={palette.tint}>Your stage</Kicker>
          <Text style={[styles.stage, { color: palette.text }, Tabular]}>
            {summary.stage.label}
            <Text style={[styles.stageScore, { color: palette.textSecondary }]}>{`  ${summary.readiness.score}/100`}</Text>
          </Text>
          <Bar
            value={summary.stageProgress}
            color={palette.text}
            label={summary.nextStage ? `Progress to ${summary.nextStage.stage.label}` : 'Progress through Goat'}
          />
          <Text style={[styles.heroBody, { color: palette.textSecondary }]}>
            {summary.nextStage
              ? `${summary.nextStage.points} ${summary.nextStage.points === 1 ? 'point' : 'points'} to ${summary.nextStage.stage.label}.`
              : 'The top stage. Keep your tracks topped up to stay here.'}
          </Text>
        </Hero>
      ) : null}

      <Card style={styles.card}>
        <Kicker color={palette.tint}>Today’s challenge</Kicker>
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          {played ? 'Done for today. Back tomorrow.' : '20 questions, the same for everyone.'}
        </Text>
        {streak && streak.current > 0 ? (
          <Text style={[styles.note, Tabular, { color: palette.textSecondary }]}>{streak.current} day streak</Text>
        ) : null}
        <Button
          variant={played ? 'secondary' : 'primary'}
          label={played ? 'See today’s board' : 'Play today’s'}
          onPress={() => router.push(played ? '/ranks?board=daily' : '/daily')}
        />
      </Card>

      <View style={styles.stages}>
        {REWARD_STAGES.map((stage, index) => {
          const reached = current >= 0 && index <= current;
          const here = index === current;
          return (
            <Card key={stage.id} style={[styles.card, here && { borderColor: palette.tint, borderWidth: 2 }]}>
              <View style={styles.stageHead}>
                <Text style={[styles.cardTitle, { color: reached ? palette.text : palette.textSecondary }]}>{stage.label}</Text>
                <Text style={[styles.note, Tabular, { color: here ? palette.tint : palette.faint }]}>
                  {here ? 'You are here' : `${stage.min} to ${stage.max}`}
                </Text>
              </View>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{stage.description}</Text>
            </Card>
          );
        })}
      </View>

      {summary ? <ReadinessCard summary={summary} /> : null}

      <Card style={styles.card}>
        <Kicker>How it works</Kicker>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Your stage comes from your application readiness score, out of 100, built from the drills, CV scores and
          applications you have done.
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Cooked runs to 24, Mid from 25 to 74, Cracked from 75 to 94 and Goat from 95. Cracked is the top quarter of the
          scale.
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          The tracks you chose count double, so the quickest way up is the next step on one of those.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -1,
  },
  stageScore: {
    fontSize: 17,
    fontWeight: '500',
    letterSpacing: 0,
  },
  heroBody: {
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    gap: Spacing.two,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  stageHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  stages: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
});
