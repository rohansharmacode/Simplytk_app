import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PracticeScroll, usePracticeScroll } from '@/components/admissions/practice-scroll';
import { Footnote, InlineLink, ModuleChips, Note, NoteText } from '@/components/admissions/question-view';
import { TimedSetReview, TimedSetRunner, type TimedSetResult } from '@/components/admissions/timed-set';
import { Text } from '@/components/text';
import { Button, Title, type Icon } from '@/components/ui';
import { cardShadow, Radius, Spacing, Tabular } from '@/constants/theme';
import { useAdmissionsProgress } from '@/hooks/use-admissions-progress';
import { usePalette } from '@/hooks/use-palette';
import { hapticFinished } from '@/lib/haptics';
import { openOutside } from '@/lib/open';
import {
  answersToRecord,
  OFFICIAL_LINKS,
  parseTimedParams,
  questionParams,
  SET_BLURBS,
  SET_RULES,
  setSize,
} from '@/lib/admissions/pages';
import {
  admissionsBank,
  ADMISSIONS_SET_KINDS,
  ADMISSIONS_SET_LABELS,
  admissionsSetMinutes,
  buildAdmissionsSet,
  type AdmissionsSetKind,
} from '@/lib/admissions/practice';
import { admissionsModule, type AdmissionsModule, type AdmissionsQuestion } from '@/lib/admissions/types';
import { hideSplash } from '@/lib/splash';

const SET_ICONS: Readonly<Record<AdmissionsSetKind, Icon>> = {
  check: { ios: 'gauge.with.dots.needle.33percent', android: 'speed' },
  paper: { ios: 'doc.text', android: 'description' },
  hardest: { ios: 'flame', android: 'local_fire_department' },
};

const RULE_ICONS: readonly Icon[] = [
  { ios: 'pencil.line', android: 'edit' },
  { ios: 'checkmark.circle', android: 'check_circle' },
  { ios: 'timer', android: 'timer' },
];

interface Sitting {
  module: AdmissionsModule;
  kind: AdmissionsSetKind;
  questions: AdmissionsQuestion[];
  minutes: number;
  startedAt: number;
  result: TimedSetResult | null;
}

/** A sitting starting now. A fresh seed each time, so "Sit another set" draws a different one. */
function newSitting(
  module: AdmissionsModule,
  bank: readonly AdmissionsQuestion[],
  kind: AdmissionsSetKind,
): Sitting | null {
  const now = Date.now();
  const questions = buildAdmissionsSet(module, bank, kind, now % 2147483647);
  if (questions.length === 0) return null;
  return {
    module,
    kind,
    questions,
    minutes: admissionsSetMinutes(module, questions.length),
    startedAt: now,
    result: null,
  };
}

/**
 * ESAT and TMUA timed sets (simplytk.com/admissions-timed): pick a module and a set, sit it
 * against a real clock with a flag and a question navigator, then see it marked by topic
 * with every question worked through.
 */
