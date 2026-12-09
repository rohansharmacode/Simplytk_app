import { router, useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { NoteCard, SmallPrint, TopicMeter, TopicStatusIcon, useStatusColor } from '@/components/universities';
import { Button, Card, Kicker, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { allAdmissionsBanks, summariseTopics, TOPIC_STATUS_LABELS, type TopicStatus, type TopicSummary } from '@/lib/admissions/practice';
import { planFor } from '@/lib/admissions/plan';
import { useAdmissionsProgress } from '@/lib/admissions/progress';
import { ADMISSIONS_TEST_NAMES, admissionsModule, modulesForTest, type AdmissionsTestId } from '@/lib/admissions/types';
import { NON_AFFILIATION } from '@/lib/universities/imperial';
import { hideSplash } from '@/lib/splash';

const TEST_OPTIONS = [
  ['esat', ADMISSIONS_TEST_NAMES.esat],
  ['tmua', ADMISSIONS_TEST_NAMES.tmua],
] as const;

const STATUS_ORDER: readonly TopicStatus[] = ['secure', 'building', 'weak', 'new'];

/** simplytk.com/admissions-plan: every topic marked from the student's answers, weakest first. */
export default function StudyPlanScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [test, setTest] = useState<AdmissionsTestId>('esat');
  const { progress, reset } = useAdmissionsProgress();
  const banks = allAdmissionsBanks();

  const modules = useMemo(
    () => modulesForTest(test).map((module) => ({ module, summaries: summariseTopics(module, banks[module.id], progress) })),
    [banks, progress, test],
  );
  const { started, plan } = planFor(modules);
  const anyProgress = Object.keys(progress).length > 0;

  const confirmReset = () =>
    Alert.alert('Clear everything for both tests?', 'Your answers on this phone are deleted.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Clear it', style: 'destructive', onPress: reset },
    ]);

  return (
    <Screen>
      <Title eyebrow="Free ESAT and TMUA practice" title="Study plan" subtitle="Every topic, marked from your answers. Weakest first." />
      <Segmented options={TEST_OPTIONS} value={test} onChange={setTest} />

      <Card>
        <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
          Work on next
        </Text>
        {started === 0 ? (
          <>
            <Text style={[styles.body, { color: palette.textSecondary }]}>{`No ${ADMISSIONS_TEST_NAMES[test]} answers on this phone yet.`}</Text>
            <Button
              label="Sit a starter check"
              onPress={() =>
                router.push({ pathname: '/universities/timed', params: { module: modulesForTest(test)[0].id, set: 'check' } })
              }
            />
          </>
        ) : plan.length === 0 ? (
          <Text style={[styles.body, { color: palette.text }]}>Every topic you have started is secure. Try a paper-length set.</Text>
        ) : (
          plan.map((step, index) => (
            <Pressable
              key={`${step.moduleId}:${step.topic}`}
              accessibilityRole="button"
              accessibilityLabel={`${index + 1}. ${step.topic}, ${TOPIC_STATUS_LABELS[step.status]}. ${step.action}`}
              onPress={() =>
                router.push({
                  pathname: '/universities/questions',
                  params: { module: step.moduleId, topic: step.topic, ...(step.status === 'weak' ? { show: 'wrong' } : {}) },
                })
              }
              style={({ pressed }) => [styles.step, pressed && { opacity: 0.6 }]}>
              <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
              <View style={styles.flex}>
                <Text style={[styles.stepTopic, { color: palette.text }]}>{step.topic}</Text>
                <StatusLine status={step.status} extra={admissionsModule(step.moduleId).name} />
                <Text style={[styles.action, { color: palette.textSecondary }]}>{step.action}</Text>
              </View>
            </Pressable>
          ))
        )}
      </Card>

      {modules.map(({ module, summaries }) => (
        <ModuleTopics key={module.id} name={module.fullName} summaries={summaries} />
      ))}

      <NoteCard title="How a topic is marked">
        Only your latest answer to each question counts, so getting one right on a second try repairs it. A topic is weak
        when under half of what you have tried is right, secure when at least four in five are right across three or more
        questions, and building in between. It is a guide to where to spend time, not a prediction of your score in the
        test.
      </NoteCard>
      <NoteCard title="Where your record is kept">
        On this phone, and nowhere else. Nothing about the questions you answer is sent to us or tied to your account, so it
        will not follow you to another device or to simplytk.com.
      </NoteCard>
      {anyProgress ? <Button variant="secondary" label="Clear my record" onPress={confirmReset} /> : null}

      <SmallPrint>{`${NON_AFFILIATION} ESAT and TMUA are run by UAT-UK; all trade marks belong to their owners.`}</SmallPrint>
    </Screen>
  );
}

