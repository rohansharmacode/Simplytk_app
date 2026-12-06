import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DifficultyMarks,
  InlineLink,
  OptionList,
  QuestionText,
  WorkedSolution,
} from '@/components/admissions/question-view';
import { Text } from '@/components/text';
import { Button, Card, Kicker, Pill, SectionHeader } from '@/components/ui';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { openOutside } from '@/lib/open';
import { OFFICIAL_LINKS, optionLetter, questionParams, secondsLeft as leftAt, secondsUsed, weakestTopic } from '@/lib/admissions/pages';
import { ADMISSIONS_SET_LABELS, formatClock, markAdmissionsSet, type AdmissionsSetKind } from '@/lib/admissions/practice';
import type { AdmissionsModule, AdmissionsQuestion } from '@/lib/admissions/types';

export interface TimedSetResult {
  answers: (number | null)[];
  /** Seconds between starting and finishing. */
  secondsUsed: number;
  /** True when the clock ran out rather than the student finishing. */
  timedOut: boolean;
}

/**
 * One sitting of a timed set, laid out like a computer-based test: the clock and Finish
 * along the top, one question at a time, a flag for anything to come back to, and a
 * numbered navigator of what is answered, flagged and left. It covers the whole screen
 * while it runs (the screen hides its navigation bar and back swipe).
 *
 * The clock is an end time, not a counter: the time left is read from the clock on every
 * tick and whenever the app comes back to the foreground, so a set left in the background
 * still ends when it should, and is marked as soon as the app is open again.
 */
