import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView, type SFSymbol, type AndroidSymbol } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button, Card, Kicker, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  dueLessons,
  LEARN_TRACK_IDS,
  nodeStates,
  type LearnTrackId,
  type LessonProgress,
  type NodeState,
  type TrackSummary,
} from '@/lib/learn/engine';
import { isTrackId, trackSummary } from '@/lib/learn';
import { learnState, type LearnState } from '@/lib/learn/record';
import { readLearn, rememberedTrack, rememberTrack } from '@/lib/learn/store';
import { LEARN_TRACK_SUMMARIES } from '@/lib/learn/summaries';
import { nodeCaption, nodeLabel, weekStrip } from '@/lib/learn/wording';
import { hideSplash } from '@/lib/splash';

/** Horizontal drift of the nodes down the path, in a slow wave, as on the site. */
const WAVE = [0, 28, 44, 28, 0, -28, -44, -28];
const NODE = 60;

/**
 * Learn technicals: IB, asset management, FICC and quant as short lessons on a path, with
 * spaced reviews and XP, the same course as simplytk.com/learn. Progress is kept on this
 * phone (src/lib/learn/record.ts says why).
 */
export default function LearnScreen() {
  const params = useLocalSearchParams<{ track?: string }>();
  const [trackId, setTrackId] = useState<LearnTrackId>(() =>
    isTrackId(params.track) ? params.track : (rememberedTrack() ?? 'ib'),
  );
  const [state, setState] = useState<LearnState>(() => learnState(readLearn()));

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      setState(learnState(readLearn()));
    }, []),
  );

  const pick = (id: LearnTrackId) => {
    setTrackId(id);
    rememberTrack(id);
  };

  const track = trackSummary(trackId);
  const progress = useMemo(() => new Map(state.progress.map((row) => [row.lessonId, row])), [state]);

  return (
    <Screen>
      <Title eyebrow="Interview technicals" title="Learn technicals" subtitle="Interview technicals as short lessons, with spaced reviews." />
      <Segmented
        options={LEARN_TRACK_IDS.map((id) => [id, LEARN_TRACK_SUMMARIES.find((t) => t.id === id)?.shortLabel ?? id] as const)}
        value={trackId}
        onChange={pick}
      />
      <TrackPanel key={track.id} track={track} state={state} progress={progress} />
    </Screen>
  );
}

function TrackPanel({ track, state, progress }: { track: TrackSummary; state: LearnState; progress: Map<string, LessonProgress> }) {
  const palette = usePalette();
  const now = new Date();
  const states = nodeStates(track, progress, now);
  const ids = track.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
  const idSet = new Set(ids);
  const due = dueLessons(state.progress.filter((row) => idSet.has(row.lessonId)), now);
  const done = ids.filter((id) => (progress.get(id)?.level ?? 0) > 0).length;
  const week = weekStrip(state.activeDays, now);
  let nodeIndex = 0;

  return (
    <>
      <Text style={[styles.description, { color: palette.textSecondary }]}>{track.description}</Text>
      <Card>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={[styles.statValue, Tabular, { color: palette.text }]}>
              {state.xpTotal}
              <Text style={[styles.statUnit, { color: palette.textSecondary }]}> XP</Text>
            </Text>
            <Text style={[styles.statLabel, Tabular, { color: palette.textSecondary }]}>{`${state.xpWeek} this week`}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statValue, Tabular, { color: palette.text }]}>
              {done}
              <Text style={[styles.statUnit, { color: palette.textSecondary }]}>{`/${ids.length} lessons`}</Text>
            </Text>
            <View
              style={[styles.meter, { backgroundColor: palette.raised }]}
              accessibilityRole="progressbar"
              accessibilityLabel="Lessons finished in this track"
              accessibilityValue={{ min: 0, max: ids.length, now: done }}>
              <View style={[styles.meterFill, { backgroundColor: palette.tint, width: `${ids.length ? (done / ids.length) * 100 : 0}%` }]} />
            </View>
          </View>
        </View>
        <View style={styles.week} accessible accessibilityLabel={`Learned on ${week.filter((day) => day.active).length} of the last 7 days`}>
          {week.map((day) => (
            <View key={day.key} style={styles.day}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: day.active ? palette.success : day.today ? palette.tintSoft : palette.raised },
                ]}
              />
              <Text style={[styles.dayLabel, { color: day.today ? palette.text : palette.textSecondary }]}>{day.label}</Text>
            </View>
          ))}
        </View>
        {due.length > 0 ? (
          <Button
            label={`Review ${due.length} due`}
            icon={{ ios: 'arrow.counterclockwise', android: 'replay' }}
            onPress={() => router.push({ pathname: '/learn/review/[trackId]', params: { trackId: track.id } })}
          />
        ) : (
          <Text style={[styles.nothing, { color: palette.textSecondary }]}>Nothing due</Text>
        )}
      </Card>

      {track.units.map((unit, unitIndex) => {
        const unitDone = unit.lessons.filter((lesson) => (progress.get(lesson.id)?.level ?? 0) > 0).length;
        const complete = unitDone === unit.lessons.length;
        return (
          <View key={unit.id} style={styles.unit}>
            <View style={styles.unitHead}>
              <View style={styles.unitKicker}>
                <Kicker>{`Unit ${unitIndex + 1}`}</Kicker>
                {complete ? <Kicker color={palette.success}>Complete</Kicker> : null}
                <View style={styles.flex} />
                <Kicker>{`${unitDone}/${unit.lessons.length} lessons`}</Kicker>
              </View>
              <Text accessibilityRole="header" style={[styles.unitTitle, { color: palette.text }]}>
                {unit.title}
              </Text>
              <Text style={[styles.description, { color: palette.textSecondary }]}>{unit.description}</Text>
              <View style={[styles.unitBar, { backgroundColor: palette.raised }]}>
                <View
                  style={[
                    styles.meterFill,
                    { backgroundColor: complete ? palette.success : palette.tint, width: `${(unitDone / unit.lessons.length) * 100}%` },
                  ]}
                />
              </View>
            </View>
            <View style={styles.path}>
              {unit.lessons.map((lesson) => {
                const offset = WAVE[nodeIndex++ % WAVE.length];
                const nodeState = states.get(lesson.id) ?? 'locked';
                return (
                  <PathNode
                    key={lesson.id}
                    title={lesson.title}
                    state={nodeState}
                    row={progress.get(lesson.id) ?? null}
                    caption={nodeCaption(nodeState, lesson.exerciseCount, progress.get(lesson.id) ?? null, now)}
                    offset={offset}
                    onPress={() => router.push({ pathname: '/learn/lesson/[lessonId]', params: { lessonId: lesson.id } })}
                  />
                );
              })}
            </View>
          </View>
        );
      })}
      <View style={styles.end}>
        <SymbolView name={{ ios: 'flag', android: 'flag', web: 'flag' }} tintColor={palette.textSecondary} size={20} />
        <Text style={[styles.description, { color: palette.textSecondary }]}>{`End of the ${track.shortLabel} path`}</Text>
      </View>
    </>
  );
}

