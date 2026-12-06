import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { CheckLine, ScoreBar } from '@/components/tools/cv-rater-result';
import { Card, Kicker, Pill, SectionHeader } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { tierNote } from '@/lib/ai-tools';
import {
  clicheHeading,
  findCliches,
  letterFileName,
  letterScoreTone,
  rankLine,
  weightingLine,
  wordCountLine,
  type CompiledCliche,
} from '@/lib/cover-letter';
import { shareTextFile } from '@/lib/cv-files';
import { copyText } from '@/lib/open';
import type { LengthBand, LetterReview } from '@/lib/site-api';

/** The live word count against the band this kind of application expects. */
export function WordCount({ text, band }: { text: string; band: LengthBand }) {
  const palette = usePalette();
  const line = wordCountLine(text, band);
  return (
    <Text style={[styles.small, line.warn && styles.strong, { color: line.warn ? palette.warning : palette.textSecondary }]}>
      {line.text}
    </Text>
  );
}

/** Instant warnings as they type, before any model has seen the letter. */
export function ClicheWarnings({ text, cliches }: { text: string; cliches: CompiledCliche[] }) {
  const palette = usePalette();
  const found = findCliches(text, cliches);
  if (!found.length) return null;
  const colors = toneColors(palette, 'amber');
  return (
    <View style={[styles.warning, { backgroundColor: colors.bg }]}>
      <View style={styles.warningHead}>
        <SymbolView
          name={{ ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' }}
          tintColor={colors.fg}
          size={16}
        />
        <Text style={[styles.body, styles.strong, { color: palette.text }]}>{clicheHeading(found.length)}</Text>
      </View>
      {found.map((cliche) => (
        <Text key={cliche.phrase} style={[styles.small, { color: palette.textSecondary }]}>
          <Text style={[styles.strong, { color: palette.text }]}>{`“${cliche.phrase}” `}</Text>
          {cliche.fix}
        </Text>
      ))}
    </View>
  );
}

/** Copy, export as a .txt to the share sheet, and the word count. */
export function LetterActions({ company, letter, band }: { company: string; letter: string; band: LengthBand }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <>
      <View style={styles.actions}>
        <Pill
          label={copied ? 'Copied' : 'Copy'}
          onPress={() => {
            void copyText(letter).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          }}
        />
        <Pill
          label="Export .txt"
          onPress={() => {
            setFailed(null);
            shareTextFile(letterFileName(company), letter).catch((error: unknown) =>
              setFailed(error instanceof Error ? error.message : 'Couldn’t export the letter.'),
            );
          }}
        />
        <WordCount text={letter} band={band} />
      </View>
      <Note text={failed} tone="error" />
    </>
  );
}

/** A titled list in a card; nothing when it is empty. */
export function ListCard({ title, items, quoted, numbered }: { title: string; items: string[]; quoted?: boolean; numbered?: boolean }) {
  const palette = usePalette();
  if (!items.length) return null;
  return (
    <Card style={styles.card}>
      <Kicker>{title}</Kicker>
      {items.map((item, index) => (
        <Text key={`${index}-${item.slice(0, 24)}`} selectable style={[styles.body, { color: palette.textSecondary }]}>
          {numbered ? <Text style={[styles.strong, Tabular, { color: palette.tint }]}>{`${index + 1}.  `}</Text> : null}
          {quoted ? `“${item}”` : item}
        </Text>
      ))}
    </Card>
  );
}

/** A review of the student's own letter, laid out as the site's result. */
export function LetterReviewView({
  review,
  sectorLabel,
  levelLabel,
  band,
}: {
  review: LetterReview;
  sectorLabel: string;
  levelLabel: string | null;
  band: LengthBand;
}) {
  const palette = usePalette();
  const colors = toneColors(palette, letterScoreTone(review.score));
  const rank = rankLine(review);
  const deductions = review.deductions ?? [];
  const costs = [...review.flags, ...deductions.map((deduction) => deduction.detail)];
  const amber = toneColors(palette, 'amber');
  return (
    <>
      <Note text={tierNote(review.tier)} />
      <Card style={styles.card}>
        <Kicker>Recruiter score</Kicker>
        <Text accessibilityLabel={`${review.score} out of 100`} style={[styles.score, Tabular, { color: colors.fg }]}>
          {review.score}
        </Text>
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {`out of 100 · ${review.wordCount} words · scored as ${sectorLabel}`}
        </Text>
        {rank ? <Text style={[styles.body, styles.strong, { color: palette.tint }]}>{rank}</Text> : null}
        {review.verdict ? <Text style={[styles.body, { color: palette.text }]}>{review.verdict}</Text> : null}
      </Card>

      {review.checks.length ? (
        <Card style={styles.card}>
          <Kicker>The first ten seconds</Kicker>
          <Text style={[styles.small, { color: palette.textSecondary }]}>Checked from the letter itself, not by the model.</Text>
          {review.checks.map((check) => (
            <CheckLine key={check.name} passed={check.passed} title={check.name} detail={check.detail} failTone="amber" />
          ))}
        </Card>
      ) : null}

      {review.categories.length ? (
        <>
          <SectionHeader title={`Scored against ${sectorLabel} standards`} icon={{ ios: 'square.grid.2x2.fill', android: 'grid_view' }} />
          <Card style={styles.card}>
            {review.categories.map((category, index) => (
              <View key={category.key} style={[styles.category, index > 0 && [styles.divided, { borderTopColor: palette.hair }]]}>
                <View style={styles.categoryHead} accessible accessibilityLabel={`${category.name}, ${category.score} out of 10`}>
                  <Text style={[styles.categoryName, { color: palette.text }]}>{category.name}</Text>
                  <Text style={[styles.body, styles.strong, Tabular, { color: palette.textSecondary }]}>{`${category.score} / 10`}</Text>
                </View>
                <ScoreBar value={category.score} max={10} />
                {category.comment ? <Text style={[styles.small, { color: palette.textSecondary }]}>{category.comment}</Text> : null}
              </View>
            ))}
            <Text style={[styles.small, { color: palette.faint }]}>{weightingLine(sectorLabel, levelLabel, band)}</Text>
          </Card>
        </>
      ) : null}

      {costs.length ? (
        <View style={[styles.warning, { backgroundColor: amber.bg }]}>
          <Text style={[styles.body, styles.strong, { color: palette.text }]}>What cost you points</Text>
          {costs.map((cost, index) => (
            <Text key={`${index}-${cost.slice(0, 24)}`} style={[styles.small, { color: palette.textSecondary }]}>
              {cost}
            </Text>
          ))}
        </View>
      ) : null}

      {review.cliches.length ? (
        <Card style={styles.card}>
          <Kicker>Stock phrases to cut</Kicker>
          {review.cliches.map((cliche) => (
            <Text key={cliche.phrase} style={[styles.body, { color: palette.textSecondary }]}>
              <Text style={[styles.strong, { color: palette.text }]}>{`“${cliche.phrase}” `}</Text>
              {cliche.kind === 'ai' ? <Text style={[styles.strong, { color: palette.warning }]}>(reads as AI) </Text> : null}
              {cliche.fix}
            </Text>
          ))}
        </Card>
      ) : null}

      <ListCard title="Lines that would fit any other employer" items={review.genericLines} quoted />

      {review.rewrites.length ? (
        <>
          <SectionHeader title="Rewrites" icon={{ ios: 'pencil.line', android: 'edit_note' }} count={review.rewrites.length} />
          <Card style={styles.card}>
            {review.rewrites.map((rewrite, index) => (
              <View
                key={`${index}-${rewrite.original.slice(0, 24)}`}
                style={[styles.rewrite, { backgroundColor: palette.raised }]}>
                <Text accessibilityLabel={`Before: ${rewrite.original}`} style={[styles.body, styles.struck, { color: palette.textSecondary }]}>
                  {rewrite.original}
                </Text>
                <Text selectable accessibilityLabel={`After: ${rewrite.improved}`} style={[styles.body, styles.strong, { color: palette.text }]}>
                  {rewrite.improved}
                </Text>
                <Text style={[styles.small, { color: palette.textSecondary }]}>{rewrite.why}</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <ListCard title="Do these three things next" items={review.nextActions} numbered />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
  },
  strong: {
    fontWeight: '700',
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  score: {
    fontSize: 56,
    fontWeight: '800',
    letterSpacing: -2,
  },
  warning: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Radius.card,
  },
  warningHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three,
  },
  category: {
    gap: Spacing.two,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.three,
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
    fontWeight: '700',
  },
  rewrite: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.small,
  },
});