export function TimedSetRunner({
  module,
  kind,
  questions,
  minutes,
  startedAt,
  onFinish,
}: {
  module: AdmissionsModule;
  kind: AdmissionsSetKind;
  questions: readonly AdmissionsQuestion[];
  minutes: number;
  /** Milliseconds since the epoch. */
  startedAt: number;
  onFinish: (result: TimedSetResult) => void;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const endsAt = startedAt + minutes * 60_000;
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [flagged, setFlagged] = useState<boolean[]>(() => questions.map(() => false));
  const [confirming, setConfirming] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [left, setLeft] = useState(() => leftAt(endsAt, Date.now()));
  const finished = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);

  // Called from a tap and from the clock; the ref makes sure a set is marked once.
  function finish(timedOut: boolean) {
    if (finished.current) return;
    finished.current = true;
    onFinish({ answers, secondsUsed: secondsUsed(startedAt, Date.now(), minutes), timedOut });
  }

  const tick = useEffectEvent(() => {
    const now = leftAt(endsAt, Date.now());
    setLeft(now);
    if (now <= 0) finish(true);
  });

  useEffect(() => {
    const timer = setInterval(tick, 500);
    // Timers don't run while the app is in the background: catch up the moment it's back.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  // Android's back button asks before leaving, as Finish does.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setConfirming((open) => !open);
      return true;
    });
    return () => subscription.remove();
  }, []);

  const goTo = useCallback((index: number) => {
    setPosition(index);
    setNavigatorOpen(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, []);

  const question = questions[position];
  const blank = answers.filter((answer) => answer == null).length;
  const lowTime = left <= 60;
  const isFlagged = flagged[position];
  const leftLabel = blank === 0 ? 'All answered' : `${blank} left`;

  const choose = (index: number) =>
    setAnswers((current) => current.map((answer, i) => (i === position ? index : answer)));

  return (
    <View style={[styles.runner, { backgroundColor: palette.background, paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <Text numberOfLines={1} style={[styles.barTitle, { color: palette.text }]}>
          {module.fullName}
        </Text>
        <Text
          accessibilityLabel={`Time left ${formatClock(left)}`}
          style={[styles.clock, Tabular, { color: lowTime ? palette.danger : palette.text }]}>
          {formatClock(left)}
        </Text>
        {confirming ? null : <Pill label="Finish" onPress={() => setConfirming(true)} />}
      </View>
      <View style={[styles.track, { backgroundColor: palette.raised }]}>
        <View
          style={[
            styles.trackFill,
            { backgroundColor: palette.tint, width: `${((position + 1) / questions.length) * 100}%` },
          ]}
        />
      </View>

      {confirming ? (
        <ScrollView contentContainerStyle={[styles.confirm, { paddingBottom: insets.bottom + Spacing.five }]}>
          <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
            Finish the set?
          </Text>
          <View style={styles.confirmStats}>
            {[
              { label: 'Answered', value: String(questions.length - blank) },
              { label: 'Blank', value: String(blank), warn: blank > 0 },
              { label: 'Time left', value: formatClock(left) },
            ].map((stat) => (
              <View key={stat.label} style={[styles.confirmStat, { backgroundColor: palette.raised }]}>
                <Kicker>{stat.label}</Kicker>
                <Text style={[styles.confirmValue, Tabular, { color: stat.warn ? palette.warning : palette.text }]}>
                  {stat.value}
                </Text>
              </View>
            ))}
          </View>
          {blank > 0 ? (
            <Text style={[styles.body, { color: palette.text }]}>A wrong answer costs nothing, so guess the blanks.</Text>
          ) : null}
          <Button label="Finish and mark it" onPress={() => finish(false)} />
          <Button variant="secondary" label="Keep going" onPress={() => setConfirming(false)} />
        </ScrollView>
      ) : (
        <ScrollView
          ref={scroll}
          contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + Spacing.five }]}>
          <View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: navigatorOpen }}
              accessibilityLabel={`Questions, ${leftLabel}`}
              onPress={() => setNavigatorOpen((open) => !open)}
              style={styles.navToggle}>
              <Text style={[styles.navLabel, { color: palette.textSecondary }]}>Questions</Text>
              <View style={styles.navRight}>
                <Text style={[styles.navCount, Tabular, { color: palette.textSecondary }]}>{leftLabel}</Text>
                <Text style={[styles.navLabel, { color: palette.tint }]}>{navigatorOpen ? 'Hide' : 'Show'}</Text>
              </View>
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
                      accessibilityState={{ selected: current }}
                      accessibilityLabel={`Question ${index + 1}, ${answered ? 'answered' : 'blank'}${flagged[index] ? ', flagged' : ''}`}
                      onPress={() => goTo(index)}
                      style={({ pressed }) => [
                        styles.tile,
                        {
                          backgroundColor: current ? palette.tint : answered ? palette.tintSoft : palette.raised,
                        },
                        pressed && { transform: [{ scale: 0.97 }] },
                      ]}>
                      <Text
                        style={[
                          styles.tileText,
                          Tabular,
                          { color: current ? palette.onTint : answered ? palette.tint : palette.textSecondary },
                        ]}>
                        {index + 1}
                      </Text>
                      {flagged[index] ? <View style={[styles.flagDot, { backgroundColor: palette.warning }]} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          <View style={styles.questionHead}>
            <Text
              accessibilityLabel={`Question ${position + 1} of ${questions.length}`}
              style={[styles.number, Tabular, { color: palette.text }]}>
              {position + 1}
              <Text style={[styles.numberOf, { color: palette.textSecondary }]}>{` / ${questions.length}`}</Text>
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isFlagged }}
              accessibilityLabel={isFlagged ? 'Flagged for review' : 'Flag for review'}
              hitSlop={8}
              onPress={() => setFlagged((current) => current.map((flag, i) => (i === position ? !flag : flag)))}
              style={({ pressed }) => [styles.flag, pressed && { opacity: 0.6 }]}>
              <SymbolView
                name={isFlagged ? { ios: 'flag.fill', android: 'flag', web: 'flag' } : { ios: 'flag', android: 'outlined_flag', web: 'outlined_flag' }}
                tintColor={isFlagged ? palette.warning : palette.textSecondary}
                size={16}
              />
              <Text style={[styles.flagLabel, { color: isFlagged ? palette.warning : palette.textSecondary }]}>
                {isFlagged ? 'Flagged' : 'Flag'}
              </Text>
            </Pressable>
          </View>

          <QuestionText text={question.stem} size="large" />
          <OptionList key={question.id} question={question} chosen={answers[position]} onChoose={choose} reveal={false} />

          <View style={styles.pair}>
            <View style={styles.flex}>
              <Button variant="secondary" label="Previous" disabled={position === 0} onPress={() => goTo(position - 1)} />
            </View>
            <View style={styles.flex}>
              {position < questions.length - 1 ? (
                <Button label="Next" onPress={() => goTo(position + 1)} />
              ) : (
                <Button label="Finish" onPress={() => setConfirming(true)} />
              )}
            </View>
          </View>
          <Text style={[styles.caption, { color: palette.faint }]}>
            {`${ADMISSIONS_SET_LABELS[kind]} · no calculator · the set marks itself when time runs out`}
          </Text>
        </ScrollView>
      )}
    </View>
  );
}

