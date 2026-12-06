import { SymbolView } from 'expo-symbols';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LoadState } from '@/components/load-state';
import { Text, TextInput } from '@/components/text';
import { courseDrillIcon, courseModuleIcon } from '@/components/tools/course-icons';
import { Button, Card, Group, IconTile, Kicker, Pill, Row, Screen, SectionHeader } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import {
  bandLabel,
  bandsByQuestion,
  bandTone,
  canAsk,
  coursePathFor,
  DIFFICULTY_LABELS,
  drillKey,
  moduleProgress,
  withBand,
} from '@/lib/course';
import { courseCopyFor, type CourseCopy } from '@/lib/interviews/university';
import { askTutor, getCourse, getCourseModule, revealSolution, type CourseModule, type TutorResult } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

async function loadModule(id: string) {
  const [module, course] = await Promise.all([getCourseModule(id), getCourse()]);
  return { module, progress: course.progress };
}

const DIFFICULTY_TONES = { easy: 'green', medium: 'amber', hard: 'red' } as const;

/** One course module: the concept, the questions with an answer box and the tutor, then the drills. */
export default function CourseModuleScreen() {
  const palette = usePalette();
  const { module: moduleId } = useLocalSearchParams<{ module: string }>();
  const { data, error, missing, refreshing, refresh, setData } = useLoad(() => loadModule(moduleId), moduleId);
  const [open, setOpen] = useState<string | null>(null);

  useFocusEffect(hideSplash);

  const copy = courseCopyFor(moduleId);
  const bands = useMemo(() => bandsByQuestion(data?.progress ?? []), [data]);
  const module: CourseModule | undefined = data?.module;
  const progress = module ? moduleProgress(module.questions.map((q) => q.id), bands) : null;

  // The site keeps one mark per question, the latest, so a new one replaces the old.
  const marked = useCallback(
    (questionId: string, band: number) =>
      setData((current) => current && { ...current, progress: withBand(current.progress, questionId, band) }),
    [setData],
  );

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {/* The module's title is the page's own heading; the bar stays clear, as on an album page in Music. */}
      <Stack.Screen options={{ title: '' }} />
      <LoadState
        loaded={!!module}
        error={error}
        missing={missing}
        retry={refresh}
        web={copy.web}
      />

      {module && progress ? (
        <>
          <View style={styles.head}>
            <IconTile icon={courseModuleIcon(module.id)} size={44} />
            <View style={styles.flex}>
              <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
                {module.title}
              </Text>
              <Text style={[styles.meta, Tabular, { color: palette.textSecondary }]}>
                {`${progress.answered} of ${progress.total} answered · ${progress.ready} interview-ready`}
              </Text>
            </View>
          </View>

          <Card style={styles.card}>
            <Kicker>Concept</Kicker>
            <Text selectable style={[styles.body, { color: palette.text }]}>
              {module.explainer}
            </Text>
          </Card>

          {module.objectives.length ? (
            <Card style={styles.card}>
              <Kicker>You will be able to</Kicker>
              {module.objectives.map((objective) => (
                <View key={objective} style={styles.objective}>
                  <SymbolView
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    tintColor={palette.tint}
                    size={13}
                    style={styles.objectiveIcon}
                  />
                  <Text style={[styles.objectiveText, { color: palette.textSecondary }]}>{objective}</Text>
                </View>
              ))}
            </Card>
          ) : null}

          <SectionHeader title="Questions" count={module.questions.length} />
          {module.questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              index={index + 1}
              question={question}
              copy={copy}
              band={bands.get(question.id) ?? null}
              open={open === question.id}
              onToggle={() => setOpen((current) => (current === question.id ? null : question.id))}
              onMarked={(band) => marked(question.id, band)}
            />
          ))}

          {module.drills.length ? (
            <>
              <SectionHeader title="Train the skill" />
              <Group>
                {module.drills.map((drill) => (
                  <Row
                    key={drillKey(drill)}
                    icon={courseDrillIcon(drill.to)}
                    title={drill.label}
                    chevron
                    onPress={() => openSitePath(coursePathFor(drill), drill.label)}
                  />
                ))}
              </Group>
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function QuestionCard({
  index,
  question,
  copy,
  band,
  open,
  onToggle,
  onMarked,
}: {
  index: number;
  question: CourseModule['questions'][number];
  copy: CourseCopy;
  band: number | null;
  open: boolean;
  onToggle: () => void;
  onMarked: (band: number) => void;
}) {
  const palette = usePalette();
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<TutorResult | null>(null);
  const [solution, setSolution] = useState<string | null>(null);
  const tutor = useRun();
  const reveal = useRun();
  const attempted = result !== null || band !== null;

  async function ask() {
    const marked = await tutor.run(() => askTutor(question.id, answer));
    if (!marked) return;
    setResult(marked);
    onMarked(marked.band);
  }

  async function show() {
    const shown = await reveal.run(() => revealSolution(question.id, !attempted));
    if (shown) setSolution(shown.solution);
  }

  return (
    <Card style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Question ${index}, ${DIFFICULTY_LABELS[question.difficulty]}${band !== null ? `, ${bandLabel(band)}` : ''}: ${question.prompt}`}
        accessibilityHint={open ? 'Closes the answer box' : 'Opens a box to answer it'}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => [styles.questionHead, pressed && { opacity: 0.7 }]}>
        <View style={styles.pills}>
          <Pill label={DIFFICULTY_LABELS[question.difficulty]} tone={DIFFICULTY_TONES[question.difficulty]} />
          {band !== null ? <Pill label={bandLabel(band)} tone={bandTone(band)} /> : null}
        </View>
        <Text style={[styles.prompt, { color: palette.text }]}>{`${index}. ${question.prompt}`}</Text>
      </Pressable>

      {open ? (
        <>
          <TextInput
            accessibilityLabel={`Your answer to question ${index}`}
            placeholder={copy.answerPlaceholder}
            placeholderTextColor={palette.faint}
            multiline
            value={answer}
            onChangeText={setAnswer}
            style={[styles.answer, { color: palette.text, backgroundColor: palette.raised }]}
          />
          <Button
            label="Get AI feedback"
            icon={{ ios: 'sparkles', android: 'auto_awesome' }}
            busy={tutor.busy}
            disabled={!canAsk(answer)}
            onPress={() => void ask()}
          />
          {!solution ? (
            <Button
              variant="secondary"
              label={attempted ? 'Show solution' : 'Give up, show solution'}
              busy={reveal.busy}
              onPress={() => void show()}
            />
          ) : null}
          {tutor.error ? <Text style={[styles.body, { color: palette.danger }]}>{tutor.error}</Text> : null}
          {reveal.error ? <Text style={[styles.body, { color: palette.danger }]}>{reveal.error}</Text> : null}

          {result ? (
            <View style={[styles.feedback, { backgroundColor: palette.tintSoft }]}>
              <Text style={[styles.band, { color: palette.tint }]}>{`Band ${result.band}/5 · ${bandLabel(result.band)}`}</Text>
              <Text style={[styles.body, { color: palette.text }]}>{result.feedback}</Text>
              {result.socraticQuestion ? (
                <Text style={[styles.body, styles.strong, { color: palette.text }]}>{`Think about this: ${result.socraticQuestion}`}</Text>
              ) : null}
              {result.hint ? <Text style={[styles.body, { color: palette.textSecondary }]}>{`Hint: ${result.hint}`}</Text> : null}
            </View>
          ) : null}

          {solution ? (
            <View style={[styles.feedback, { backgroundColor: palette.raised }]}>
              <Text style={[styles.band, { color: palette.text }]}>{copy.solutionHeading}</Text>
              <Text selectable style={[styles.body, { color: palette.text }]}>
                {solution}
              </Text>
            </View>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  title: {
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  meta: {
    fontSize: 14,
  },
  card: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  strong: {
    fontWeight: '600',
  },
  objective: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  objectiveIcon: {
    marginTop: 4,
  },
  objectiveText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  questionHead: {
    gap: Spacing.three,
  },
  prompt: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  answer: {
    minHeight: 110,
    borderRadius: 12,
    padding: Spacing.three,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  feedback: {
    borderRadius: 12,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  band: {
    fontSize: 14,
    fontWeight: '700',
  },
});
