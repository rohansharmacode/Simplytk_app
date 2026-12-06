import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PracticeScroll, usePracticeScroll } from '@/components/admissions/practice-scroll';
import {
  ChipRow,
  DifficultyMarks,
  Footnote,
  InlineLink,
  ModuleChips,
  Note,
  NoteText,
  OptionList,
  QuestionText,
  TopicMeter,
  TopicStatusIcon,
  Verdict,
  WorkedSolution,
} from '@/components/admissions/question-view';
import { Text } from '@/components/text';
import { Button, Card, Chip, Empty, Group, Kicker, Row, Stat, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useAdmissionsProgress } from '@/hooks/use-admissions-progress';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';
import { openOutside } from '@/lib/open';
import { DIFFICULTY_OPTIONS, OFFICIAL_LINKS, parseQuestionParams, questionParams } from '@/lib/admissions/pages';
import {
  admissionsBank,
  filterQuestions,
  QUESTION_FILTER_LABELS,
  QUESTION_FILTERS,
  summariseTopics,
  TOPIC_STATUS_LABELS,
  type QuestionFilter,
} from '@/lib/admissions/practice';
import { admissionsModule, type AdmissionsModuleId } from '@/lib/admissions/types';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

/**
 * The ESAT and TMUA question bank (simplytk.com/admissions-questions): every module's
 * original questions, filtered by topic, difficulty and what was got wrong, one at a time
 * with a worked solution. What is answered stays on the phone.
 */
