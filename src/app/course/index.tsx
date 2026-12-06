import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { CourseDrillLink } from '@/components/tools/course-drill-link';
import { courseModuleIcon } from '@/components/tools/course-icons';
import { Card, Chip, Hero, HeroStats, IconTile, Kicker, onHero, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { bandsByQuestion, courseProgress, drillKey, moduleProgress, pickTrack, trackStats } from '@/lib/course';
import { getCourse, type CourseModuleSummary } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/** The interview course: a track per career, modules with questions an AI tutor marks. */
export default function CourseScreen() {
  const palette = usePalette();
  const router = useRouter();
  const params = useLocalSearchParams<{ track?: string }>();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getCourse);
  const [trackId, setTrackId] = useState<string | null>(params.track ?? null);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const tracks = data?.tracks ?? [];
  const track = pickTrack(tracks, trackId);
  const bands = useMemo(() => bandsByQuestion(data?.progress ?? []), [data]);
  const overall = courseProgress(tracks, bands);
  const questions = tracks.reduce((sum, t) => sum + trackStats(t).questions, 0);
  const stats = track ? trackStats(track) : null;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Course" title="Interview Course" subtitle="Quant, finance and consulting, marked by an AI tutor." />

      <Hero>
        <Kicker color={onHero.secondary}>Answer, get marked, try again</Kicker>
        <Text style={styles.heroBody}>
          Each module explains what interviewers test, then gives you real questions. The AI tutor marks your answer
          from 1 to 5 and nudges you without giving it away.
        </Text>
        <HeroStats
          stats={[
            { value: data ? String(overall.answered) : '–', label: 'Answered' },
            { value: data ? String(overall.ready) : '–', label: 'Interview-ready' },
            { value: data ? String(questions) : '–', label: 'Questions' },
          ]}
        />
      </Hero>

      <LoadState
        loaded={!!data}
        error={error}
        missing={missing}
        retry={refresh}
        web={{ path: '/interview-course', title: 'Interview Course' }}
      />

      {data && track && stats ? (
        <>
          <View style={styles.chips}>
            {tracks.map((option) => (
              <Chip key={option.id} label={option.label} selected={option.id === track.id} onPress={() => setTrackId(option.id)} />
            ))}
          </View>
          <Text style={[styles.stats, Tabular, { color: palette.text }]}>
            {`${stats.modules} modules · ${stats.questions} questions · ${stats.drills} drills linked`}
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{track.description}</Text>

          <SectionHeader title="Modules" count={track.modules.length} />
          {track.modules.map((module, index) => (
            <ModuleTile
              key={module.id}
              module={module}
              index={index}
              progress={moduleProgress(module.questionIds ?? [], bands)}
              onOpen={() => router.push({ pathname: '/course/[module]', params: { module: module.id } })}
            />
          ))}
        </>
      ) : null}
    </Screen>
  );
}

/** A module as the site's map shows it: its icon, title, first objective, progress and drills. */
function ModuleTile({
  module,
  index,
  progress,
  onOpen,
}: {
  module: CourseModuleSummary;
  index: number;
  progress: { answered: number; total: number };
  onOpen: () => void;
}) {
  const palette = usePalette();
  // Progress counts from the question ids; a site build without them shows none.
  const total = module.questionIds?.length ? progress.total : 0;
  const share = total ? progress.answered / total : 0;
  return (
    <Card style={styles.card}>
      {/* The tile opens the module; its drill links sit outside the button so VoiceOver reaches them. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Module ${index + 1}: ${module.title}. ${module.questionCount} questions${total ? `, ${progress.answered} answered` : ''}`}
        onPress={onOpen}
        style={({ pressed }) => [styles.tileButton, pressed && { opacity: 0.7 }]}>
        <View style={styles.tileHead}>
          <IconTile icon={courseModuleIcon(module.id)} />
          <View style={styles.flex}>
            <Kicker>{`Module ${index + 1} · ${module.questionCount} questions`}</Kicker>
            <Text style={[styles.moduleTitle, { color: palette.text }]}>{module.title}</Text>
          </View>
          {total ? (
            <Text style={[styles.count, Tabular, { color: palette.textSecondary }]}>
              <Text style={{ color: palette.text }}>{progress.answered}</Text>
              {`/${total}`}
            </Text>
          ) : null}
        </View>
        {module.objectives[0] ? (
          <Text style={[styles.objective, { color: palette.textSecondary }]} numberOfLines={2}>
            {module.objectives[0]}
          </Text>
        ) : null}
        {total ? (
          <View style={[styles.track, { backgroundColor: palette.raised }]}>
            <View style={[styles.fill, { backgroundColor: palette.tint, width: `${share * 100}%` }]} />
          </View>
        ) : null}
      </Pressable>
      {module.drills.length ? (
        <View style={styles.drills}>
          {module.drills.map((drill) => (
            <CourseDrillLink key={drillKey(drill)} drill={drill} />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  stats: {
    fontSize: 14,
    fontWeight: '600',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    gap: Spacing.three,
  },
  tileButton: {
    gap: Spacing.two,
  },
  tileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  count: {
    fontSize: 14,
    fontWeight: '600',
  },
  objective: {
    fontSize: 14,
    lineHeight: 19,
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
  },
  drills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingTop: Spacing.one,
  },
});
