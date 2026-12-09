import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { BandMeter, Dice } from '@/components/tools/quant-interview-parts';
import { Button, Card, Hero, Kicker, Pill, SectionHeader } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { tierNote } from '@/lib/ai-tools';
import {
  bandTone,
  formatBand,
  modelAnswerFor,
  QUANT_READINESS_LABELS,
  QUANT_READINESS_LINES,
  QUANT_ROUND_DRILLS,
  QUANT_ROUND_LABELS,
  reportRounds,
  settlement,
  weakestRound,
  type QuantLogEntry,
  type QuantMarketLog,
} from '@/lib/quant-interview';
import type { MathsMark, QuantItemMark, QuantModelAnswer, QuantReport, QuantSession, QuantStyle } from '@/lib/quant-interview-api';
import { openSitePath } from '@/lib/web-pages';

/**
 * The quant interview's report, as on the site: the overall band and what it reads as, a
 * band per round with the weakest marked, the one thing to fix first with its drill, the
 * numbers behind the bands, then every answer with its marks and the model answer.
 */
export function QuantReportView({
  session,
  heading,
  weights,
  report,
  log,
  mathsMark,
  market,
  faces,
  answers,
  onAgain,
}: {
  session: QuantSession;
  /** The style and length, for the kicker. */
  heading: string;
  weights: QuantStyle['weights'] | undefined;
  report: QuantReport;
  log: QuantLogEntry[];
  mathsMark: MathsMark | null;
  market: QuantMarketLog;
  faces: (number | null)[];
  answers: QuantModelAnswer[] | null;
  onAgain: () => void;
}) {
  const palette = usePalette();
  const weakest = weakestRound(weights, report.bands);
  const drill = weakest ? QUANT_ROUND_DRILLS[weakest] : null;
  const { stats } = report;
  const settled = settlement(faces);

  const numbers = [
    stats.mathsAttempted !== undefined
      ? { label: 'Arithmetic', value: `${stats.mathsCorrect ?? 0}/${stats.mathsAttempted}`, detail: `${stats.mathsPerMinute ?? 0} a minute` }
      : null,
    stats.probabilityAsked !== undefined
      ? { label: 'Numbers right', value: `${stats.probabilityCorrect ?? 0}/${stats.probabilityAsked}`, detail: null }
      : null,
    stats.marketScore !== undefined
      ? {
          label: 'Market quotes',
          value: `${stats.marketScore}`,
          detail: `of 1000, ${stats.marketEdgeLostPerRound ?? 0} edge lost a round`,
        }
      : null,
    stats.intervalContainedTruth !== undefined
      ? { label: 'Interval', value: stats.intervalContainedTruth ? 'Hit' : 'Miss', detail: null }
      : null,
  ].filter((n): n is { label: string; value: string; detail: string | null } => n !== null);

  return (
    <>
      <Hero>
        <Kicker color={palette.tint}>{heading}</Kicker>
        <View
          accessible
          accessibilityLabel={`${formatBand(report.overall)} out of 5. ${QUANT_READINESS_LABELS[report.readiness]}`}
          style={styles.overall}>
          <Text style={[styles.overallValue, { color: palette.text }, Tabular]}>
            {formatBand(report.overall)}
            <Text style={[styles.overallOutOf, { color: palette.textSecondary }]}>/5</Text>
          </Text>
          <Text style={[styles.readiness, { color: palette.text }]}>{QUANT_READINESS_LABELS[report.readiness]}</Text>
        </View>
        <Text style={[styles.heroBody, { color: palette.textSecondary }]}>{QUANT_READINESS_LINES[report.readiness]}</Text>
      </Hero>
      <Note text="Bands 1 to 5 against the offer standard. Practice, not a prediction." />

      <Card style={styles.card}>
        <Kicker>Your bands</Kicker>
        {reportRounds(report.bands).map((kind) => (
          <BandMeter key={kind} kind={kind} value={report.bands[kind] ?? 1} weakest={kind === weakest} />
        ))}
      </Card>

      <Card style={styles.card}>
        <Kicker>Fix first</Kicker>
        <Text style={[styles.body, { color: palette.text }]}>{report.fixFirst}</Text>
        {drill ? (
          <Button
            variant="secondary"
            label={drill.label}
            icon={{ ios: 'stopwatch', android: 'timer' }}
            onPress={() => openSitePath(drill.path, drill.label)}
          />
        ) : null}
      </Card>

      {numbers.length ? (
        <Card style={styles.numbers}>
          {numbers.map((n) => (
            <View
              key={n.label}
              accessible
              accessibilityLabel={`${n.label}: ${n.value}${n.detail ? `, ${n.detail}` : ''}`}
              style={styles.number}>
              <Text style={[styles.numberLabel, { color: palette.textSecondary }]}>{n.label}</Text>
              <Text style={[styles.numberValue, Tabular, { color: palette.text }]}>{n.value}</Text>
              {n.detail ? <Text style={[styles.meta, { color: palette.faint }]}>{n.detail}</Text> : null}
            </View>
          ))}
        </Card>
      ) : null}

      <Note text={tierNote(session.tier)} />

      {mathsMark || log.length || market.quotes.length ? <SectionHeader title="Round by round" /> : null}

      {mathsMark ? (
        <Card style={styles.card}>
          <View style={styles.head}>
            <Text style={[styles.round, { color: palette.text }]}>{QUANT_ROUND_LABELS.mental_maths}</Text>
            <Text style={[styles.meta, Tabular, styles.strong, { color: palette.text }]}>
              {`${mathsMark.correct}/${mathsMark.attempted} in ${mathsMark.seconds}s`}
            </Text>
          </View>
          <Text style={[styles.meta, { color: palette.textSecondary }]}>Par is ten a minute at ninety percent accuracy.</Text>
          {mathsMark.missed.map((miss, i) => (
            <Text key={`${miss.text}-${i}`} style={[styles.meta, Tabular, { color: palette.text }]}>
              {`${miss.text} = ${miss.answer}`}
              <Text style={{ color: palette.textSecondary }}>{` (you: ${miss.given === null ? 'skipped' : miss.given})`}</Text>
            </Text>
          ))}
        </Card>
      ) : null}

      {log.map((entry, i) => {
        const model = modelAnswerFor(answers, entry.prompt);
        return (
          <Card key={`${entry.prompt}-${i}`} style={styles.card}>
            <View style={styles.head}>
              <Text style={[styles.round, { color: palette.text }]}>{QUANT_ROUND_LABELS[entry.kind]}</Text>
              {entry.mark.correct !== null ? (
                <SymbolView
                  accessibilityLabel={entry.mark.correct ? 'Number right' : 'Number wrong'}
                  name={
                    entry.mark.correct
                      ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                      : { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }
                  }
                  tintColor={entry.mark.correct ? palette.success : palette.danger}
                  size={18}
                />
              ) : null}
              <Pill label={`Band ${entry.mark.band}`} tone={bandTone(entry.mark.band)} />
            </View>
            <Text style={[styles.body, { color: palette.text }]}>{entry.prompt}</Text>
            <Said text={entry.transcript} />
            <Feedback mark={entry.mark} />
            {entry.followUp ? (
              <View style={[styles.followUp, { borderLeftColor: palette.hair }]}>
                <Kicker>{`Follow-up · Band ${entry.followUp.mark.band}`}</Kicker>
                <Text style={[styles.body, { color: palette.text }]}>{entry.followUp.question}</Text>
                <Said text={entry.followUp.transcript} />
                <Feedback mark={entry.followUp.mark} />
              </View>
            ) : null}
            {model ? (
              <View style={[styles.model, { backgroundColor: palette.tintSoft }]}>
                <Kicker color={palette.tint}>Model answer</Kicker>
                <Text selectable style={[styles.body, { color: palette.text }]}>
                  {model}
                </Text>
              </View>
            ) : null}
          </Card>
        );
      })}

      {market.quotes.length ? (
        <Card style={styles.card}>
          <Text style={[styles.round, { color: palette.text }]}>{`${QUANT_ROUND_LABELS.market_making}: the quotes`}</Text>
          <Dice faces={faces} />
          <Text style={[styles.meta, { color: palette.textSecondary }]}>
            {settled !== null ? `Settled at ${settled}.` : 'Not played to settlement.'} Fair value is the visible sum plus 3.5 for
            each hidden die, moved by what the fills told you.
          </Text>
          {market.quotes.map((quote, i) => (
            <Text key={i} style={[styles.meta, { color: palette.text }]}>
              {`Quote ${i + 1}: `}
              {quote.bid === null ? (
                'no quote in time.'
              ) : (
                <Text style={[styles.strong, Tabular]}>{`${quote.bid} at ${quote.ask}.`}</Text>
              )}
              {` ${quote.line}`}
            </Text>
          ))}
        </Card>
      ) : null}

      <Button label="Run another" icon={{ ios: 'arrow.clockwise', android: 'refresh' }} onPress={onAgain} />
    </>
  );
}

