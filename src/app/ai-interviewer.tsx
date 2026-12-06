import { useFocusEffect, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';

import { Note } from '@/components/ai-tool';
import { ToggleRow } from '@/components/community';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { InterviewReportView } from '@/components/tools/ai-interviewer-report';
import { InterviewRun, useReadAloud } from '@/components/tools/ai-interviewer-run';
import { ChoiceTiles, CvChoiceField, FocusExamples, type CvChoice } from '@/components/tools/ai-interviewer-setup';
import { Button, Card, Empty, Group, Hero, Kicker, Loading, onHero, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import {
  finishInterview,
  getAiInterviewer,
  getAnswerReviews,
  startInterview,
  type AnswerReview,
  type Interview,
  type InterviewCv,
  type InterviewDifficulty,
  type InterviewLength,
  type InterviewReport,
} from '@/lib/ai-interviewer-api';
import {
  bandTone,
  formatBand,
  handedText,
  quotaExhausted,
  readinessText,
  shortDate,
  type InterviewLogEntry,
} from '@/lib/ai-interviewer';
import { quotaLine } from '@/lib/ai-tools';
import { pickCv } from '@/lib/pick-cv';
import { hideSplash } from '@/lib/splash';

type Stage = 'setup' | 'interview' | 'finishing' | 'report';

/** The site's own caps on a focus and a job advert handed over from another screen. */
const HANDED_FOCUS_MAX = 1500;
const HANDED_JOB_MAX = 8000;

const NOTHING_MARKED = 'The interview ended before any answer was marked, so there is no report this time.';

function interviewCv(choice: CvChoice): InterviewCv {
  if (choice.kind === 'saved') return { cvRatingId: choice.id };
  if (choice.kind === 'file') return choice.file;
  return null;
}

/**
 * The AI Interviewer: a mock interview on whatever the student chooses. They say what it is
 * for (the role, the firm, the topics), add the job advert and their CV if they like, and it
 * plans the questions, asks them one at a time (read aloud by the phone), follows up and marks
 * every answer, then writes a report. On the site it is spoken; here answers are typed or
 * dictated with the keyboard's mic. `focus` and `jobDescription` can be handed over as params.
 */
export default function AiInterviewerScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ focus?: string; jobDescription?: string }>();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getAiInterviewer);
  const [focus, setFocus] = useState(() => handedText(params.focus, HANDED_FOCUS_MAX));
  const [jobDescription, setJobDescription] = useState(() => handedText(params.jobDescription, HANDED_JOB_MAX));
  const [cv, setCv] = useState<CvChoice>({ kind: 'none' });
  const [length, setLength] = useState<InterviewLength>('short');
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('standard');
  const [readAloud, setReadAloud] = useReadAloud();
  const [stage, setStage] = useState<Stage>('setup');
  const [interview, setInterview] = useState<Interview | null>(null);
  const [log, setLog] = useState<InterviewLogEntry[]>([]);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [answers, setAnswers] = useState<AnswerReview[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const starting = useRun();
  const picking = useRun();
  const writing = useRun();
  const reviewing = useRun();

  useFocusEffect(hideSplash);

  // Going back mid-interview would lose it, so it asks first.
  usePreventRemove(stage === 'interview' && !leaving, ({ repeat }) => {
    Alert.alert('Leave the interview?', 'The report is only written when you end the interview here.', [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  async function upload() {
    const file = await picking.run(pickCv);
    if (file) setCv({ kind: 'file', file });
  }

  async function start() {
    if (!data) return;
    const plan = await starting.run(() =>
      startInterview({
        focus: focus.trim().slice(0, data.limits.focusMax),
        jobDescription: jobDescription.trim().slice(0, data.limits.jobMax),
        length,
        difficulty,
        cv: interviewCv(cv),
      }),
    );
    if (!plan) return;
    setNotice(null);
    setInterview(plan);
    setLog([]);
    setReport(null);
    setAnswers(null);
    setStage('interview');
    void reload();
  }

  async function loadAnswers(id: string) {
    const list = await reviewing.run(() => getAnswerReviews(id));
    if (list) setAnswers(list);
  }

  async function writeReport(id: string) {
    const result = await writing.run(() => finishInterview(id));
    if (!result) return;
    setReport(result);
    setStage('report');
    void reload();
    void loadAnswers(id);
  }

  function finished(entries: InterviewLogEntry[]) {
    setLog(entries);
    if (!interview || entries.length === 0) {
      setInterview(null);
      setStage('setup');
      setNotice(NOTHING_MARKED);
      return;
    }
    setStage('finishing');
    void writeReport(interview.id);
  }

  function again() {
    setInterview(null);
    setLog([]);
    setReport(null);
    setAnswers(null);
    setNotice(null);
    setStage('setup');
  }

  const focusReady = !!data && focus.trim().length >= data.limits.focusMin;
  const exhausted = data ? quotaExhausted(data.quota) : false;

  return (
    <Screen key={stage} refreshing={stage === 'setup' && refreshing} onRefresh={stage === 'setup' ? refresh : undefined}>
      <Title eyebrow={interview && stage !== 'setup' ? interview.title : 'Interview prep'} title="AI Interviewer" />

      {stage === 'setup' ? (
        <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/ai-interviewer', title: 'AI Interviewer' }} />
      ) : null}

      {data && stage === 'setup' ? (
        <>
          <Hero>
            <Kicker color={onHero.secondary}>A mock interview on anything</Kicker>
            <Text style={styles.heroBody}>
              Tell it what the interview is for. It plans the questions, asks them one at a time, follows up and marks every
              answer.
            </Text>
          </Hero>
          <Note text={notice} />

          <Card style={styles.card}>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              What should it interview you on?
            </Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              The role and the firm, the round, and the topics you want asked. The more specific you are, the closer the
              questions get to the real thing.
            </Text>
            <Field
              label="What to be interviewed on"
              multiline
              minHeight={120}
              placeholder={data.examples[0]}
              value={focus}
              onChangeText={(text) => setFocus(text.slice(0, data.limits.focusMax))}
            />
            <FocusExamples examples={data.examples} value={focus} onPick={setFocus} />
          </Card>

          <Card style={styles.card}>
            <Field
              label="The job description (optional)"
              multiline
              minHeight={110}
              placeholder="Paste the advert"
              hint="The questions follow what the role asks for."
              value={jobDescription}
              onChangeText={(text) => setJobDescription(text.slice(0, data.limits.jobMax))}
            />
            <CvChoiceField
              cvs={data.cvs}
              choice={cv}
              onChange={setCv}
              onUpload={() => void upload()}
              uploading={picking.busy}
              error={picking.error}
            />
          </Card>

          <Card style={styles.card}>
            <ChoiceTiles
              label="Length"
              options={data.lengths.map((option) => ({
                key: option.key,
                label: option.label,
                detail: `${option.questions} questions, ${option.detail}`,
                icon: { ios: 'clock', android: 'schedule' },
              }))}
              value={length}
              onChange={setLength}
            />
            <ChoiceTiles
              label="Difficulty"
              options={data.difficulties.map((option) => ({
                key: option.key,
                label: option.label,
                detail: option.detail,
                icon:
                  option.key === 'tough'
                    ? { ios: 'flame', android: 'local_fire_department' }
                    : { ios: 'gauge.with.dots.needle.33percent', android: 'speed' },
              }))}
              value={difficulty}
              onChange={setDifficulty}
            />
            <ToggleRow
              title="Read questions aloud"
              subtitle="In your phone’s voice. Answer by typing, or tap the keyboard’s mic and speak."
              value={readAloud}
              onChange={setReadAloud}
            />

            {exhausted ? null : (
              <Button
                label="Start the interview"
                icon={{ ios: 'play.fill', android: 'play_arrow' }}
                busy={starting.busy}
                disabled={!focusReady}
                onPress={() => void start()}
              />
            )}
            <Note
              text={
                starting.busy
                  ? 'Planning your interview. Writing the questions takes up to half a minute.'
                  : exhausted
                    ? null
                    : focusReady
                      ? 'What you type and your CV are used to plan the questions and are not kept.'
                      : 'Say what to be interviewed on first.'
              }
            />
            <Note text={quotaLine(data.quota, 'interview')} />
            <Note text={starting.error} tone="error" />
          </Card>

          {data.sessions.length ? (
            <>
              <SectionHeader title="Your interviews" count={data.sessions.length} />
              <Group>
                {data.sessions.slice(0, 8).map((session) => (
                  <Row
                    key={session.id}
                    icon={{ ios: 'bubble.left.and.bubble.right.fill', android: 'forum' }}
                    tone={bandTone(session.report.overall)}
                    title={session.title}
                    subtitle={[shortDate(session.createdAt), readinessText(data, session.report.readiness).label]
                      .filter(Boolean)
                      .join(' · ')}
                    pill={{ label: formatBand(session.report.overall), tone: bandTone(session.report.overall) }}
                  />
                ))}
              </Group>
            </>
          ) : null}
        </>
      ) : null}

      {interview && stage === 'interview' && data ? (
        <InterviewRun
          interview={interview}
          kinds={data.kinds}
          readAloud={readAloud}
          onReadAloud={setReadAloud}
          onFinish={finished}
        />
      ) : null}

      {interview && stage === 'finishing' ? (
        writing.error ? (
          <Empty
            title="Couldn’t write the report"
            body={writing.error}
            action={
              <>
                <Button label="Try again" onPress={() => void writeReport(interview.id)} />
                <Button variant="secondary" label="Back to the start" onPress={again} />
              </>
            }
          />
        ) : (
          <Card style={styles.card}>
            <Text style={[styles.heading, { color: palette.text }]}>Writing your report</Text>
            <Loading />
          </Card>
        )
      ) : null}

      {interview && report && data && stage === 'report' ? (
        <InterviewReportView
          interview={interview}
          report={report}
          setup={data}
          log={log}
          answers={answers}
          answersLoading={reviewing.busy}
          answersError={reviewing.error}
          retryAnswers={() => void loadAnswers(interview.id)}
          onAgain={again}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    gap: Spacing.three,
  },
  heading: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
});
