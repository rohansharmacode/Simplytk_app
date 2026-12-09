import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import {
  DifficultyMarks,
  Figure,
  NoteCard,
  OptionList,
  QuestionText,
  SmallPrint,
  TopicMeter,
  TopicStatusIcon,
  WorkedSolution,
} from '@/components/universities';
import { Button, Card, Chip, Empty, Kicker, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  admissionsBank,
  filterQuestions,
  isQuestionFilter,
  QUESTION_FILTER_LABELS,
  QUESTION_FILTERS,
  summariseTopics,
  type QuestionFilter,
} from '@/lib/admissions/practice';
import { getAdmissionsProgress, useAdmissionsProgress } from '@/lib/admissions/progress';
import { ADMISSIONS_MODULES, admissionsModule, isAdmissionsModuleId, type AdmissionsModuleId } from '@/lib/admissions/types';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';
import { NON_AFFILIATION } from '@/lib/universities/imperial';
import { hideSplash } from '@/lib/splash';

const DIFFICULTIES = [
  [0, 'Any'],
  [1, '1, warm-up'],
  [2, '2'],
  [3, '3, typical'],
  [4, '4'],
  [5, '5, hardest'],
] as const;

const SHOW_OPTIONS = QUESTION_FILTERS.map((filter) => [filter, QUESTION_FILTER_LABELS[filter].replace(' questions', '').replace(' last time', '')] as const);

