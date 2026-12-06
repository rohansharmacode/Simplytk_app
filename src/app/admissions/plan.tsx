import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import {
  Footnote,
  InlineLink,
  Note,
  NoteText,
  statusColor,
  statusFill,
  TopicMeter,
  TopicStatusIcon,
} from '@/components/admissions/question-view';
import { Text } from '@/components/text';
import { Button, Card, Screen, Segmented, Title } from '@/components/ui';
import { cardShadow, Radius, Spacing, Tabular } from '@/constants/theme';
import { useAdmissionsProgress } from '@/hooks/use-admissions-progress';
import { usePalette } from '@/hooks/use-palette';
import { planForTest, questionParams, type ModuleSummary } from '@/lib/admissions/pages';
import { allAdmissionsBanks, TOPIC_STATUS_LABELS } from '@/lib/admissions/practice';
import {
  ADMISSIONS_TEST_NAMES,
  admissionsModule,
  modulesForTest,
  type AdmissionsTestId,
} from '@/lib/admissions/types';
import { hideSplash } from '@/lib/splash';

const TEST_OPTIONS = [
  ['esat', ADMISSIONS_TEST_NAMES.esat],
  ['tmua', ADMISSIONS_TEST_NAMES.tmua],
] as const satisfies readonly (readonly [AdmissionsTestId, string])[];

/**
 * The ESAT and TMUA study plan (simplytk.com/admissions-plan): every specification topic
 * marked from the answers on this phone, and the order to work on them, weakest first.
 */
export default function AdmissionsPlanScreen() {
  const palette = usePalette();
  const [test, setTest] = useState<AdmissionsTestId>('esat');
  const { progress, reset } = useAdmissionsProgress();
  const { modules, started, plan } = useMemo(() => planForTest(test, allAdmissionsBanks(), progress), [test, progress]);
  const anyProgress = Object.keys(progress).length > 0;

  useFocusEffect(hideSplash);

  const confirmReset = () =>
    Alert.alert('Clear everything for both tests?', 'Every answer on this phone is forgotten. This cannot be undone.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Clear it', style: 'destructive', onPress: reset },
    ]);

  return (
    <Screen>
      <Title
        eyebrow="Free ESAT and TMUA practice"
        title="Study plan"
        subtitle="Every topic, marked from your answers. Weakest first."
      />

      <Segmented options={TEST_OPTIONS} value={test} onChange={setTest} />

      <Card>
        <View style={styles.cardHead}>
          <SymbolView name={{ ios: 'target', android: 'target', web: 'target' }} tintColor={palette.tint} size={20} />
          <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
            Work on next
          </Text>
        </View>
        {started.length === 0 ? (
          <>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              {`No ${ADMISSIONS_TEST_NAMES[test]} answers on this phone yet.`}
            </Text>
            <Button
              label="Sit a starter check"
              onPress={() =>
                router.push({
                  pathname: '/admissions/timed',
                  params: { module: modulesForTest(test)[0].id, set: 'check' },
                })
              }
            />
            <Button
              variant="secondary"
              label="Open the question bank"
              onPress={() =>
                router.push({ pathname: '/admissions', params: questionParams({ module: modulesForTest(test)[0].id }) })
              }
            />
          </>
        ) : plan.length === 0 ? (
          <View style={styles.allSecure}>
            <TopicStatusIcon status="secure" />
            <Text style={[styles.body, styles.flex, { color: palette.text }]}>
              Every topic you have started is secure. Try a paper-length set.
            </Text>
          </View>
        ) : (
          <View style={styles.steps}>
            {plan.map((step, index) => (
              <Pressable
                key={`${step.moduleId}:${step.topic}`}
                accessibilityRole="button"
                accessibilityLabel={`${index + 1}. ${step.topic}, ${TOPIC_STATUS_LABELS[step.status]}, ${admissionsModule(step.moduleId).name}. ${step.action}`}
                onPress={() =>
                  router.push({
                    pathname: '/admissions',
                    params: questionParams({
                      module: step.moduleId,
                      topic: step.topic,
                      show: step.status === 'weak' ? 'wrong' : 'all',
                    }),
                  })
                }
                style={({ pressed }) => [styles.step, pressed && { opacity: 0.6 }]}>
                <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
                <View style={styles.flex}>
                  <Text style={[styles.stepTopic, { color: palette.text }]}>{step.topic}</Text>
                  <View style={styles.stepMeta}>
                    <TopicStatusIcon status={step.status} size={13} />
                    <Text style={[styles.metaText, { color: statusColor(palette, step.status) }]}>
                      {TOPIC_STATUS_LABELS[step.status]}
                    </Text>
                    <Text style={[styles.metaText, { color: palette.textSecondary }]}>
                      {admissionsModule(step.moduleId).name}
                    </Text>
                  </View>
                  <Text style={[styles.action, { color: palette.textSecondary }]}>{step.action}</Text>
                </View>
                <SymbolView
                  name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                  tintColor={palette.faint}
                  size={13}
                />
              </Pressable>
            ))}
          </View>
        )}
      </Card>

      {modules.map((entry) => (
        <ModuleTopics key={entry.module.id} entry={entry} />
      ))}

      <Note title="How a topic is marked">
        <NoteText>
          Only your latest answer to each question counts, so getting one right on a second try repairs it. A topic
          is weak when under half of what you have tried is right, secure when at least four in five are right across
          three or more questions, and building in between. It is a guide to where to spend time, not a prediction of
          your score in the test.
        </NoteText>
      </Note>
      <Note title="Where your record is kept">
        <NoteText>
          On this phone, and nowhere else. Nothing about the questions you answer is sent to us or tied to your
          account, so it will not follow you to another device or to simplytk.com, and it goes if you delete the
          app.
          {anyProgress ? (
            <>
              {' '}
              <InlineLink label="Clear my record" onPress={confirmReset} />
            </>
          ) : null}
        </NoteText>
      </Note>

      <Footnote />
    </Screen>
  );
}

