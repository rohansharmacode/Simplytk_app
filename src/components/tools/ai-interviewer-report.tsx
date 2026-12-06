import { StyleSheet, View } from 'react-native';

import { Note, Points } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { Button, Card, Hero, Kicker, onHero, SectionHeader } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { AiInterviewerSetup, AnswerReview, Interview, InterviewReport } from '@/lib/ai-interviewer-api';
import {
  bandTone,
  coverageLine,
  formatBand,
  kindLabel,
  questionSummary,
  readinessText,
  type InterviewLogEntry,
} from '@/lib/ai-interviewer';
import { tierNote } from '@/lib/ai-tools';

/** A band out of 5 in its colour, as a small badge. */
function BandBadge({ band }: { band: number }) {
  const palette = usePalette();
  const colors = toneColors(palette, bandTone(band));
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.badgeText, Tabular, { color: colors.fg }]}>{`Band ${formatBand(band)}`}</Text>
    </View>
  );
}

/** A plain bulleted list inside a card. */
function Bullets({ items }: { items: string[] }) {
  const palette = usePalette();
  if (!items.length) return null;
  return (
    <View style={styles.bullets}>
      {items.map((item, i) => (
        <View key={`${i}-${item.slice(0, 16)}`} style={styles.bullet}>
          <View style={[styles.dot, { backgroundColor: palette.textSecondary }]} />
          <Text style={[styles.body, styles.flex, { color: palette.text }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** The mean band of each topic, with a bar to read them at a glance. */
function TopicBands({ topics }: { topics: InterviewReport['topics'] }) {
  const palette = usePalette();
  if (!topics.length) return null;
  return (
    <Card style={styles.card}>
      <Kicker>By topic</Kicker>
      {topics.map((topic) => {
        const colors = toneColors(palette, bandTone(topic.band));
        const share = Math.max(0, Math.min(1, topic.band / 5));
        return (
          <View
            key={topic.topic}
            accessible
            accessibilityLabel={`${topic.topic}, band ${formatBand(topic.band)} out of 5`}
            style={styles.topic}>
            <View style={styles.topicHead}>
              <Text style={[styles.topicName, { color: palette.text }]}>{topic.topic}</Text>
              <Text style={[styles.topicBand, Tabular, { color: colors.fg }]}>{formatBand(topic.band)}</Text>
            </View>
            <View style={[styles.track, { backgroundColor: palette.raised }]}>
              <View style={[styles.fill, { backgroundColor: colors.fg, width: `${share * 100}%` }]} />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

function QuestionCard({
  number,
  kind,
  topic,
  prompt,
  summary,
  loading,
}: {
  number: number;
  kind: string;
  topic: string;
  prompt: string;
  summary: ReturnType<typeof questionSummary>;
  loading: boolean;
}) {
  const palette = usePalette();
  const strong = summary.lookFor.length > 0 || summary.modelAnswer.length > 0;
  return (
    <Card style={styles.card}>
      <View style={styles.questionHead}>
        <View style={styles.flex}>
          <Kicker>{`Question ${number} · ${kind} · ${topic}`}</Kicker>
        </View>
        {summary.band !== null ? (
          <BandBadge band={summary.band} />
        ) : (
          <Text style={[styles.small, { color: palette.faint }]}>Not answered</Text>
        )}
      </View>
      <Text style={[styles.prompt, { color: palette.text }]}>{prompt}</Text>
      {summary.transcript ? (
        <Text selectable style={[styles.body, styles.said, { color: palette.textSecondary }]}>
          {summary.transcript}
        </Text>
      ) : null}
      <Bullets items={summary.feedback} />
      {summary.followUp ? (
        <View style={styles.block}>
          <Kicker>Follow-up</Kicker>
          <Text style={[styles.body, { color: palette.text }]}>{summary.followUp}</Text>
          {summary.followUpTranscript ? (
            <Text selectable style={[styles.body, styles.said, { color: palette.textSecondary }]}>
              {summary.followUpTranscript}
            </Text>
          ) : null}
          <Bullets items={summary.followUpFeedback} />
        </View>
      ) : null}
      {strong ? (
        <View style={[styles.inset, { backgroundColor: palette.raised }]}>
          {summary.lookFor.length ? (
            <>
              <Kicker>What a strong answer covers</Kicker>
              <Bullets items={summary.lookFor} />
            </>
          ) : null}
          {summary.modelAnswer ? (
            <Text selectable style={[styles.body, { color: palette.text }]}>
              <Text style={styles.bold}>Model answer: </Text>
              {summary.modelAnswer}
            </Text>
          ) : null}
        </View>
      ) : loading ? (
        <Text style={[styles.small, { color: palette.faint }]}>Loading the model answer</Text>
      ) : null}
    </Card>
  );
}

/**
 * The report: the overall band and what it means, the band per topic, what went well and
 * what to fix first, then every question with what was said, how it was marked and what a
 * strong answer covers.
 */
export function InterviewReportView({
  interview,
  report,
  setup,
  log,
  answers,
  answersLoading,
  answersError,
  retryAnswers,
  onAgain,
}: {
  interview: Interview;
  report: InterviewReport;
  setup: Pick<AiInterviewerSetup, 'kinds' | 'readiness'>;
  log: InterviewLogEntry[];
  answers: AnswerReview[] | null;
  answersLoading: boolean;
  answersError: string | null;
  retryAnswers: () => void;
  onAgain: () => void;
}) {
  const palette = usePalette();
  const readiness = readinessText(setup, report.readiness);
  const coverage = coverageLine(report);
  return (
    <>
      <Hero>
        <Kicker color={onHero.secondary}>{interview.title}</Kicker>
        <View
          accessible
          accessibilityLabel={`Overall band ${formatBand(report.overall)} out of 5. ${readiness.label}`}
          style={styles.overall}>
          <Text style={[styles.overallBand, Tabular]}>
            {formatBand(report.overall)}
            <Text style={styles.overallOutOf}>/5</Text>
          </Text>
          <Text style={styles.readiness}>{readiness.label}</Text>
        </View>
        {readiness.line ? <Text style={styles.heroBody}>{readiness.line}</Text> : null}
        {coverage ? <Text style={styles.heroNote}>{coverage}</Text> : null}
        <Button variant="onHero" label="Run another" icon={{ ios: 'arrow.clockwise', android: 'refresh' }} onPress={onAgain} />
      </Hero>
      <Note text="Bands 1 to 5 against what a strong answer to each question contains. Practice, not a prediction." />
      <Note text={tierNote(interview.tier)} />

      <TopicBands topics={report.topics} />
      <Points title="What went well" points={report.strengths} tone="green" />
      {report.fixFirst ? (
        <Card style={styles.card}>
          <Kicker>Fix first</Kicker>
          <Text style={[styles.body, { color: palette.text }]}>{report.fixFirst}</Text>
        </Card>
      ) : null}

      <SectionHeader title="Question by question" count={interview.questions.length} />
      <Note text="What you said, how it was marked, and what a strong answer covers." />
      {interview.questions.map((question) => (
        <QuestionCard
          key={question.index}
          number={question.index + 1}
          kind={kindLabel(setup.kinds, question.kind)}
          topic={question.topic}
          prompt={question.prompt}
          summary={questionSummary(
            question.index,
            report,
            log.find((entry) => entry.index === question.index),
            answers?.find((answer) => answer.index === question.index),
          )}
          loading={answersLoading}
        />
      ))}
      {answersError ? (
        <Card style={styles.card}>
          <Note text={`Could not load the model answers. ${answersError}`} tone="error" />
          <Button variant="secondary" label="Try again" onPress={retryAnswers} />
        </Card>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    fontWeight: '600',
  },
  bold: {
    fontWeight: '700',
  },
  said: {
    fontStyle: 'italic',
  },
  prompt: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  block: {
    gap: Spacing.two,
  },
  inset: {
    borderRadius: Radius.small,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  questionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  bullets: {
    gap: Spacing.two,
  },
  bullet: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 9,
  },
  topic: {
    gap: 6,
  },
  topicHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  topicName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  topicBand: {
    fontSize: 17,
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  overall: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
  },
  overallBand: {
    color: onHero.text,
    fontSize: 56,
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  overallOutOf: {
    color: onHero.secondary,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0,
  },
  readiness: {
    color: onHero.text,
    fontSize: 18,
    fontWeight: '700',
  },
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  heroNote: {
    color: onHero.secondary,
    fontSize: 13,
    lineHeight: 18,
  },
});