const NODE_ICON: Record<NodeState, { ios: SFSymbol; android: AndroidSymbol }> = {
  locked: { ios: 'lock.fill', android: 'lock' },
  next: { ios: 'star.fill', android: 'star' },
  started: { ios: 'star.fill', android: 'star' },
  done: { ios: 'checkmark', android: 'check' },
  due: { ios: 'arrow.counterclockwise', android: 'replay' },
};

function PathNode({
  title,
  state,
  row,
  caption,
  offset,
  onPress,
}: {
  title: string;
  state: NodeState;
  row: LessonProgress | null;
  caption: string;
  offset: number;
  onPress: () => void;
}) {
  const palette = usePalette();
  const fill =
    state === 'locked' ? palette.raised : state === 'done' ? palette.success : state === 'due' ? palette.warning : palette.tint;
  const ink = state === 'locked' ? palette.textSecondary : palette.onTint;
  const level = row?.level ?? 0;
  // The title sits on the side facing the middle, where there is more room.
  const labelLeft = offset > 0;
  const icon = NODE_ICON[state];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={nodeLabel(title, state)}
      accessibilityState={{ disabled: state === 'locked' }}
      disabled={state === 'locked'}
      onPress={onPress}
      style={({ pressed }) => [styles.nodeRow, state === 'locked' && { opacity: 0.7 }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <View style={[styles.node, { backgroundColor: fill, marginLeft: offset - NODE / 2 }]}>
        <SymbolView name={{ ...icon, web: icon.android }} tintColor={ink} size={24} />
        {level > 0 && state !== 'next' ? (
          <View style={[styles.badge, { backgroundColor: palette.warning, borderColor: palette.background }]}>
            <Text style={[styles.badgeText, Tabular, { color: palette.onTint }]}>{level}</Text>
          </View>
        ) : null}
      </View>
      <View
        style={[
          styles.label,
          labelLeft
            ? { right: '50%', marginRight: -offset + NODE / 2 + Spacing.three, left: 0, alignItems: 'flex-end' }
            : { left: '50%', marginLeft: offset + NODE / 2 + Spacing.three, right: 0 },
        ]}>
        <Text style={[styles.nodeTitle, { color: palette.text, textAlign: labelLeft ? 'right' : 'left' }]} numberOfLines={3}>
          {title}
        </Text>
        {state === 'next' ? <Text style={[styles.start, { color: palette.tint }]}>Start</Text> : null}
        {caption ? (
          <Text style={[styles.caption, { color: palette.textSecondary, textAlign: labelLeft ? 'right' : 'left' }]}>{caption}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  description: { fontSize: 14, lineHeight: 20 },
  stats: { flexDirection: 'row', gap: Spacing.five },
  stat: { gap: 4 },
  statValue: { fontSize: 24, fontWeight: '700', letterSpacing: -0.6 },
  statUnit: { fontSize: 14, fontWeight: '500', letterSpacing: 0 },
  statLabel: { fontSize: 12 },
  meter: { height: 6, width: 96, borderRadius: 3, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 3 },
  week: { flexDirection: 'row', gap: Spacing.three },
  day: { alignItems: 'center', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dayLabel: { fontSize: 10 },
  nothing: { fontSize: 14 },
  unit: { gap: Spacing.four },
  unitHead: { gap: Spacing.one },
  unitKicker: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  unitTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  unitBar: { height: 4, borderRadius: 2, overflow: 'hidden', marginTop: Spacing.two },
  path: { gap: Spacing.five, paddingVertical: Spacing.three },
  nodeRow: { height: NODE, justifyContent: 'center' },
  node: {
    position: 'absolute',
    left: '50%',
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  label: { position: 'absolute', gap: 2 },
  nodeTitle: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  start: { fontSize: 12, fontWeight: '700' },
  caption: { fontSize: 12 },
  end: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.four },
});
