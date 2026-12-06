import { useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Group, IconTile, Screen, SectionHeader, Title, type Icon } from '@/components/ui';
import {
  Body,
  Footnote,
  ICONS,
  IconList,
  LinkLine,
  LinkRow,
  Note,
  NumberedSteps,
  TextLink,
} from '@/components/universities/guide';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';
import { NON_AFFILIATION, OFFICIAL_LINKS } from '@/lib/universities/imperial';
import {
  BY_SUBJECT,
  INTERVIEW_METHOD_INTRO,
  INTERVIEW_METHOD_TITLE,
  INTERVIEW_NOTE,
  LOOKING_FOR,
  METHOD_STEPS,
  PRACTICE,
  SINKERS,
  WORKED,
  WORKED_NOTE,
  WORKED_PROBLEM,
} from '@/lib/universities/interview-method';
import { guideTarget, officialTarget } from '@/lib/universities/links';

const SUBJECT_ICONS: Record<string, Icon> = {
  maths: { ios: 'function', android: 'functions' },
  engineering: { ios: 'gearshape', android: 'settings' },
  chemistry: { ios: 'flask', android: 'science' },
  'life-sciences': { ios: 'leaf', android: 'eco' },
  economics: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' },
};

const PRACTICE_ICONS: Record<string, Icon> = {
  '/engineering-interview': { ios: 'gearshape', android: 'settings' },
  '/efds-interview': { ios: 'questionmark.bubble.fill', android: 'quiz' },
  '/efds-mock': { ios: 'person.2.wave.2', android: 'record_voice_over' },
  '/personal-statement-guide': { ios: 'book', android: 'menu_book' },
};

/** A method for the problem-solving part of a university interview, from simplytk.com/interview-method. */
export default function InterviewMethodScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title eyebrow="Universities · Interviews" title="Interview method" subtitle={INTERVIEW_METHOD_TITLE} />

      <View style={styles.section}>
        <Body>{INTERVIEW_METHOD_INTRO}</Body>
        <Note
          icon={ICONS.info}
          links={
            <LinkLine>
              <TextLink label="Imperial's interviews page" target={officialTarget(OFFICIAL_LINKS.imperialInterviews)} />
              <TextLink label="Course finder" target={guideTarget('/universities', 'Universities')} />
            </LinkLine>
          }>
          {INTERVIEW_NOTE}
        </Note>
      </View>

      <View style={styles.section}>
        <SectionHeader title="What the interviewer is looking for" />
        <IconList icon={ICONS.check} items={LOOKING_FOR} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="The method" />
        <NumberedSteps steps={METHOD_STEPS} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="The method on one problem" />
        <View style={[styles.problem, { backgroundColor: palette.tintSoft }]}>
          <Text style={[styles.problemText, { color: palette.text }]}>{WORKED_PROBLEM}</Text>
        </View>
        <View style={styles.worked}>
          {WORKED.map((part, index) => (
            <View key={part.label} style={styles.workedPart}>
              <Text style={[styles.workedLabel, { color: palette.tint }]}>
                <Text style={[Tabular, styles.workedLabel]}>{`${index + 1}  `}</Text>
                {part.label}
              </Text>
              <Text style={[styles.body, { color: palette.text }]}>{part.body}</Text>
            </View>
          ))}
        </View>
        <Note icon={ICONS.idea}>{WORKED_NOTE}</Note>
      </View>

      <View style={styles.section}>
        <SectionHeader title="By subject" />
        {BY_SUBJECT.map((entry) => (
          <Card key={entry.id}>
            <View style={styles.subjectHead}>
              <IconTile icon={SUBJECT_ICONS[entry.id] ?? { ios: 'book', android: 'menu_book' }} size={32} />
              <Text accessibilityRole="header" style={[styles.subjectTitle, { color: palette.text }]}>
                {entry.subject}
              </Text>
            </View>
            <Text style={[styles.small, { color: palette.textSecondary }]}>{entry.note}</Text>
          </Card>
        ))}
      </View>

      <View style={styles.section}>
        <SectionHeader title="What sinks strong candidates" />
        <IconList icon={ICONS.cross} tone="red" items={SINKERS} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Now practise it aloud" />
        <Group>
          {PRACTICE.map((item) => (
            <LinkRow
              key={item.to}
              icon={PRACTICE_ICONS[item.to] ?? { ios: 'arrow.right', android: 'arrow_forward' }}
              title={item.label}
              note={item.note}
              target={guideTarget(item.to, item.label)}
            />
          ))}
        </Group>
      </View>

      <Footnote>{NON_AFFILIATION}</Footnote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.four,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
  },
  problem: {
    borderRadius: Radius.small,
    padding: Spacing.four,
  },
  problemText: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  worked: {
    gap: Spacing.four,
  },
  workedPart: {
    gap: Spacing.one,
  },
  workedLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  subjectHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  subjectTitle: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
});