function StatusLine({ status, extra }: { status: TopicStatus; extra?: string }) {
  const palette = usePalette();
  const color = useStatusColor()(status);
  return (
    <View style={styles.statusLine}>
      <TopicStatusIcon status={status} />
      <Text style={[styles.statusText, { color }]}>{TOPIC_STATUS_LABELS[status]}</Text>
      {extra ? <Text style={[styles.statusText, { color: palette.textSecondary }]}>{extra}</Text> : null}
    </View>
  );
}

function ModuleTopics({ name, summaries }: { name: string; summaries: TopicSummary[] }) {
  const palette = usePalette();
  const statusColor = useStatusColor();
  const tried = summaries.reduce((sum, topic) => sum + topic.tried, 0);
  const total = summaries.reduce((sum, topic) => sum + topic.total, 0);
  const counts = STATUS_ORDER.map((status) => ({ status, count: summaries.filter((topic) => topic.status === status).length }));
  return (
    <Card>
      <View style={styles.moduleHead}>
        <Text accessibilityRole="header" style={[styles.heading, styles.flex, { color: palette.text }]}>
          {name}
        </Text>
        <Text style={[styles.tried, Tabular, { color: palette.text }]}>
          {tried}
          <Text style={[styles.triedOf, { color: palette.textSecondary }]}>{` / ${total} tried`}</Text>
        </Text>
      </View>
      <View
        accessible
        accessibilityLabel={counts.map(({ status, count }) => `${count} ${TOPIC_STATUS_LABELS[status].toLowerCase()}`).join(', ')}
        style={[styles.statusBar, { backgroundColor: palette.raised }]}>
        {counts.map(({ status, count }) =>
          count > 0 && status !== 'new' ? (
            <View key={status} style={{ width: `${(count / summaries.length) * 100}%`, backgroundColor: statusColor(status) }} />
          ) : null,
        )}
      </View>
      <Kicker>Topics</Kicker>
      {summaries.map((summary) => (
        <Pressable
          key={summary.topic}
          accessibilityRole="button"
          accessibilityLabel={`${summary.topic}, ${TOPIC_STATUS_LABELS[summary.status]}, ${
            summary.tried > 0 ? `${summary.right} of ${summary.tried} right, ${summary.total - summary.tried} unseen` : `${summary.total} questions`
          }`}
          onPress={() => router.push({ pathname: '/universities/questions', params: { module: summary.moduleId, topic: summary.topic } })}
          style={({ pressed }) => [styles.topicRow, pressed && { opacity: 0.6 }]}>
          <TopicStatusIcon status={summary.status} />
          <Text numberOfLines={1} style={[styles.topicName, { color: palette.text }]}>
            {summary.topic}
          </Text>
          <TopicMeter status={summary.status} share={summary.tried > 0 ? summary.right / summary.tried : 0} />
          <Text style={[styles.topicCount, Tabular, { color: palette.textSecondary }]}>
            {summary.tried > 0 ? `${summary.right}/${summary.tried}` : summary.total}
          </Text>
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingVertical: Spacing.one,
  },
  stepNumber: {
    width: 18,
    fontSize: 17,
    fontWeight: '700',
  },
  stepTopic: {
    fontSize: 16,
    fontWeight: '700',
  },
  action: {
    fontSize: 14,
    lineHeight: 20,
  },
  flex: {
    flex: 1,
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  moduleHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  tried: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  triedOf: {
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 0,
  },
  statusBar: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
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
    width: 40,
    textAlign: 'right',
    fontSize: 12,
  },
});
