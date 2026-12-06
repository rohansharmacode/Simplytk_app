import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { SymbolView } from 'expo-symbols';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Hero, HeroStats, Kicker, onHero, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular, type Palette } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import {
  isLearnTrack,
  levelLabel,
  nodeCaption,
  trackStats,
  unitDone,
  type LearnTrackId,
  type LessonProgress,
  type LessonSummary,
  type NodeState,
  type TrackSummary,
} from '@/lib/learn';
import { getLearn, type LearnDay } from '@/lib/learn-api';
import { hideSplash } from '@/lib/splash';

const TRACK_KEY = 'learn:track';

function rememberedTrack(): LearnTrackId | null {
  try {
    const stored = Storage.getItemSync(TRACK_KEY);
    return isLearnTrack(stored) ? stored : null;
  } catch {
    return null;
  }
}

function rememberTrack(id: LearnTrackId) {
  try {
    Storage.setItemSync(TRACK_KEY, id);
  } catch {
    // The choice just doesn't persist.
  }
}

/** Learn Technicals: a path of short lessons per track, with XP, a week strip and reviews. */
export default function LearnScreen() {
  const palette = usePalette();
  const router = useRouter();
  const params = useLocalSearchParams<{ track?: string }>();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getLearn);
  const [picked, setPicked] = useState<LearnTrackId | null>(() =>
    isLearnTrack(params.track) ? params.track : rememberedTrack(),
  );
  // The clock the path's states are read against, moved on whenever the screen comes back.
  const [now, setNow] = useState(() => new Date());

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      setNow(new Date());
      void reload();
    }, [reload]),
  );

  // A link to /learn?track=quant (or the finish screen's way back) switches the track.
  const [linked, setLinked] = useState(params.track);
  if (params.track !== linked) {
    setLinked(params.track);
    if (isLearnTrack(params.track)) setPicked(params.track);
  }

  const trackId = picked ?? 'ib';
  const track = data?.tracks.find((t) => t.id === trackId) ?? data?.tracks[0];
  const progress = useMemo(() => new Map((data?.state.progress ?? []).map((row) => [row.lessonId, row])), [data]);
  const stats = useMemo(() => (track ? trackStats(track, progress, now) : null), [track, progress, now]);
  const nextLesson = useMemo(
    () => track?.units.flatMap((unit) => unit.lessons).find((lesson) => lesson.id === stats?.nextLessonId) ?? null,
    [track, stats],
  );

  const pick = (id: LearnTrackId) => {
    setPicked(id);
    rememberTrack(id);
  };

  const openLesson = (lessonId: string) => router.push({ pathname: '/learn/lesson/[lessonId]', params: { lessonId } });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Interview technicals" title="Learn technicals" subtitle="Interview technicals as short lessons, with spaced reviews." />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/learn', title: 'Learn technicals' }} />

      {data && track && stats ? (
        <>
          <View style={styles.trackPicker}>
            <Segmented
              options={data.tracks.map((t) => [t.id, t.shortLabel] as const)}
              value={track.id}
              onChange={(id) => pick(id)}
            />
            <Text style={[styles.body, { color: palette.textSecondary }]}>{track.description}</Text>
          </View>

          <Hero>
            <Kicker color={onHero.secondary}>{track.label}</Kicker>
            <Week days={data.week} />
            {stats.due.length > 0 ? (
              <Button
                variant="onHero"
                label={`Review ${stats.due.length} due`}
                icon={{ ios: 'arrow.counterclockwise', android: 'replay' }}
                onPress={() => router.push({ pathname: '/learn/review/[trackId]', params: { trackId: track.id } })}
              />
            ) : nextLesson ? (
              <Button
                variant="onHero"
                label={stats.done === 0 ? 'Start the first lesson' : 'Next lesson'}
                icon={{ ios: 'star.fill', android: 'star' }}
                onPress={() => openLesson(nextLesson.id)}
              />
            ) : null}
            {stats.due.length === 0 ? (
              <Text style={styles.heroNote}>{nextLesson ? `Nothing due · Next: ${nextLesson.title}` : 'Nothing due'}</Text>
            ) : null}
            <HeroStats
              stats={[
                { value: String(data.state.xpTotal), label: 'XP' },
                { value: String(data.state.xpWeek), label: 'XP this week' },
                { value: `${stats.done}/${stats.total}`, label: 'Lessons' },
              ]}
            />
          </Hero>

          {track.units.map((unit, index) => (
            <UnitSection
              key={`${track.id}:${unit.id}`}
              number={index + 1}
              unit={unit}
              states={stats.states}
              progress={progress}
              now={now}
              onOpen={openLesson}
            />
          ))}

          <View style={styles.end}>
            <SymbolView name={{ ios: 'flag.fill', android: 'flag', web: 'flag' }} tintColor={palette.textSecondary} size={18} />
            <Text style={[styles.endText, { color: palette.textSecondary }]}>{`End of the ${track.shortLabel} path`}</Text>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

/** The last seven days: a dot for each day with a finished lesson or review. */
function Week({ days }: { days: LearnDay[] }) {
  const learned = days.filter((day) => day.active).length;
  return (
    <View accessible accessibilityLabel={`Learned on ${learned} of the last 7 days`} style={styles.week}>
      {days.map((day) => (
        <View key={day.day} style={styles.weekDay}>
          <View
            style={[
              styles.weekDot,
              { backgroundColor: day.active ? onHero.text : day.today ? onHero.faint : onHero.fill },
            ]}
          />
          <Text style={[styles.weekLabel, { color: day.today ? onHero.text : onHero.secondary }, day.today && styles.bold]}>
            {day.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function UnitSection({
  number,
  unit,
  states,
  progress,
  now,
  onOpen,
}: {
  number: number;
  unit: TrackSummary['units'][number];
  states: Map<string, NodeState>;
  progress: Map<string, LessonProgress>;
  now: Date;
  onOpen: (lessonId: string) => void;
}) {
  const palette = usePalette();
  const done = unitDone(unit, progress);
  const complete = done === unit.lessons.length;
  const share = unit.lessons.length ? done / unit.lessons.length : 0;
  return (
    <View style={styles.unit}>
      <View style={styles.unitHead}>
        <View style={styles.unitKicker}>
          <Kicker>{`Unit ${number}`}</Kicker>
          {complete ? <Kicker color={palette.success}>Complete</Kicker> : null}
          <View style={styles.flex} />
          <Text style={[styles.unitCount, Tabular, { color: palette.textSecondary }]}>{`${done}/${unit.lessons.length} lessons`}</Text>
        </View>
        <Text accessibilityRole="header" style={[styles.unitTitle, { color: palette.text }]}>
          {unit.title}
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>{unit.description}</Text>
        <View style={[styles.bar, { backgroundColor: palette.raised }]}>
          <View
            style={[styles.barFill, { width: `${share * 100}%`, backgroundColor: complete ? palette.success : palette.tint }]}
          />
        </View>
      </View>
      <Card style={styles.path}>
        {unit.lessons.map((lesson, index) => {
          const state = states.get(lesson.id) ?? 'locked';
          const lit = (s: NodeState | undefined) => s === 'done' || s === 'due';
          const nextLit = index + 1 < unit.lessons.length && lit(state) && lit(states.get(unit.lessons[index + 1].id));
          return (
            <Fragment key={lesson.id}>
              <PathNode
                lesson={lesson}
                state={state}
                row={progress.get(lesson.id)}
                now={now}
                onOpen={onOpen}
              />
              {index + 1 < unit.lessons.length ? (
                <View style={[styles.thread, { backgroundColor: nextLit ? palette.successSoft : palette.hair }]} />
              ) : null}
            </Fragment>
          );
        })}
      </Card>
    </View>
  );
}

function nodeLook(state: NodeState, palette: Palette) {
  switch (state) {
    case 'next':
      return { bg: palette.tint, fg: palette.onTint, icon: { ios: 'star.fill', android: 'star', web: 'star' } as const };
    case 'done':
      return { bg: palette.successSoft, fg: palette.success, icon: { ios: 'checkmark', android: 'check', web: 'check' } as const };
    case 'due':
      return {
        bg: palette.warningSoft,
        fg: palette.warning,
        icon: { ios: 'arrow.counterclockwise', android: 'replay', web: 'replay' } as const,
      };
    default:
      return { bg: palette.raised, fg: palette.faint, icon: { ios: 'lock.fill', android: 'lock', web: 'lock' } as const };
  }
}

function PathNode({
  lesson,
  state,
  row,
  now,
  onOpen,
}: {
  lesson: LessonSummary;
  state: NodeState;
  row: LessonProgress | undefined;
  now: Date;
  onOpen: (lessonId: string) => void;
}) {
  const palette = usePalette();
  const look = nodeLook(state, palette);
  const caption = nodeCaption(state, lesson, row, now);
  const locked = state === 'locked';
  const action = state === 'next' ? 'start' : state === 'due' ? 'review' : 'practise again';
  const label = locked
    ? `${lesson.title}, locked`
    : `${lesson.title}${row && row.level > 0 ? `, level ${row.level}, ${levelLabel(row.level)}` : ''}: ${action}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={locked ? 'Finish the lessons before it first' : caption}
      accessibilityState={{ disabled: locked }}
      disabled={locked}
      onPress={() => onOpen(lesson.id)}
      style={({ pressed }) => [styles.node, locked && styles.locked, pressed && styles.pressed]}>
      <View style={[styles.circle, { backgroundColor: look.bg }]}>
        <SymbolView name={look.icon} tintColor={look.fg} size={20} weight="semibold" />
      </View>
      <View style={styles.nodeText}>
        <Text style={[styles.nodeTitle, { color: palette.text }]}>{lesson.title}</Text>
        <Text style={[styles.nodeCaption, { color: state === 'due' ? palette.warning : palette.textSecondary }]}>{caption}</Text>
      </View>
      {state === 'next' ? (
        <View style={[styles.start, { backgroundColor: palette.tintSoft }]}>
          <Text style={[styles.startText, { color: palette.tint }]}>Start</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  trackPicker: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  heroNote: {
    color: onHero.secondary,
    fontSize: 14,
    lineHeight: 19,
  },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekDay: {
    alignItems: 'center',
    gap: 6,
    minWidth: 24,
  },
  weekDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  weekLabel: {
    fontSize: 12,
  },
  bold: {
    fontWeight: '700',
  },
  unit: {
    gap: Spacing.three,
  },
  unitHead: {
    gap: Spacing.one,
  },
  unitKicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  unitCount: {
    fontSize: 13,
  },
  unitTitle: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  bar: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: Spacing.two,
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
  },
  path: {
    gap: 0,
    paddingVertical: Spacing.three,
  },
  node: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.one,
  },
  locked: {
    opacity: 0.6,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  circle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thread: {
    width: 3,
    height: Spacing.four,
    borderRadius: 2,
    marginLeft: 24 - 1.5,
  },
  nodeText: {
    flex: 1,
    gap: 2,
  },
  nodeTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  nodeCaption: {
    fontSize: 13,
    lineHeight: 18,
  },
  start: {
    borderRadius: 999,
    paddingHorizontal: 12,
    minHeight: 28,
    justifyContent: 'center',
  },
  startText: {
    fontSize: 13,
    fontWeight: '600',
  },
  end: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.four,
  },
  endText: {
    fontSize: 14,
  },
});