export default function AdmissionsTimedScreen() {
  const palette = usePalette();
  const navigation = useNavigation();
  const params = parseTimedParams(useLocalSearchParams<{ module?: string; set?: string }>());
  const moduleId = params.module;
  const kind = params.set;
  const module = admissionsModule(moduleId);
  const bank = admissionsBank(moduleId);
  const { record } = useAdmissionsProgress();
  const page = usePracticeScroll();
  const [sitting, setSitting] = useState<Sitting | null>(null);
  const running = sitting != null && sitting.result == null;

  useFocusEffect(hideSplash);

  // A set covers the whole screen: no bar, and no swipe back out of it by accident.
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: !running, gestureEnabled: !running });
  }, [navigation, running]);

  const setParams = (next: { module?: string; set?: AdmissionsSetKind }) =>
    router.setParams({ module: next.module ?? moduleId, set: next.set ?? kind });

  const start = () => {
    const next = newSitting(module, bank, kind);
    if (next) setSitting(next);
  };

  const finish = (result: TimedSetResult) => {
    if (!sitting) return;
    // Blanks are not recorded: an unanswered question says nothing about the topic.
    record(answersToRecord(sitting.questions, result.answers));
    hapticFinished();
    setSitting({ ...sitting, result });
  };

  if (running && sitting) {
    return (
      <TimedSetRunner
        module={sitting.module}
        kind={sitting.kind}
        questions={sitting.questions}
        minutes={sitting.minutes}
        startedAt={sitting.startedAt}
        onFinish={finish}
      />
    );
  }

  return (
    <PracticeScroll scrollRef={page.scroll} onScroll={page.onScroll}>
      <Title
        eyebrow="Free ESAT and TMUA practice"
        title="Timed sets"
        subtitle="Test-style sets against the clock, marked by topic."
      />

      {sitting?.result ? (
        <TimedSetReview
          module={sitting.module}
          kind={sitting.kind}
          questions={sitting.questions}
          result={sitting.result}
          minutes={sitting.minutes}
          onAgain={() => {
            setSitting(null);
            page.toTop();
          }}
        />
      ) : (
        <>
          <Step n={1} title="Module">
            <ModuleChips value={moduleId} onChange={(value) => setParams({ module: value })} />
          </Step>

          <Step n={2} title="Set">
            <View accessibilityRole="radiogroup" accessibilityLabel="Set" style={styles.sets}>
              {ADMISSIONS_SET_KINDS.map((option) => {
                const size = setSize(module, option, bank);
                const minutes = admissionsSetMinutes(module, size);
                const selected = option === kind;
                const icon = SET_ICONS[option];
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={`${ADMISSIONS_SET_LABELS[option]}, ${size} questions, ${minutes} minutes. ${SET_BLURBS[option]}`}
                    onPress={() => setParams({ set: option })}
                    style={({ pressed }) => [
                      styles.set,
                      {
                        backgroundColor: selected ? palette.tintSoft : palette.surface,
                        borderColor: selected ? palette.tint : palette.hair,
                      },
                      !selected && cardShadow(palette.shadow),
                      pressed && { transform: [{ scale: 0.97 }] },
                    ]}>
                    <View style={styles.setHead}>
                      <Text style={[styles.setLabel, { color: selected ? palette.tint : palette.text }]}>
                        {ADMISSIONS_SET_LABELS[option]}
                      </Text>
                      <SymbolView
                        name={{ ...icon, web: icon.android }}
                        tintColor={selected ? palette.tint : palette.textSecondary}
                        size={20}
                      />
                    </View>
                    <View style={styles.setStats}>
                      <View>
                        <Text style={[styles.setValue, Tabular, { color: palette.text }]}>{size}</Text>
                        <Text style={[styles.setCaption, { color: palette.textSecondary }]}>questions</Text>
                      </View>
                      <View>
                        <Text style={[styles.setValue, Tabular, { color: palette.text }]}>{minutes}</Text>
                        <Text style={[styles.setCaption, { color: palette.textSecondary }]}>minutes</Text>
                      </View>
                    </View>
                    <Text style={[styles.setBlurb, { color: palette.textSecondary }]}>{SET_BLURBS[option]}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Step>

          <Step n={3} title="Sit it">
            <View style={styles.rules}>
              {SET_RULES.map((rule, index) => {
                const icon = RULE_ICONS[index];
                return (
                  <View key={rule} style={styles.rule}>
                    <SymbolView name={{ ...icon, web: icon.android }} tintColor={palette.tint} size={16} />
                    <Text style={[styles.ruleText, { color: palette.text }]}>{rule}</Text>
                  </View>
                );
              })}
            </View>
            <Button
              label={`Start ${ADMISSIONS_SET_LABELS[kind].toLowerCase()}`}
              icon={{ ios: 'play.fill', android: 'play_arrow' }}
              disabled={setSize(module, kind, bank) === 0}
              onPress={start}
            />
          </Step>

          <Note title="What a set is, and is not">
            <NoteText>
              A set is our own questions at the length and pace of the paper. It is not a past paper and it gives a
              count of marks, never a predicted score. Sit UAT-UK’s two free practice tests on the real test software
              as well: that is the only way to see the actual screen before the day.{' '}
              <InlineLink
                label="They are on UAT-UK’s preparation page"
                onPress={() => void openOutside(OFFICIAL_LINKS.uatPrepare, 'browser')}
              />
              .
            </NoteText>
          </Note>
          <Note title="How the questions are chosen">
            <NoteText>
              A starter check and a paper-length set take questions from each topic in turn, so no part of the
              specification is left out, and each sitting draws them afresh. They come from the same{' '}
              <InlineLink
                label="question bank"
                onPress={() => router.push({ pathname: '/admissions', params: questionParams({ module: moduleId }) })}
              />{' '}
              you can work through untimed, so you will meet some of them twice. What you answer feeds{' '}
              <InlineLink label="your study plan" onPress={() => router.push('/admissions/plan')} />, which stays on
              this phone.
            </NoteText>
          </Note>
        </>
      )}

      <Footnote />
    </PracticeScroll>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.step}>
      <View style={styles.stepHead}>
        <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{n}</Text>
        <Text accessibilityRole="header" style={[styles.stepTitle, { color: palette.text }]}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  step: {
    gap: Spacing.three,
  },
  stepHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  stepNumber: {
    fontSize: 15,
    fontWeight: '700',
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  sets: {
    gap: Spacing.three,
  },
  set: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  setHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  setLabel: {
    fontSize: 17,
    fontWeight: '600',
  },
  setStats: {
    flexDirection: 'row',
    gap: Spacing.five,
  },
  setValue: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  setCaption: {
    fontSize: 12,
  },
  setBlurb: {
    fontSize: 14,
    lineHeight: 20,
  },
  rules: {
    gap: Spacing.three,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  ruleText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
});