/** The marked set: the score, where the marks went by topic, and every question worked through. */
export function TimedSetReview({
  module,
  kind,
  questions,
  result,
  minutes,
  onAgain,
}: {
  module: AdmissionsModule;
  kind: AdmissionsSetKind;
  questions: readonly AdmissionsQuestion[];
  result: TimedSetResult;
  minutes: number;
  onAgain: () => void;
}) {
  const palette = usePalette();
  const mark = useMemo(() => markAdmissionsSet(module, questions, result.answers), [module, questions, result.answers]);
  const weakest = weakestTopic(mark);
  const openTopic = (topic: string) =>
    router.push({ pathname: '/admissions', params: questionParams({ module: module.id, topic }) });

  return (
    <>
      <Card style={styles.resultCard}>
        <Kicker>{`${module.fullName} · ${ADMISSIONS_SET_LABELS[kind]}`}</Kicker>
        <View style={styles.score} accessible accessibilityLabel={`${mark.correct} of ${mark.total} correct`}>
          <Text style={[styles.bigScore, Tabular, { color: palette.text }]}>{mark.correct}</Text>
          <Text style={[styles.scoreOf, Tabular, { color: palette.textSecondary }]}>{`of ${mark.total} correct`}</Text>
        </View>
        <Text style={[styles.detail, Tabular, { color: palette.textSecondary }]}>
          {`${
            result.timedOut
              ? `Time ran out at ${minutes} minutes`
              : `Finished in ${formatClock(result.secondsUsed)} of ${minutes}:00`
          }, with ${mark.total - mark.answered} left blank.`}
        </Text>
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          This is a count of marks on our questions, not a test score. UAT-UK converts raw marks to its 1.0 to 9.0
          scale by a method that depends on the paper, so no set outside its own can tell you what you would
          score.{' '}
          <InlineLink
            label="Imperial explains how the scores are read"
            onPress={() => void openOutside(OFFICIAL_LINKS.imperialScores, 'browser')}
          />
          . What this does tell you is where the marks went.
        </Text>
        <Button label="Sit another set" onPress={onAgain} />
        <Button variant="secondary" label="See your study plan" onPress={() => router.push('/admissions/plan')} />
      </Card>

      <SectionHeader title="Where the marks went" />
      <Card>
        {mark.byTopic.map((topic) => (
          <Pressable
            key={topic.topic}
            accessibilityRole="button"
            accessibilityLabel={`${topic.topic}, ${topic.correct} of ${topic.total}. Opens the question bank on this topic.`}
            onPress={() => openTopic(topic.topic)}
            style={({ pressed }) => [styles.topic, pressed && { opacity: 0.6 }]}>
            <View style={styles.topicLine}>
              <Text style={[styles.topicName, { color: palette.text }]}>{topic.topic}</Text>
              <Text style={[styles.topicScore, Tabular, { color: palette.textSecondary }]}>
                {`${topic.correct} of ${topic.total}`}
              </Text>
            </View>
            <View style={[styles.topicTrack, { backgroundColor: palette.raised }]}>
              <View
                style={[
                  styles.topicFill,
                  { backgroundColor: palette.tint, width: `${(topic.correct / topic.total) * 100}%` },
                ]}
              />
            </View>
          </Pressable>
        ))}
        {weakest ? (
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {`Start with ${weakest.topic}: it cost you the largest share of its marks. Tap a topic to open the question bank on it.`}
          </Text>
        ) : null}
      </Card>

      <SectionHeader title="Every question, worked through" count={questions.length} />
      {questions.map((question, index) => {
        const chosen = result.answers[index] ?? null;
        const right = chosen === question.answer;
        return (
          <Card key={question.id}>
            <View style={styles.reviewHead}>
              <View style={styles.flex}>
                <Text style={[styles.reviewTitle, { color: palette.text }]}>{`Question ${index + 1}`}</Text>
                <Text style={[styles.reviewTopic, { color: palette.textSecondary }]}>{question.topic}</Text>
              </View>
              <DifficultyMarks difficulty={question.difficulty} />
            </View>
            <Text style={[styles.reviewVerdict, { color: right ? palette.success : palette.danger }]}>
              {chosen == null ? 'Left blank' : right ? 'Correct' : `You chose ${optionLetter(chosen)}`}
            </Text>
            <QuestionText text={question.stem} size="small" />
            <OptionList question={question} chosen={chosen} reveal />
            <WorkedSolution question={question} />
          </Card>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  runner: {
    flex: 1,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    minHeight: 52,
  },
  barTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  clock: {
    fontFamily: MonoFont,
    fontSize: 18,
    fontWeight: '600',
    minWidth: 64,
    textAlign: 'right',
  },
  track: {
    height: 3,
  },
  trackFill: {
    height: '100%',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  page: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    gap: Spacing.five,
  },
  navToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  navLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  navCount: {
    fontSize: 13,
    fontWeight: '500',
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: Spacing.two,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    fontSize: 14,
    fontWeight: '600',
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
    marginBottom: -Spacing.two,
  },
  number: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  numberOf: {
    fontSize: 15,
    fontWeight: '500',
  },
  flag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
  },
  flagLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  pair: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  confirm: {
    padding: Spacing.four,
    paddingTop: Spacing.six,
    gap: Spacing.four,
  },
  heading: {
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
    gap: Spacing.one,
  },
  confirmValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  resultCard: {
    alignItems: 'stretch',
  },
  score: {
    alignItems: 'center',
  },
  bigScore: {
    fontSize: 64,
    lineHeight: 72,
    fontWeight: '700',
    letterSpacing: -2,
  },
  scoreOf: {
    fontSize: 15,
    fontWeight: '500',
  },
  detail: {
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
  topic: {
    gap: 6,
    paddingVertical: 2,
  },
  topicLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  topicName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  topicScore: {
    fontSize: 14,
  },
  topicTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  topicFill: {
    height: '100%',
    borderRadius: 4,
  },
  reviewHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  reviewTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  reviewTopic: {
    fontSize: 13,
  },
  reviewVerdict: {
    fontSize: 14,
    fontWeight: '600',
  },
});
