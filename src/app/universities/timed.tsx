import { router, Stack, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import {
  Bullets,
  DifficultyMarks,
  NoteCard,
  OfficialLink,
  OptionList,
  OPTION_LETTERS,
  QuestionText,
  ShareBar,
  SmallPrint,
  WorkedSolution,
} from '@/components/universities';
import { Button, Card, Chip, Hero, Kicker, onHero, Screen, Title } from '@/components/ui';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  ADMISSIONS_SET_KINDS,
  ADMISSIONS_SET_LABELS,
  admissionsBank,
  admissionsSetMinutes,
  buildAdmissionsSet,
  formatClock,
  isAdmissionsSetKind,
  markAdmissionsSet,
  type AdmissionsSetKind,
} from '@/lib/admissions/practice';
import { recordAdmissionsAnswers } from '@/lib/admissions/progress';
import {
  answersToRecord,
  blanksLine,
  newSeed,
  resultLine,
  secondsLeft as secondsLeftUntil,
  SET_BLURBS,
  SET_RULES,
  setSize,
  weakestTopic,
  type TimedSetResult,
} from '@/lib/admissions/timed';
import { ADMISSIONS_MODULES, admissionsModule, isAdmissionsModuleId, type AdmissionsModule, type AdmissionsModuleId, type AdmissionsQuestion } from '@/lib/admissions/types';
import { hapticFinished } from '@/lib/haptics';
import { NON_AFFILIATION, OFFICIAL_LINKS } from '@/lib/universities/imperial';
import { hideSplash } from '@/lib/splash';

type Sitting = {
  module: AdmissionsModule;
  kind: AdmissionsSetKind;
  questions: AdmissionsQuestion[];
  minutes: number;
  result: TimedSetResult | null;
};

