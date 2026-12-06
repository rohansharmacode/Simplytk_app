import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Button, Card, Chip, Kicker, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import {
  feedbackStatusLine,
  feedbackThanks,
  FEEDBACK_COMMENT_MAX,
  toggleFlag,
  VERDICT_LABELS,
} from '@/lib/cv-rater';
import {
  getCvRatingFeedback,
  sendCvRatingFeedback,
  type CriterionFlag,
  type CvRatingFeedback,
  type FeedbackVerdict,
} from '@/lib/site-api';

const VERDICTS: FeedbackVerdict[] = ['too_high', 'about_right', 'too_low'];

/**
 * The feedback card under a rating. It says plainly that answering never changes the score:
 * the answer flags the rating for a person to check against the rubric.
 */
export function CvRatingFeedbackCard({ ratingId }: { ratingId: string }) {
  const palette = usePalette();
  const { data, setData } = useLoad(() => getCvRatingFeedback(ratingId), ratingId);
  const [editing, setEditing] = useState(false);
  const [verdict, setVerdict] = useState<FeedbackVerdict | null>(null);
  const [criteria, setCriteria] = useState<Record<string, CriterionFlag>>({});
  const [comment, setComment] = useState('');
  const sending = useRun();

  // Not loaded, not on this site build yet, or failed: the rating reads fine without it.
  if (!data) return null;
  const labels = { ...VERDICT_LABELS, ...Object.fromEntries(data.verdicts.map((v) => [v.key, v.label])) };
  const saved = data.feedback;

  function startEditing(from: CvRatingFeedback | null, chosen?: FeedbackVerdict) {
    setVerdict(chosen ?? from?.verdict ?? null);
    setCriteria(from?.criteria ?? {});
    setComment(from?.comment ?? '');
    sending.setError(null);
    setEditing(true);
  }

  async function send() {
    if (!verdict) return;
    const result = await sending.run(() => sendCvRatingFeedback({ ratingId, verdict, criteria, comment: comment.trim() }));
    if (result && data) {
      setData({ ...data, feedback: result });
      setEditing(false);
    }
  }

  if (saved && !editing) {
    return (
      <Card style={styles.card}>
        <Text style={[styles.title, { color: palette.text }]}>{feedbackThanks(saved, labels)}</Text>
        <Text style={[styles.small, { color: palette.textSecondary }]}>{feedbackStatusLine(saved.status)}</Text>
        <Text accessibilityRole="button" onPress={() => startEditing(saved)} style={[styles.link, { color: palette.tint }]}>
          Change
        </Text>
      </Card>
    );
  }

  if (!editing) {
    return (
      <Card style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
          Did this rating feel right?
        </Text>
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          It never changes your score; it tells Tanuj which ratings to check against the rubric.
        </Text>
        <View style={styles.chips}>
          {VERDICTS.map((option) => (
            <Chip key={option} label={labels[option]} selected={false} onPress={() => startEditing(null, option)} />
          ))}
        </View>
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
        Did this rating feel right?
      </Text>
      <Text style={[styles.small, { color: palette.textSecondary }]}>
        Your score stays as it is. Tanuj checks flagged ratings against the rubric.
      </Text>
      <Segmented
        bleed={false}
        options={VERDICTS.map((option) => [option, labels[option]] as const)}
        value={verdict ?? ('' as FeedbackVerdict)}
        onChange={setVerdict}
      />
      {data.criteria.length ? (
        <>
          <Kicker>Which parts were off? (optional)</Kicker>
          {data.criteria.map((criterion) => (
            <View key={criterion.key} style={styles.criterion}>
              <Text style={[styles.small, styles.criterionName, { color: palette.text }]}>{criterion.label}</Text>
              <View style={styles.flags}>
                {(['too_high', 'too_low'] as const).map((flag) => (
                  <Chip
                    key={flag}
                    label={labels[flag]}
                    selected={criteria[criterion.key] === flag}
                    onPress={() => setCriteria((current) => toggleFlag(current, criterion.key, flag))}
                  />
                ))}
              </View>
            </View>
          ))}
        </>
      ) : null}
      <Field
        label="Anything specific? (optional)"
        multiline
        minHeight={90}
        placeholder="For example: it counted my dissertation as a project, or it missed the grades in the education section."
        value={comment}
        onChangeText={(text) => setComment(text.slice(0, FEEDBACK_COMMENT_MAX))}
      />
      <Note text={sending.error} tone="error" />
      <Button label="Send feedback" busy={sending.busy} disabled={!verdict} onPress={() => void send()} />
      <Button variant="secondary" label="Cancel" disabled={sending.busy} onPress={() => setEditing(false)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
  },
  link: {
    fontSize: 14,
    fontWeight: '700',
    alignSelf: 'flex-start',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  criterion: {
    gap: Spacing.two,
  },
  criterionName: {
    fontWeight: '600',
  },
  flags: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