export default function AdmissionsQuestionsScreen() {
  const palette = usePalette();
  const raw = useLocalSearchParams<{ module?: string; topic?: string; difficulty?: string; show?: string }>();
  const { module: moduleId, topic, difficulty, show } = parseQuestionParams(raw);
  const module = admissionsModule(moduleId);
  const bank = admissionsBank(moduleId);
  const { progress, record } = useAdmissionsProgress();
  const page = usePracticeScroll();

  useFocusEffect(hideSplash);

  const setFilters = (next: { module: AdmissionsModuleId; topic?: string; difficulty?: number; show?: QuestionFilter }) => {
    const params = questionParams(next);
    // Every key is set, so a filter that is cleared is taken out of the params too.
    router.setParams({
      module: params.module,
      topic: params.topic,
      difficulty: params.difficulty,
      show: params.show,
    });
  };

  // The list is fixed when the filters change, not on every answer: a question answered
  // under "Not tried yet" must not vanish while its solution is being read.
  const filterKey = `${moduleId}|${topic ?? ''}|${difficulty ?? ''}|${show}`;
  const [list, setList] = useState<{ key: string; ids: string[] } | null>(null);
  const [position, setPosition] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  if (list?.key !== filterKey) {
    const ids = filterQuestions(bank, progress, { topic, difficulty, show }).map((question) => question.id);
    // Set during render, as React allows for state derived from props: React renders again
    // at once, so the old list never shows.
    setList({ key: filterKey, ids });
    setPosition(0);
    setChosen(null);
    setChecked(false);
  }

  const questions = useMemo(() => {
    const byId = new Map(bank.map((question) => [question.id, question]));
    return (list?.ids ?? []).flatMap((id) => {
      const question = byId.get(id);
      return question ? [question] : [];
    });
  }, [bank, list]);

  const index = Math.min(position, Math.max(0, questions.length - 1));
  const question = questions[index];

  const summaries = useMemo(() => summariseTopics(module, bank, progress), [module, bank, progress]);

  const move = (to: number) => {
    setPosition(to);
    setChosen(null);
    setChecked(false);
    page.revealAnchor();
  };

  const check = () => {
    if (!question || chosen == null) return;
    const right = chosen === question.answer;
    setChecked(true);
    if (right) hapticCorrect();
    else hapticWrong();
    record([{ questionId: question.id, correct: right }]);
  };

  return (
    <PracticeScroll scrollRef={page.scroll} onScroll={page.onScroll}>
      <Title
        eyebrow="Free ESAT and TMUA practice"
        title="Question bank"
        subtitle="Original questions for every module, each with a worked solution."
      />

      <ModuleChips value={moduleId} onChange={(value) => setFilters({ module: value })} />

      <View style={styles.filters}>
        <View style={styles.filter}>
          <Kicker>Topic</Kicker>
          <ChipRow>
            <Chip label="All topics" selected={!topic} onPress={() => setFilters({ module: moduleId, difficulty, show })} />
            {module.topics.map((name) => (
              <Chip
                key={name}
                label={name}
                selected={topic === name}
                onPress={() => setFilters({ module: moduleId, topic: name, difficulty, show })}
              />
            ))}
          </ChipRow>
        </View>
        <View style={styles.filter}>
          <Kicker>Difficulty</Kicker>
          <ChipRow>
            <Chip label="Any difficulty" selected={!difficulty} onPress={() => setFilters({ module: moduleId, topic, show })} />
            {DIFFICULTY_OPTIONS.map(([value, label]) => (
              <Chip
                key={value}
                label={label}
                selected={difficulty === value}
                onPress={() => setFilters({ module: moduleId, topic, difficulty: value, show })}
              />
            ))}
          </ChipRow>
        </View>
        <View style={styles.filter}>
          <Kicker>Show</Kicker>
          <ChipRow>
            {QUESTION_FILTERS.map((filter) => (
              <Chip
                key={filter}
                label={QUESTION_FILTER_LABELS[filter]}
                selected={show === filter}
                onPress={() => setFilters({ module: moduleId, topic, difficulty, show: filter })}
              />
            ))}
          </ChipRow>
        </View>
      </View>

      <View onLayout={page.onAnchorLayout}>
        {!question ? (
          <Empty
            title={
              show === 'wrong'
                ? 'Nothing wrong last time.'
                : show === 'new'
                  ? 'You have tried every question here.'
                  : 'Nothing matches those filters.'
            }
            action={<Button label="Clear the filters" onPress={() => setFilters({ module: moduleId })} />}
          />
        ) : (
          <Card>
            <View style={styles.questionHead}>
              <View style={styles.questionMeta}>
                <Text
                  accessibilityLabel={`Question ${index + 1} of ${questions.length}`}
                  style={[styles.count, Tabular, { color: palette.text }]}>
                  {index + 1}
                  <Text style={[styles.countOf, { color: palette.textSecondary }]}>{`/${questions.length}`}</Text>
                </Text>
                <View style={styles.flex}>
                  <Text style={[styles.topic, { color: palette.text }]} numberOfLines={2}>
                    {question.topic}
                  </Text>
                  <Text style={[styles.id, Tabular, { color: palette.faint }]}>{question.id}</Text>
                </View>
              </View>
              <DifficultyMarks difficulty={question.difficulty} />
            </View>

            <QuestionText text={question.stem} />

            <OptionList
              key={question.id}
              question={question}
              chosen={chosen}
              onChoose={setChosen}
              reveal={checked}
            />

            {checked ? (
              <View accessibilityLiveRegion="polite" style={styles.result}>
                {chosen === question.answer ? <Verdict right label="Correct" /> : <Verdict right={false} label="Not this time" />}
                <WorkedSolution question={question} />
              </View>
            ) : null}

            {checked ? (
              <View style={styles.actions}>
                <Button
                  label="Next question"
                  disabled={index >= questions.length - 1}
                  onPress={() => move(index + 1)}
                />
                {index > 0 ? <Button variant="secondary" label="Previous" onPress={() => move(index - 1)} /> : null}
              </View>
            ) : (
              <View style={styles.actions}>
                <Button label="Check answer" disabled={chosen == null} onPress={check} />
                <View style={styles.pair}>
                  <View style={styles.flex}>
                    <Button variant="secondary" label="Previous" disabled={index === 0} onPress={() => move(index - 1)} />
                  </View>
                  <View style={styles.flex}>
                    <Button
                      variant="secondary"
                      label="Skip"
                      disabled={index >= questions.length - 1}
                      onPress={() => move(index + 1)}
                    />
                  </View>
                </View>
              </View>
            )}
          </Card>
        )}
      </View>

      <Card>
        <Text accessibilityRole="header" style={[styles.moduleName, { color: palette.text }]}>
          {module.fullName}
        </Text>
        <View style={styles.stats}>
          <View style={styles.flex}>
            <Stat value={String(bank.length)} label="in bank" />
          </View>
          <View style={styles.flex}>
            <Stat value={String(module.paperQuestions)} label="in paper" />
          </View>
          <View style={styles.flex}>
            <Stat value={String(module.paperMinutes)} label="minutes" />
          </View>
        </View>
        <View style={styles.topics}>
          {summaries.map((summary) => {
            const selected = summary.topic === topic;
            const detail =
              summary.tried > 0 ? `${summary.right} of ${summary.tried} right` : `${summary.total} questions`;
            return (
              <Pressable
                key={summary.topic}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${summary.topic}, ${TOPIC_STATUS_LABELS[summary.status]}, ${detail}`}
                onPress={() => setFilters({ module: moduleId, topic: summary.topic })}
                style={({ pressed }) => [styles.topicRow, pressed && { backgroundColor: palette.muted }]}>
                  <TopicStatusIcon status={summary.status} />
                  <Text
                    numberOfLines={1}
                    style={[styles.topicName, { color: selected ? palette.tint : palette.text }]}>
                    {summary.topic}
                  </Text>
                  {summary.tried > 0 ? (
                    <TopicMeter status={summary.status} share={summary.right / summary.tried} width={40} />
                  ) : (
                    <Text style={[styles.topicCount, Tabular, { color: palette.textSecondary }]}>{summary.total}</Text>
                  )}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Group>
        <Row
          icon={{ ios: 'timer', android: 'timer' }}
          title="Timed sets"
          subtitle={`${module.fullName} against the clock`}
          chevron
          onPress={() => router.push({ pathname: '/admissions/timed', params: { module: moduleId } })}
        />
        <Row
          icon={{ ios: 'target', android: 'target' }}
          tone="green"
          title="Your study plan"
          subtitle="Every topic, weakest first"
          chevron
          onPress={() => router.push('/admissions/plan')}
        />
      </Group>

      <Note title="How to use the bank">
        <NoteText>
          Commit to an answer before you check: the tests are multiple choice with nothing taken off for a wrong
          answer, so deciding under doubt is part of the skill. Then read the worked solution even when you were
          right, because a slower method costs marks elsewhere in the paper. Come back with “Got wrong last time”
          until that list is empty.
        </NoteText>
      </Note>

      <Note title="What these questions are">
        <NoteText>
          Written for simplytk at the level of each specification. They are not past questions and not a forecast
          of what will come up. UAT-UK’s own free{' '}
          <InlineLink
            label="specifications, past papers and practice tests"
            onPress={() => void openOutside(OFFICIAL_LINKS.uatPrepare, 'browser')}
          />{' '}
          come first; use this bank for extra practice on the topics they show you are weak on. If you think a
          question or its answer is wrong, tell us on the{' '}
          <InlineLink label="contact page" onPress={() => openWebPage('/contact', 'Contact')} /> and quote the module
          and question number.
        </NoteText>
      </Note>

      <Footnote />
    </PracticeScroll>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  filters: {
    gap: Spacing.three,
  },
  filter: {
    gap: Spacing.two,
  },
  questionHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  questionMeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  count: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  countOf: {
    fontSize: 15,
    fontWeight: '500',
  },
  topic: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  id: {
    fontSize: 12,
  },
  result: {
    gap: Spacing.three,
  },
  actions: {
    gap: Spacing.two,
  },
  pair: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  moduleName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  stats: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  topics: {
    gap: 2,
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 40,
    paddingHorizontal: Spacing.two,
    marginHorizontal: -Spacing.two,
    borderRadius: 10,
  },
  topicName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  topicCount: {
    fontSize: 13,
  },
});