/** simplytk.com/admissions-questions: the ESAT and TMUA question bank, one question at a time. */
export default function QuestionBankScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const params = useLocalSearchParams<{ module?: string; topic?: string; difficulty?: string; show?: string }>();
  const [moduleId, setModuleId] = useState<AdmissionsModuleId>(isAdmissionsModuleId(params.module) ? params.module : 'esat_maths1');
  const module = admissionsModule(moduleId);
  const [topicChoice, setTopic] = useState<string | undefined>(params.topic);
  // A topic from another module's link is ignored rather than showing nothing.
  const topic = topicChoice && module.topics.includes(topicChoice) ? topicChoice : undefined;
  const initialDifficulty = Number(params.difficulty);
  const [difficulty, setDifficulty] = useState<number>(Number.isInteger(initialDifficulty) && initialDifficulty >= 1 && initialDifficulty <= 5 ? initialDifficulty : 0);
  const [show, setShow] = useState<QuestionFilter>(isQuestionFilter(params.show) ? params.show : 'all');

  const { progress, record } = useAdmissionsProgress();
  const bank = admissionsBank(moduleId);

  // The list is fixed when the filters change, not on every answer: a question answered
  // under "Not tried yet" must not vanish while the student reads its solution.
  const filterKey = `${moduleId}|${topic ?? ''}|${difficulty}|${show}`;
  const [list, setList] = useState<{ key: string; ids: string[] } | null>(null);
  const [position, setPosition] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  let ids = list?.ids;
  if (!list || list.key !== filterKey) {
    ids = filterQuestions(bank, getAdmissionsProgress(), { topic, difficulty: difficulty || undefined, show }).map((q) => q.id);
    setList({ key: filterKey, ids });
    setPosition(0);
    setChosen(null);
    setChecked(false);
  }
  const questions = useMemo(() => {
    const byId = new Map(bank.map((question) => [question.id, question]));
    return (ids ?? []).flatMap((id) => byId.get(id) ?? []);
  }, [bank, ids]);
  const index = Math.min(position, Math.max(0, questions.length - 1));
  const question = questions[index];

  const summaries = useMemo(() => summariseTopics(module, bank, progress), [module, bank, progress]);

  const move = (to: number) => {
    setPosition(to);
    setChosen(null);
    setChecked(false);
  };

  const check = () => {
    if (!question || chosen == null) return;
    const correct = chosen === question.answer;
    setChecked(true);
    if (correct) hapticCorrect();
    else hapticWrong();
    record([{ questionId: question.id, correct }]);
  };

  const clearFilters = () => {
    setTopic(undefined);
    setDifficulty(0);
    setShow('all');
  };

  return (
    <Screen>
      <Title eyebrow="Free ESAT and TMUA practice" title="Question bank" subtitle="Original questions for every module, each with a worked solution." />

      <View style={styles.section}>
        <Kicker>Module</Kicker>
        <View style={styles.chips}>
          {ADMISSIONS_MODULES.map((option) => (
            <Chip
              key={option.id}
              label={option.fullName}
              selected={option.id === moduleId}
              onPress={() => {
                setModuleId(option.id);
                setTopic(undefined);
              }}
            />
          ))}
        </View>
        <Kicker>Difficulty</Kicker>
        <View style={styles.chips}>
          {DIFFICULTIES.map(([value, label]) => (
            <Chip key={value} label={label} selected={difficulty === value} onPress={() => setDifficulty(value)} />
          ))}
        </View>
        <Segmented options={SHOW_OPTIONS} value={show} onChange={setShow} />
      </View>

      {!question ? (
        <Empty
          title={
            show === 'wrong'
              ? 'Nothing wrong last time.'
              : show === 'new'
                ? 'You have tried every question here.'
                : 'Nothing matches those filters.'
          }
          action={<Button label="Clear the filters" onPress={clearFilters} />}
        />
      ) : (
        <Card>
          <View style={styles.questionHead}>
            <Text style={[styles.count, Tabular, { color: palette.text }]}>
              {index + 1}
              <Text style={[styles.countOf, { color: palette.textSecondary }]}>{`/${questions.length}`}</Text>
            </Text>
            <View style={styles.flex}>
              <Text style={[styles.topic, { color: palette.text }]} numberOfLines={1}>
                {question.topic}
              </Text>
              <Text style={[styles.id, { color: palette.faint }]}>{question.id}</Text>
            </View>
            <DifficultyMarks difficulty={question.difficulty} />
          </View>
          <QuestionText text={question.stem} />
          <OptionList key={question.id} question={question} chosen={chosen} onChoose={setChosen} reveal={checked} />
          {checked ? (
            <>
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.verdict, { color: chosen === question.answer ? palette.success : palette.danger }]}>
                {chosen === question.answer ? 'Correct' : 'Not this time'}
              </Text>
              <WorkedSolution question={question} />
            </>
          ) : null}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: index === 0 }}
              disabled={index === 0}
              hitSlop={8}
              onPress={() => move(index - 1)}
              style={({ pressed }) => [styles.quiet, (pressed || index === 0) && { opacity: 0.4 }]}>
              <Text style={[styles.quietLabel, { color: palette.tint }]}>Previous</Text>
            </Pressable>
            <View style={styles.flex} />
            {checked ? (
              <Button label="Next question" disabled={index >= questions.length - 1} onPress={() => move(index + 1)} />
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: index >= questions.length - 1 }}
                  disabled={index >= questions.length - 1}
                  hitSlop={8}
                  onPress={() => move(index + 1)}
                  style={({ pressed }) => [styles.quiet, (pressed || index >= questions.length - 1) && { opacity: 0.4 }]}>
                  <Text style={[styles.quietLabel, { color: palette.textSecondary }]}>Skip</Text>
                </Pressable>
                <Button label="Check answer" disabled={chosen == null} onPress={check} />
              </>
            )}
          </View>
        </Card>
      )}

      <Card>
        <Text accessibilityRole="header" style={[styles.moduleName, { color: palette.text }]}>
          {module.fullName}
        </Text>
        <View style={styles.figures}>
          <Figure value={String(bank.length)} label="in bank" />
          <Figure value={String(module.paperQuestions)} label="in paper" />
          <Figure value={String(module.paperMinutes)} label="minutes" />
        </View>
        <Kicker>Topics</Kicker>
        <View style={styles.chips}>
          <Chip label="All topics" selected={!topic} onPress={() => setTopic(undefined)} />
        </View>
        {summaries.map((summary) => (
          <Pressable
            key={summary.topic}
            accessibilityRole="button"
            accessibilityState={{ selected: summary.topic === topic }}
            accessibilityLabel={`${summary.topic}, ${summary.tried > 0 ? `${summary.right} of ${summary.tried} right` : `${summary.total} questions`}`}
            onPress={() => setTopic(summary.topic)}
            style={({ pressed }) => [styles.topicRow, pressed && { opacity: 0.6 }]}>
            <TopicStatusIcon status={summary.status} />
            <Text
              numberOfLines={1}
              style={[styles.topicName, { color: summary.topic === topic ? palette.tint : palette.text }]}>
              {summary.topic}
            </Text>
            {summary.tried > 0 ? (
              <TopicMeter status={summary.status} share={summary.right / summary.tried} />
            ) : (
              <Text style={[styles.topicCount, Tabular, { color: palette.textSecondary }]}>{summary.total}</Text>
            )}
          </Pressable>
        ))}
        <View style={styles.links}>
          <Button
            variant="secondary"
            label="Timed sets"
            onPress={() => router.push({ pathname: '/universities/timed', params: { module: moduleId } })}
          />
          <Button variant="secondary" label="Your study plan" onPress={() => router.push('/universities/plan')} />
        </View>
      </Card>

      <NoteCard title="How to use the bank">
        Commit to an answer before you check: the tests are multiple choice with nothing taken off for a wrong answer, so
        deciding under doubt is part of the skill. Then read the worked solution even when you were right, because a
        slower method costs marks elsewhere in the paper. Come back with &quot;Got wrong last time&quot; until that list
        is empty.
      </NoteCard>
      <NoteCard title="What these questions are">
        Written for simplytk at the level of each specification. They are not past questions and not a forecast of what
        will come up. UAT-UK&apos;s own free specifications, past papers and practice tests come first; use this bank for
        extra practice on the topics they show you are weak on.
      </NoteCard>

      <SmallPrint>{`${NON_AFFILIATION} ESAT and TMUA are run by UAT-UK; all trade marks belong to their owners.`}</SmallPrint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  questionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  count: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  countOf: {
    fontSize: 15,
    fontWeight: '500',
  },
  flex: {
    flex: 1,
  },
  topic: {
    fontSize: 14,
    fontWeight: '600',
  },
  id: {
    fontSize: 12,
  },
  verdict: {
    fontSize: 15,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  quiet: {
    minHeight: 44,
    justifyContent: 'center',
  },
  quietLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  moduleName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  figures: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 44,
  },
  topicName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  topicCount: {
    fontSize: 13,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
});
