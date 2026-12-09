import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Note, Points, Rewrite } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { Card, Kicker, SectionHeader } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { tierNote } from '@/lib/ai-tools';
import type { Option } from '@/lib/site-api';
import { answerScoreTone, limitLabel, lostPoints, QUESTION_TYPE_LABELS } from '@/lib/written-answers';
import type { WrittenAnswerScore } from '@/lib/written-answers-api';

function labelFor(options: Option[], key: string): string {
  return options.find((option) => option.key === key)?.label ?? key;
}

/**
 * A scored answer, laid out as the site lays it out: the number, the checks counted from the
 * answer itself, the criteria for this kind of question, what cost points, then what to change.
 */
export function ScoreResultView({ result, sectors, levels }: { result: WrittenAnswerScore; sectors: Option[]; levels: Option[] }) {
  const palette = usePalette();
  const tone = toneColors(palette, answerScoreTone(result.score));
  const lost = lostPoints(result);
  const marked = QUESTION_TYPE_LABELS[result.questionType]?.toLowerCase() ?? 'an answer';
  return (
    <View style={styles.stack}>
      <Note text={tierNote(result.tier)} />
      <Card style={styles.card}>
        <Kicker>Answer score</Kicker>
        <Text
          accessibilityLabel={`${result.score} out of 100`}
          maxFontSizeMultiplier={1.3}
          style={[styles.score, Tabular, { color: tone.fg }]}>
          {result.score}
        </Text>
        <Text style={[styles.detail, { color: palette.textSecondary }]}>
          {`out of 100 · ${result.used.toLocaleString('en-GB')} of ${limitLabel(result.limit)} · marked as ${marked}`}
        </Text>
        {result.verdict ? <Text style={[styles.body, { color: palette.text }]}>{result.verdict}</Text> : null}
      </Card>

      <Points title="Parts of the question you have not answered" points={result.missingParts} tone="amber" />

      {result.checks.length ? (
        <Card style={styles.card}>
          <Kicker>Before anyone reads it for content</Kicker>
          <Text style={[styles.detail, { color: palette.textSecondary }]}>Checked from the answer itself, not by the model.</Text>
          {result.checks.map((check) => {
            const colors = toneColors(palette, check.passed ? 'green' : 'amber');
            return (
              <View
                key={check.name}
                style={styles.check}
                accessible
                accessibilityLabel={`${check.name}: ${check.passed ? 'passed' : 'needs work'}. ${check.detail}`}>
                <SymbolView
                  name={
                    check.passed
                      ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                      : { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' }
                  }
                  tintColor={colors.fg}
                  size={17}
                  style={styles.checkIcon}
                />
                <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>
                  <Text style={[styles.strong, { color: palette.text }]}>{check.name}</Text>
                  {` ${check.detail}`}
                </Text>
              </View>
            );
          })}
        </Card>
      ) : null}

      {result.categories.length ? (
        <Card style={styles.card}>
          <Kicker>What this kind of question is marked on</Kicker>
          {result.categories.map((category) => (
            <View key={category.key} style={styles.category}>
              <View style={styles.categoryHead}>
                <Text style={[styles.categoryName, { color: palette.text }]}>{category.name}</Text>
                <Text style={[styles.detail, Tabular, { color: palette.textSecondary }]}>{`${category.score} / 10`}</Text>
              </View>
              <View
                style={[styles.track, { backgroundColor: palette.raised }]}
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={category.name}
                accessibilityValue={{ min: 0, max: 10, now: category.score }}>
                <View
                  style={[
                    styles.fill,
                    { backgroundColor: palette.tint, width: `${Math.max(0, Math.min(10, category.score)) * 10}%` },
                  ]}
                />
              </View>
              {category.comment ? <Text style={[styles.body, { color: palette.textSecondary }]}>{category.comment}</Text> : null}
            </View>
          ))}
          <Text style={[styles.detail, { color: palette.textSecondary }]}>
            {`Marked for ${labelFor(sectors, result.sector).toLowerCase()} at ${labelFor(levels, result.level).toLowerCase()} stage.`}
          </Text>
        </Card>
      ) : null}

      <Points title="What cost you points" points={lost} tone="amber" />
      <Points
        title="Stock phrases to cut"
        points={result.cliches.map((cliche) => `“${cliche.phrase}”${cliche.kind === 'ai' ? ' (reads as AI)' : ''} ${cliche.fix}`)}
        tone="amber"
      />
      <Points title="Lines anyone could have written" points={result.genericLines.map((line) => `“${line}”`)} tone="amber" />

      {result.rewrites.length ? (
        <>
          <SectionHeader title="Rewrites" count={result.rewrites.length} />
          {result.rewrites.map((rewrite) => (
            <Rewrite key={rewrite.original} {...rewrite} />
          ))}
          <Note text="Suggestions to work from, in your own words. Anything in [square brackets] is a fact only you have." />
        </>
      ) : null}

      {result.nextActions.length ? (
        <Card style={styles.card}>
          <Kicker>Do these next</Kicker>
          {result.nextActions.map((action, index) => (
            <View key={action} style={styles.check}>
              <Text style={[styles.body, styles.strong, Tabular, { color: palette.tint }]}>{`${index + 1}.`}</Text>
              <Text style={[styles.body, styles.flex, { color: palette.text }]}>{action}</Text>
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

/** Shown with every draft: check the employer's rule on AI, and rewrite it in your own words. */
export function DraftDisclaimer({ title, lines }: { title: string; lines: string[] }) {
  const palette = usePalette();
  return (
    <View style={[styles.disclaimer, { backgroundColor: palette.warningSoft }]}>
      <Text accessibilityRole="header" style={[styles.body, styles.strong, { color: palette.text }]}>
        {title}
      </Text>
      {lines.map((line) => (
        <Text key={line} style={[styles.detail, { color: palette.text }]}>
          {line}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
  card: {
    gap: Spacing.two,
  },
  score: {
    fontSize: 64,
    lineHeight: 72,
    fontWeight: '800',
    letterSpacing: -2,
  },
  detail: {
    fontSize: 13,
    lineHeight: 18,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  strong: {
    fontWeight: '600',
  },
  flex: {
    flex: 1,
  },
  check: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  checkIcon: {
    marginTop: 2,
  },
  category: {
    gap: 6,
    paddingTop: Spacing.one,
  },
  categoryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  categoryName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  disclaimer: {
    borderRadius: Radius.card,
    padding: Spacing.four,
    gap: Spacing.two,
  },
});
