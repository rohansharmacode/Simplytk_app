import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Body, ShareBar, ToolCard } from '@/components/universities';
import { Card, Chip, Kicker, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  buildProgramme,
  GYM_ACCESS,
  MAX_DAYS,
  MIN_DAYS,
  patternLabel,
  TRAINING_GOALS,
  TRAINING_LEVELS,
  type GymAccess,
  type TrainingGoal,
  type TrainingLevel,
} from '@/lib/fitness/programme';
import { openSitePath } from '@/lib/web-pages';
import { hideSplash } from '@/lib/splash';

const DAYS = Array.from({ length: MAX_DAYS - MIN_DAYS + 1 }, (_, i) => MIN_DAYS + i);

const RELATED = [
  { path: '/one-rep-max', title: 'One-rep max', body: 'Turn the RPE targets into weights for the bar.' },
  { path: '/lift-log', title: 'Training log', body: 'Log the sets and see whether it is working.' },
  { path: '/tdee-calculator', title: 'TDEE and macros', body: 'Calories and macros for your training.' },
];

/** simplytk.com/programme-builder: four answers, a full training week. No AI: the same answers always give the same week. */
export default function ProgrammeBuilderScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [days, setDays] = useState(4);
  const [goal, setGoal] = useState<TrainingGoal>('general');
  const [level, setLevel] = useState<TrainingLevel>('intermediate');
  const [access, setAccess] = useState<GymAccess>('full-gym');
  const programme = useMemo(() => buildProgramme({ daysPerWeek: days, goal, level, access }), [days, goal, level, access]);
  const maxVolume = programme?.weeklyVolume[0]?.sets ?? 0;

  return (
    <Screen>
      <Title eyebrow="Health and fitness" title="Programme builder" subtitle="Four answers, a full training week." />

      <Card>
        <Kicker>Days a week</Kicker>
        <View style={styles.chips}>
          {DAYS.map((option) => (
            <Chip key={option} label={`${option} days`} selected={days === option} onPress={() => setDays(option)} />
          ))}
        </View>
        <Kicker>Goal</Kicker>
        <View style={styles.chips}>
          {TRAINING_GOALS.map((option) => (
            <Chip key={option.id} label={option.label} selected={goal === option.id} onPress={() => setGoal(option.id)} />
          ))}
        </View>
        <Kicker>Training age</Kicker>
        <View style={styles.chips}>
          {TRAINING_LEVELS.map((option) => (
            <Chip key={option.id} label={option.label} selected={level === option.id} onPress={() => setLevel(option.id)} />
          ))}
        </View>
        <Kicker>What you have</Kicker>
        <View style={styles.chips}>
          {GYM_ACCESS.map((option) => (
            <Chip key={option.id} label={option.label} selected={access === option.id} onPress={() => setAccess(option.id)} />
          ))}
        </View>
      </Card>

      {programme ? (
        <>
          {programme.sessions.map((session) => (
            <Card key={session.day}>
              <View style={styles.sessionHead}>
                <Text accessibilityLabel={`Day ${session.day}`} style={[styles.day, Tabular, { color: palette.tint }]}>
                  {session.day}
                </Text>
                <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
                  {session.name}
                </Text>
              </View>
              {session.exercises.map((exercise, index) => (
                <View key={`${exercise.name}-${index}`} style={[styles.exercise, index > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth }]}>
                  <View style={styles.flex}>
                    <Text style={[styles.exerciseName, { color: palette.text }]}>
                      {exercise.name}
                      {exercise.role === 'main' ? <Text style={{ color: palette.tint }}>{'  Main'}</Text> : null}
                    </Text>
                    <Text style={[styles.intensity, { color: palette.textSecondary }]}>{exercise.intensity}</Text>
                  </View>
                  <Text style={[styles.sets, Tabular, { color: palette.text }]}>{`${exercise.sets} x ${exercise.reps}`}</Text>
                </View>
              ))}
            </Card>
          ))}

          <Card>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              {programme.progression.title}
            </Text>
            <Body>{programme.progression.detail}</Body>
            <Body secondary>{`Backing off: ${programme.progression.deload}`}</Body>
          </Card>

          <Card>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              Weekly sets per movement
            </Text>
            <Body secondary>Pulling should be at least as high as pushing.</Body>
            {programme.weeklyVolume.map((row) => (
              <View key={row.pattern} accessible accessibilityLabel={`${patternLabel(row.pattern)}, ${row.sets} sets`} style={styles.volume}>
                <Text style={[styles.volumeLabel, { color: palette.textSecondary }]} numberOfLines={1}>
                  {patternLabel(row.pattern)}
                </Text>
                <View style={styles.flex}>
                  <ShareBar share={maxVolume > 0 ? row.sets / maxVolume : 0} />
                </View>
                <Text style={[styles.volumeSets, Tabular, { color: palette.text }]}>{row.sets}</Text>
              </View>
            ))}
          </Card>

          {programme.notes.map((note) => (
            <Body key={note} secondary>
              {note}
            </Body>
          ))}
        </>
      ) : null}

      <Kicker>Next</Kicker>
      {RELATED.map((tool) => (
        <ToolCard key={tool.path} label={tool.title} note={tool.body} onPress={() => openSitePath(tool.path, tool.title)} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  sessionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  day: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  heading: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  exercise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 15,
    fontWeight: '600',
  },
  intensity: {
    fontSize: 13,
  },
  sets: {
    fontSize: 15,
    fontWeight: '600',
  },
  volume: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  volumeLabel: {
    width: 116,
    fontSize: 13,
    textAlign: 'right',
  },
  volumeSets: {
    width: 28,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '700',
  },
});
