import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { Text } from '@/components/text';
import { Card, Kicker } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors, type Palette } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { basisLabel, citedParts, extraSources, LIKELIHOOD_LABELS, safeHref } from '@/lib/likely-questions';
import type { Likelihood, LikelyQuestion, LikelySource } from '@/lib/likely-questions-api';
import { openOutside } from '@/lib/open';

/** A source as a short link after the sentence it backs: its domain, opening the page. */
function SourceLink({ source }: { source: LikelySource }) {
  const palette = usePalette();
  const href = safeHref(source.url);
  const label = source.domain || source.title;
  if (!href) return <Text style={[styles.source, { color: palette.textSecondary }]}>{` ${label}`}</Text>;
  return (
    <Text
      accessibilityRole="link"
      accessibilityLabel={`Source: ${source.title || label}`}
      onPress={() => void openOutside(href, 'browser')}
      style={[styles.source, styles.link, { color: palette.tint }]}>
      {` ${label}`}
    </Text>
  );
}

/** Text with each [n] marker shown as a link to its source, as on the site. */
export function Cited({
  text,
  sources,
  extra = [],
  style,
}: {
  text: string;
  sources: LikelySource[];
  /** Source numbers to link after the text as well. */
  extra?: number[];
  style?: StyleProp<TextStyle>;
}) {
  const parts = citedParts(text, sources.length);
  return (
    <Text style={style}>
      {parts.map((part, i) => ('source' in part ? <SourceLink key={i} source={sources[part.source - 1]} /> : part.text))}
      {extra.map((n) => (
        <SourceLink key={`extra-${n}`} source={sources[n - 1]} />
      ))}
    </Text>
  );
}

function likelihoodColors(palette: Palette, likelihood: Likelihood): { fg: string; bg: string } {
  if (likelihood === 'high') return toneColors(palette, 'green');
  if (likelihood === 'medium') return toneColors(palette, 'blue');
  return { fg: palette.textSecondary, bg: palette.raised };
}

/** A small label on a question: how likely it is, or where it comes from. */
function Badge({ label, colors }: { label: string; colors: { fg: string; bg: string } }) {
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.badgeLabel, { color: colors.fg }]}>{label}</Text>
    </View>
  );
}

/** One likely question: how likely, where it comes from, why, how to answer and what follows. */
export const QuestionCard = memo(function QuestionCard({
  question,
  n,
  sources,
}: {
  question: LikelyQuestion;
  n: number;
  sources: LikelySource[];
}) {
  const palette = usePalette();
  const extra = extraSources(question, sources.length);
  return (
    <Card style={styles.card}>
      <View style={styles.badges}>
        <Badge label={LIKELIHOOD_LABELS[question.likelihood] ?? LIKELIHOOD_LABELS.medium} colors={likelihoodColors(palette, question.likelihood)} />
        <Badge label={basisLabel(question)} colors={{ fg: palette.textSecondary, bg: palette.raised }} />
      </View>
      <Text accessibilityRole="header" style={[styles.question, { color: palette.text }]}>
        <Text style={[Tabular, { color: palette.textSecondary }]}>{`${n}. `}</Text>
        {question.question}
      </Text>
      {question.why || extra.length ? (
        <Cited text={question.why} sources={sources} extra={extra} style={[styles.body, { color: palette.textSecondary }]} />
      ) : null}
      {question.approach ? (
        <View style={styles.block}>
          <Kicker>How to answer</Kicker>
          <Text style={[styles.body, { color: palette.text }]}>{question.approach}</Text>
        </View>
      ) : null}
      {question.followUps.length ? (
        <View style={styles.block}>
          <Kicker>Then they may ask</Kicker>
          {question.followUps.map((followUp) => (
            <Text key={followUp} style={[styles.body, { color: palette.textSecondary }]}>
              {followUp}
            </Text>
          ))}
        </View>
      ) : null}
    </Card>
  );
});

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  question: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  block: {
    gap: 4,
    marginTop: Spacing.one,
  },
  source: {
    fontSize: 13,
  },
  link: {
    fontWeight: '600',
  },
});