/** simplytk.com/admissions-timed: ESAT and TMUA sets against the clock, marked by topic. */
export default function TimedSetsScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const params = useLocalSearchParams<{ module?: string; set?: string }>();
  const [moduleId, setModuleId] = useState<AdmissionsModuleId>(isAdmissionsModuleId(params.module) ? params.module : 'esat_maths1');
  const [kind, setKind] = useState<AdmissionsSetKind>(isAdmissionsSetKind(params.set) ? params.set : 'check');
  const module = admissionsModule(moduleId);
  const bank = admissionsBank(moduleId);
  const [sitting, setSitting] = useState<Sitting | null>(null);

  const start = () => {
    const questions = buildAdmissionsSet(module, bank, kind, newSeed());
    if (questions.length === 0) return;
    setSitting({ module, kind, questions, minutes: admissionsSetMinutes(module, questions.length), result: null });
  };

  const finish = useCallback(
    (result: TimedSetResult) => {
      if (!sitting || sitting.result) return;
      recordAdmissionsAnswers(answersToRecord(sitting.questions, result.answers));
      setSitting({ ...sitting, result });
      hapticFinished();
    },
    [sitting],
  );

  if (sitting && !sitting.result) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
        <Runner sitting={sitting} onFinish={finish} />
      </>
    );
  }

  if (sitting?.result) {
    return <Review sitting={sitting} result={sitting.result} onAgain={() => setSitting(null)} />;
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, gestureEnabled: true }} />
      <Title eyebrow="Free ESAT and TMUA practice" title="Timed sets" subtitle="Test-style sets against the clock, marked by topic." />

      <View style={styles.section}>
        <Kicker>1 · Module</Kicker>
        <View style={styles.chips}>
          {ADMISSIONS_MODULES.map((option) => (
            <Chip key={option.id} label={option.fullName} selected={option.id === moduleId} onPress={() => setModuleId(option.id)} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Kicker>2 · Set</Kicker>
        {ADMISSIONS_SET_KINDS.map((option) => {
          const size = setSize(module, option, bank);
          const selected = option === kind;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${ADMISSIONS_SET_LABELS[option]}, ${size} questions, ${admissionsSetMinutes(module, size)} minutes`}
              onPress={() => setKind(option)}
              style={({ pressed }) => [
                styles.setCard,
                { backgroundColor: selected ? palette.tintSoft : palette.surface, borderColor: selected ? palette.tint : palette.hair },
                pressed && { transform: [{ scale: 0.97 }] },
              ]}>
              <Text style={[styles.setName, { color: selected ? palette.tint : palette.text }]}>{ADMISSIONS_SET_LABELS[option]}</Text>
              <View style={styles.setFigures}>
                <Text style={[styles.setFigure, Tabular, { color: palette.text }]}>
                  {size}
                  <Text style={[styles.setUnit, { color: palette.textSecondary }]}> questions</Text>
                </Text>
                <Text style={[styles.setFigure, Tabular, { color: palette.text }]}>
                  {admissionsSetMinutes(module, size)}
                  <Text style={[styles.setUnit, { color: palette.textSecondary }]}> minutes</Text>
                </Text>
              </View>
              <Text style={[styles.setBlurb, { color: palette.textSecondary }]}>{SET_BLURBS[option]}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.section}>
        <Kicker>3 · Sit it</Kicker>
        <Bullets mark="check" items={SET_RULES} />
        <Button label={`Start ${ADMISSIONS_SET_LABELS[kind].toLowerCase()}`} disabled={setSize(module, kind, bank) === 0} onPress={start} />
      </View>

      <NoteCard title="What a set is, and is not">
        A set is our own questions at the length and pace of the paper. It is not a past paper and it gives a count of
        marks, never a predicted score. Sit UAT-UK&apos;s two free practice tests on the real test software as well: that is
        the only way to see the actual screen before the day.
      </NoteCard>
      <OfficialLink label="UAT-UK's preparation page" url={OFFICIAL_LINKS.uatPrepare} />
      <NoteCard title="How the questions are chosen">
        A starter check and a paper-length set take questions from each topic in turn, so no part of the specification is
        left out, and each sitting draws them afresh. They come from the same question bank you can work through untimed,
        so you will meet some of them twice. What you answer feeds your study plan, which stays on this phone.
      </NoteCard>
      <SmallPrint>{`${NON_AFFILIATION} ESAT and TMUA are run by UAT-UK; all trade marks belong to their owners.`}</SmallPrint>
    </Screen>
  );
}

/**
 * One sitting, laid out like a computer-based test: the clock and Finish along the top,
 * one question at a time, a flag, and a numbered navigator. The clock is an end time, not
 * a counter, so a phone left in a pocket still finishes when it should.
 */
function Runner({ sitting, onFinish }: { sitting: Sitting; onFinish: (result: TimedSetResult) => void }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { questions, minutes, module, kind } = sitting;
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [flagged, setFlagged] = useState<boolean[]>(() => questions.map(() => false));
  const [confirming, setConfirming] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const endsAt = startedAt + minutes * 60_000;
  const [left, setLeft] = useState(minutes * 60);
  const finished = useRef(false);
  const latest = useRef(answers);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    latest.current = answers;
  }, [answers]);

  const finish = useCallback(
    (timedOut: boolean) => {
      if (finished.current) return;
      finished.current = true;
      onFinish({
        answers: latest.current,
        secondsUsed: Math.min(minutes * 60, Math.round((Date.now() - startedAt) / 1000)),
        timedOut,
      });
    },
    [minutes, onFinish, startedAt],
  );

  useEffect(() => {
    const tick = () => {
      const now = secondsLeftUntil(endsAt, Date.now());
      setLeft(now);
      if (now <= 0) finish(true);
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [endsAt, finish]);

  // Android's back button asks to finish rather than throwing the set away.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setConfirming(true);
      return true;
    });
    return () => sub.remove();
  }, []);

  const go = (index: number) => {
    setPosition(index);
    setNavigatorOpen(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const question = questions[position];
  const blank = answers.filter((answer) => answer == null).length;
  const isFlagged = flagged[position];

  return (
    <View style={[styles.runner, { backgroundColor: palette.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={[styles.runnerBar, { borderBottomColor: palette.hair }]}>
        <Text numberOfLines={1} style={[styles.runnerTitle, { color: palette.text }]}>
          {module.fullName}
        </Text>
        <Text
          accessibilityRole="timer"
          accessibilityLabel={`Time left ${formatClock(left)}`}
          style={[styles.clock, { fontFamily: MonoFont, color: left <= 60 ? palette.danger : palette.text }]}>
          {formatClock(left)}
        </Text>
        {!confirming ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirming(true)}
            style={({ pressed }) => [styles.finishButton, { backgroundColor: palette.tintSoft }, pressed && { transform: [{ scale: 0.97 }] }]}>
            <Text style={[styles.finishLabel, { color: palette.tint }]}>Finish</Text>
          </Pressable>
        ) : null}
      </View>

      {confirming ? (
        <ScrollView contentContainerStyle={styles.runnerBody}>
          <Text accessibilityRole="header" style={[styles.confirmTitle, { color: palette.text }]}>
            Finish the set?
          </Text>
          <View style={styles.confirmStats}>
            {[
              { label: 'Answered', value: String(questions.length - blank), warn: false },
              { label: 'Blank', value: String(blank), warn: blank > 0 },
              { label: 'Time left', value: formatClock(left), warn: false },
            ].map((stat) => (
              <View key={stat.label} style={[styles.confirmStat, { backgroundColor: palette.raised }]}>
                <Kicker>{stat.label}</Kicker>
                <Text style={[styles.confirmValue, Tabular, { color: stat.warn ? palette.warning : palette.text }]}>{stat.value}</Text>
              </View>
            ))}
          </View>
          {blank > 0 ? <Text style={[styles.body, { color: palette.text }]}>A wrong answer costs nothing, so guess the blanks.</Text> : null}
          <Button label="Finish and mark it" onPress={() => finish(false)} />
          <Button variant="secondary" label="Keep going" onPress={() => setConfirming(false)} />
        </ScrollView>
      ) : (
        <ScrollView ref={scroll} contentContainerStyle={styles.runnerBody} accessibilityLabel={`${module.fullName}, ${ADMISSIONS_SET_LABELS[kind]}`}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: navigatorOpen }}
            onPress={() => setNavigatorOpen((open) => !open)}
            style={styles.navigatorToggle}>
            <Text style={[styles.navigatorLabel, { color: palette.textSecondary }]}>Questions</Text>
            <Text style={[styles.navigatorLabel, Tabular, { color: palette.textSecondary }]}>{blanksLine(answers)}</Text>
            <Text style={[styles.navigatorLabel, { color: palette.tint }]}>{navigatorOpen ? 'Hide' : 'Show'}</Text>
          </Pressable>
          {navigatorOpen ? (
            <View style={styles.tiles}>
              {questions.map((item, index) => {
                const answered = answers[index] != null;
                const current = index === position;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Question ${index + 1}, ${answered ? 'answered' : 'blank'}${flagged[index] ? ', flagged' : ''}`}
                    accessibilityState={{ selected: current }}
                    onPress={() => go(index)}
                    style={[
                      styles.tile,
                      { backgroundColor: current ? palette.tint : answered ? palette.tintSoft : palette.raised },
                    ]}>
                    <Text style={[styles.tileText, Tabular, { color: current ? palette.onTint : answered ? palette.tint : palette.textSecondary }]}>
                      {index + 1}
                    </Text>
                    {flagged[index] ? <View style={[styles.flagDot, { backgroundColor: palette.warning }]} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <View style={styles.questionHead}>
            <Text accessibilityLabel={`Question ${position + 1} of ${questions.length}`} style={[styles.bigCount, Tabular, { color: palette.text }]}>
              {position + 1}
              <Text style={[styles.countOf, { color: palette.textSecondary }]}>{` / ${questions.length}`}</Text>
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isFlagged }}
              accessibilityLabel={isFlagged ? 'Flagged' : 'Flag'}
              hitSlop={8}
              onPress={() => setFlagged((current) => current.map((flag, i) => (i === position ? !flag : flag)))}
              style={styles.flag}>
              <SymbolView
                name={{ ios: isFlagged ? 'flag.fill' : 'flag', android: 'flag', web: 'flag' }}
                tintColor={isFlagged ? palette.warning : palette.textSecondary}
                size={17}
              />
              <Text style={[styles.flagLabel, { color: isFlagged ? palette.warning : palette.textSecondary }]}>{isFlagged ? 'Flagged' : 'Flag'}</Text>
            </Pressable>
          </View>
          <View style={[styles.progress, { backgroundColor: palette.raised }]}>
            <View style={[styles.progressFill, { width: `${((position + 1) / questions.length) * 100}%`, backgroundColor: palette.tint }]} />
          </View>

          <QuestionText text={question.stem} size={17} />
          <OptionList
            key={question.id}
            question={question}
            chosen={answers[position]}
            onChoose={(choice) => {
              // A choice after the end time but before the next clock tick is not kept.
              if (finished.current || Date.now() >= endsAt) return;
              setAnswers((current) => current.map((answer, i) => (i === position ? choice : answer)));
            }}
            reveal={false}
          />

          <View style={styles.runnerActions}>
            <Button variant="secondary" label="Previous" disabled={position === 0} onPress={() => go(position - 1)} />
            <View style={styles.flex} />
            {position < questions.length - 1 ? (
              <Button label="Next" onPress={() => go(position + 1)} />
            ) : (
              <Button label="Finish" onPress={() => setConfirming(true)} />
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

/** The marked set: the score, where the marks went by topic, and every question worked through. */
function Review({ sitting, result, onAgain }: { sitting: Sitting; result: TimedSetResult; onAgain: () => void }) {
  const palette = usePalette();
  const { module, kind, questions, minutes } = sitting;
  const mark = useMemo(() => markAdmissionsSet(module, questions, result.answers), [module, questions, result.answers]);
  const weakest = weakestTopic(mark);
  const [showAll, setShowAll] = useState(false);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, gestureEnabled: true }} />
      <Title eyebrow={`${module.fullName} · ${ADMISSIONS_SET_LABELS[kind]}`} title="Your set" />
      <Hero>
        <Kicker color={onHero.secondary}>Marked</Kicker>
        <Text style={styles.heroScore}>{`${mark.correct} of ${mark.total} correct`}</Text>
        <Text style={styles.heroLine}>{resultLine(result, minutes, mark)}</Text>
        <Button variant="onHero" label="Sit another set" onPress={onAgain} />
      </Hero>
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        This is a count of marks on our questions, not a test score. UAT-UK converts raw marks to its 1.0 to 9.0 scale by a
        method that depends on the paper, so no set outside its own can tell you what you would score. What this does tell
        you is where the marks went.
      </Text>
      <OfficialLink label="Imperial explains how the scores are read" url={OFFICIAL_LINKS.imperialScores} />
      <Button variant="secondary" label="See your study plan" onPress={() => router.push('/universities/plan')} />

      <Card>
        <Text accessibilityRole="header" style={[styles.reviewHeading, { color: palette.text }]}>
          Where the marks went
        </Text>
        {mark.byTopic.map((topic) => (
          <Pressable
            key={topic.topic}
            accessibilityRole="button"
            accessibilityLabel={`${topic.topic}, ${topic.correct} of ${topic.total}. Open in the question bank`}
            onPress={() => router.push({ pathname: '/universities/questions', params: { module: module.id, topic: topic.topic } })}
            style={({ pressed }) => [styles.topicMark, pressed && { opacity: 0.6 }]}>
            <View style={styles.topicMarkHead}>
              <Text style={[styles.topicMarkName, { color: palette.text }]}>{topic.topic}</Text>
              <Text style={[styles.topicMarkCount, Tabular, { color: palette.textSecondary }]}>{`${topic.correct} of ${topic.total}`}</Text>
            </View>
            <ShareBar share={topic.correct / topic.total} />
          </Pressable>
        ))}
        {weakest ? (
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            {`Start with ${weakest}: it cost you the largest share of its marks. Tap a topic to open the question bank on it.`}
          </Text>
        ) : null}
      </Card>

      <Text accessibilityRole="header" style={[styles.reviewHeading, { color: palette.text }]}>
        Every question, worked through
      </Text>
      {(showAll ? questions : questions.slice(0, 5)).map((question, index) => {
        const chosen = result.answers[index];
        const right = chosen === question.answer;
        return (
          <Card key={question.id}>
            <View style={styles.reviewHead}>
              <Text style={[styles.reviewMeta, { color: palette.textSecondary }]}>
                {`Question ${index + 1} · ${question.topic} · `}
                <Text style={{ color: right ? palette.success : palette.danger, fontWeight: '700' }}>
                  {chosen == null ? 'Left blank' : right ? 'Correct' : `You chose ${OPTION_LETTERS[chosen]}`}
                </Text>
              </Text>
              <DifficultyMarks difficulty={question.difficulty} />
            </View>
            <QuestionText text={question.stem} size={15} />
            <OptionList question={question} chosen={chosen} onChoose={() => {}} reveal />
            <WorkedSolution question={question} />
          </Card>
        );
      })}
      {!showAll && questions.length > 5 ? (
        <Button variant="secondary" label={`Show all ${questions.length} questions`} onPress={() => setShowAll(true)} />
      ) : null}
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
  setCard: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  setName: {
    fontSize: 17,
    fontWeight: '700',
  },
  setFigures: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
  setFigure: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  setUnit: {
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 0,
  },
  setBlurb: {
    fontSize: 14,
  },
  runner: {
    flex: 1,
  },
  runnerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  runnerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  clock: {
    fontSize: 17,
    fontWeight: '600',
    minWidth: 56,
    textAlign: 'right',
  },
  finishButton: {
    minHeight: 44,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    justifyContent: 'center',
  },
  finishLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  runnerBody: {
    padding: Spacing.four,
    gap: Spacing.four,
    paddingBottom: Spacing.six * 2,
  },
  confirmTitle: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  confirmStats: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  confirmStat: {
    flex: 1,
    borderRadius: Radius.small,
    padding: Spacing.three,
    gap: 4,
  },
  confirmValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  navigatorToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  navigatorLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    fontSize: 14,
    fontWeight: '700',
  },
  flagDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  questionHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  bigCount: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  countOf: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0,
  },
  flag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
  },
  flagLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  progress: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  runnerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  heroScore: {
    color: onHero.text,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  heroLine: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  reviewHeading: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  topicMark: {
    gap: 6,
    minHeight: 44,
    justifyContent: 'center',
  },
  topicMarkHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  topicMarkName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  topicMarkCount: {
    fontSize: 14,
  },
  reviewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  reviewMeta: {
    flex: 1,
    fontSize: 13,
  },
});