/** What the student answered, in quotes. */
function Said({ text }: { text: string }) {
  const palette = usePalette();
  if (!text.trim()) return null;
  return <Text style={[styles.meta, { color: palette.textSecondary }]}>{`“${text.trim()}”`}</Text>;
}

/** The interviewer's points on an answer. */
function Feedback({ mark }: { mark: QuantItemMark }) {
  const palette = usePalette();
  if (!mark.feedback.length) return null;
  return (
    <View style={styles.points}>
      {mark.feedback.map((point, i) => (
        <View key={`${i}-${point.slice(0, 16)}`} style={styles.point}>
          <View style={[styles.dot, { backgroundColor: palette.tint }]} />
          <Text style={[styles.body, styles.flex, { color: palette.text }]}>{point}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overall: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
  },
  overallValue: {
    fontSize: 56,
    lineHeight: 64,
    fontWeight: '700',
    letterSpacing: -2,
  },
  overallOutOf: {
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 0,
  },
  readiness: {
    fontSize: 17,
    fontWeight: '700',
  },
  heroBody: {
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    gap: Spacing.three,
  },
  numbers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.four,
  },
  number: {
    width: '50%',
    gap: 2,
    paddingRight: Spacing.two,
  },
  numberLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  numberValue: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  round: {
    flex: 1,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  meta: {
    fontSize: 14,
    lineHeight: 20,
  },
  strong: {
    fontWeight: '600',
  },
  followUp: {
    borderLeftWidth: 2,
    paddingLeft: Spacing.three,
    gap: Spacing.two,
  },
  model: {
    borderRadius: 12,
    padding: Spacing.three,
    gap: 4,
  },
  points: {
    gap: Spacing.two,
  },
  point: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
  },
  flex: {
    flex: 1,
  },
});