function ModuleTopics({ entry }: { entry: ModuleSummary }) {
  const palette = usePalette();
  const { module, summaries, tried, total, counts } = entry;
  return (
    <View style={styles.module}>
      <View style={styles.moduleHead}>
        <Text accessibilityRole="header" style={[styles.moduleName, { color: palette.text }]}>
          {module.fullName}
        </Text>
        <Text accessibilityLabel={`${tried} of ${total} questions tried`} style={[styles.tried, Tabular, { color: palette.text }]}>
          {tried}
          <Text style={[styles.triedOf, { color: palette.textSecondary }]}>{` / ${total} tried`}</Text>
        </Text>
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={counts.map(({ status, count }) => `${count} ${TOPIC_STATUS_LABELS[status].toLowerCase()}`).join(', ')}
        style={[styles.bar, { backgroundColor: palette.raised }]}>
        {counts.map(({ status, count }) =>
          count > 0 && status !== 'new' ? (
            <View
              key={status}
              style={{ width: `${(count / summaries.length) * 100}%`, backgroundColor: statusFill(palette, status) }}
            />
          ) : null,
        )}
      </View>
      <View
        style={[
          styles.topics,
          { backgroundColor: palette.surface, borderColor: palette.hair },
          cardShadow(palette.shadow),
        ]}>
        {summaries.map((summary, index) => {
          const share = summary.tried > 0 ? summary.right / summary.tried : 0;
          const detail =
            summary.tried > 0
              ? `${summary.right} of ${summary.tried} right, ${summary.total - summary.tried} unseen`
              : `${summary.total} questions`;
          return (
            <Pressable
              key={summary.topic}
              accessibilityRole="button"
              accessibilityLabel={`${summary.topic}, ${TOPIC_STATUS_LABELS[summary.status]}, ${detail}`}
              onPress={() =>
                router.push({
                  pathname: '/admissions',
                  params: questionParams({ module: summary.moduleId, topic: summary.topic }),
                })
              }
              style={({ pressed }) => [
                styles.topic,
                index > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth },
                pressed && { backgroundColor: palette.muted },
              ]}>
              <TopicStatusIcon status={summary.status} />
              <Text numberOfLines={1} style={[styles.topicName, { color: palette.text }]}>
                {summary.topic}
              </Text>
              <TopicMeter status={summary.status} share={share} />
              <Text style={[styles.topicCount, Tabular, { color: palette.textSecondary }]}>
                {summary.tried > 0 ? `${summary.right}/${summary.tried}` : summary.total}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  allSecure: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  steps: {
    gap: Spacing.four,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  stepNumber: {
    width: 20,
    alignSelf: 'flex-start',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  stepTopic: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  stepMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: 2,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  action: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: Spacing.one,
  },
  module: {
    gap: Spacing.three,
  },
  moduleHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  moduleName: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  tried: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  triedOf: {
    fontSize: 14,
    fontWeight: '500',
  },
  bar: {
    flexDirection: 'row',
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  topics: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    minHeight: 48,
  },
  topicName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  topicCount: {
    width: 40,
    textAlign: 'right',
    fontSize: 13,
  },
});
