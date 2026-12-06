import { useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Bullets, Heading, Para, SiteLink, SourceLink } from '@/components/interviews';
import { Text } from '@/components/text';
import { Card, Kicker, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  METHOD_BY_SUBJECT,
  METHOD_INTRO,
  METHOD_LOOKING_FOR,
  METHOD_NOTE,
  METHOD_PRACTICE,
  METHOD_PROBLEM,
  METHOD_PROBLEM_NOTE,
  METHOD_SINKERS,
  METHOD_STEPS,
  METHOD_TITLE,
  METHOD_WORKED,
  NON_AFFILIATION,
  OFFICIAL_LINKS,
} from '@/lib/interviews/university';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/interview-method: a method for the problem-solving part of an admissions interview. */
export default function InterviewMethodScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title eyebrow="Universities · Interviews" title="Interview method" />
      <Text accessibilityRole="header" style={[styles.lead, { color: palette.text }]}>
        {METHOD_TITLE}
      </Text>
      <Para secondary>{METHOD_INTRO}</Para>
      <View style={[styles.note, { backgroundColor: palette.tintSoft }]}>
        <Para>{METHOD_NOTE}</Para>
        <SourceLink label="Imperial's interviews page" url={OFFICIAL_LINKS.imperialInterviews} />
      </View>

      <Heading>What the interviewer is looking for</Heading>
      <Bullets mark="tick" items={METHOD_LOOKING_FOR} />

      <Heading>The method</Heading>
      {METHOD_STEPS.map((step, i) => (
        <Card key={step.title} style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            <Text style={[Tabular, { color: palette.tint }]}>{`${i + 1}  `}</Text>
            {step.title}
          </Text>
          <Para secondary>{step.body}</Para>
        </Card>
      ))}

      <Heading>The method on one problem</Heading>
      <View style={[styles.problem, { backgroundColor: palette.tintSoft }]}>
        <Text style={[styles.problemText, { color: palette.text }]}>{METHOD_PROBLEM}</Text>
      </View>
      {METHOD_WORKED.map((part, i) => (
        <View key={part.label} style={styles.worked}>
          <Kicker color={palette.tint}>{`${i + 1} ${part.label}`}</Kicker>
          <Para>{part.body}</Para>
        </View>
      ))}
      <Para secondary>{METHOD_PROBLEM_NOTE}</Para>

      <Heading>By subject</Heading>
      {METHOD_BY_SUBJECT.map((entry) => (
        <Card key={entry.subject} style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>{entry.subject}</Text>
          <Para secondary>{entry.note}</Para>
        </Card>
      ))}

      <Heading>What sinks strong candidates</Heading>
      <Bullets mark="cross" items={METHOD_SINKERS} />

      <Heading>Now practise it aloud</Heading>
      {METHOD_PRACTICE.map((item) => (
        <Card key={item.to} style={styles.card}>
          <SiteLink label={item.label} to={item.to} />
          <Para secondary>{item.note}</Para>
        </Card>
      ))}

      <Text style={[styles.small, { color: palette.faint }]}>{NON_AFFILIATION}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4 },
  note: { borderRadius: Radius.small, padding: Spacing.three, gap: Spacing.one },
  card: { gap: Spacing.one },
  cardTitle: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
  problem: { borderRadius: Radius.small, padding: Spacing.four },
  problemText: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  worked: { gap: 2 },
  small: { fontSize: 12, lineHeight: 17 },
});
