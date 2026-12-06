import { router, useFocusEffect, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button, Card, Chip, Screen, SectionHeader, Title } from '@/components/ui';
import {
  Body,
  Bullets,
  FaqList,
  Footnote,
  ICONS,
  IconList,
  Labelled,
  LinkLine,
  NumberedSteps,
  TextLink,
} from '@/components/universities/guide';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';
import { NON_AFFILIATION } from '@/lib/universities/imperial';
import { guideTarget } from '@/lib/universities/links';
import {
  PS_DEPTH_EXAMPLE,
  PS_DO,
  PS_DONT,
  PS_GUIDE_FAQS,
  PS_METHOD,
  PS_MIN_PER_ANSWER,
  PS_MISTAKES,
  PS_QUESTION_NOTES,
  PS_QUESTIONS,
  PS_SUBJECTS,
  PS_TIMELINE,
  PS_TOTAL_LIMIT,
  psSubject,
} from '@/lib/universities/personal-statement-guide';

const TITLE = 'How to write a UCAS personal statement for STEM and economics';

/** The UCAS personal statement guide from simplytk.com/personal-statement-guide. */
export default function PersonalStatementGuideScreen() {
  const palette = usePalette();
  const [subjectId, setSubjectId] = useState(PS_SUBJECTS[0].id);
  const subject = psSubject(subjectId);
  const limit = PS_TOTAL_LIMIT.toLocaleString('en-GB');

  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title eyebrow="Universities · Personal statement" title="Personal statement" subtitle={TITLE} />

      <View style={styles.section}>
        <Body>
          Do not list what you have done. Take two or three things and show what you made of them. This guide covers the
          format, a method, and what to read and do for each subject.
        </Body>
        <Button
          label="Build yours in PS Builder"
          icon={{ ios: 'pencil.line', android: 'edit_note' }}
          onPress={() => router.push('/ps-builder' as Href)}
        />
      </View>

      <View style={styles.section}>
        <SectionHeader title="The format: three questions, one limit" />
        <Body>
          {`The statement is three answers sharing ${limit} characters, spaces included. Each answer must be at least ${PS_MIN_PER_ANSWER} characters; how you divide the rest is up to you. Universities receive the three answers as one document.`}
        </Body>
        {PS_QUESTIONS.map((question, index) => (
          <Card key={question} style={styles.questionCard}>
            <Text style={[styles.numeral, Tabular, { color: palette.tint }]} accessibilityElementsHidden importantForAccessibility="no">
              {index + 1}
            </Text>
            <Text accessibilityLabel={`Question ${index + 1}: ${question}`} style={[styles.cardTitle, { color: palette.text }]}>
              {question}
            </Text>
            <Text style={[styles.small, { color: palette.textSecondary }]}>{PS_QUESTION_NOTES[index]}</Text>
          </Card>
        ))}
      </View>

      <View style={styles.section}>
        <SectionHeader title="The method" />
        <NumberedSteps steps={PS_METHOD} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Listing against analysing" />
        <Card>
          <View style={styles.example}>
            <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={palette.danger} size={14} weight="semibold" />
            <Text style={[styles.exampleLabel, { color: palette.textSecondary }]}>Listing</Text>
          </View>
          <Text style={[styles.body, { color: palette.text }]}>{PS_DEPTH_EXAMPLE.listing}</Text>
        </Card>
        <View style={[styles.callout, { backgroundColor: palette.tintSoft }]}>
          <View style={styles.example}>
            <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={palette.tint} size={14} weight="semibold" />
            <Text style={[styles.exampleLabel, { color: palette.tint }]}>Analysing</Text>
          </View>
          <Text style={[styles.body, { color: palette.text }]}>{PS_DEPTH_EXAMPLE.analysing}</Text>
        </View>
        <Body>{PS_DEPTH_EXAMPLE.why}</Body>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Do and do not" />
        <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
          Do
        </Text>
        <IconList icon={ICONS.check} items={PS_DO} />
        <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
          Do not
        </Text>
        <IconList icon={ICONS.cross} tone="red" items={PS_DONT} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="A timeline" />
        <View style={styles.timeline}>
          {PS_TIMELINE.map((stage) => (
            <View key={stage.when} style={styles.timelineItem}>
              <Text style={[styles.when, { color: palette.tint }]}>{stage.when}</Text>
              <Text style={[styles.body, { color: palette.textSecondary }]}>{stage.what}</Text>
            </View>
          ))}
        </View>
        <Body>The dated deadlines for this cycle are on the Applying to Imperial timeline.</Body>
        <TextLink label="Applying to Imperial" target={guideTarget('/universities', 'Universities')} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Common mistakes, and the fix" />
        {PS_MISTAKES.map((entry) => (
          <Card key={entry.mistake} style={styles.mistake}>
            <View style={styles.example}>
              <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={palette.danger} size={14} weight="semibold" style={styles.lineIcon} />
              <Text style={[styles.cardTitle, styles.flex, { color: palette.text }]}>{entry.mistake}</Text>
            </View>
            <View style={styles.example}>
              <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={palette.tint} size={14} weight="semibold" style={styles.lineIcon} />
              <Text style={[styles.small, styles.flex, { color: palette.textSecondary }]}>{entry.fix}</Text>
            </View>
          </Card>
        ))}
      </View>

      <View style={styles.section}>
        <SectionHeader title="By subject" />
        <Body>
          What a strong statement tends to be about, and things worth reading and doing first. None of it is required and
          no list replaces following your own questions.
        </Body>
        <View style={styles.chips} accessibilityLabel="Subject">
          {PS_SUBJECTS.map((option) => (
            <Chip key={option.id} label={option.name} selected={option.id === subject.id} onPress={() => setSubjectId(option.id)} />
          ))}
        </View>
        <Card style={styles.subject}>
          <View style={styles.subjectHead}>
            <Text accessibilityRole="header" style={[styles.subjectName, { color: palette.text }]}>
              {subject.name}
            </Text>
            <Text style={[styles.small, { color: palette.textSecondary }]}>{`For ${subject.courses}.`}</Text>
          </View>
          <Labelled label="What to write about">
            <Bullets items={subject.writeAbout} />
          </Labelled>
          <Labelled label="Reading">
            <View style={styles.books}>
              {subject.reading.map((book) => (
                <Text key={book.title} style={[styles.small, { color: palette.text }]}>
                  <Text style={styles.bookTitle}>{book.title}</Text>
                  {`, ${book.author}. `}
                  <Text style={{ color: palette.textSecondary }}>{book.why}</Text>
                </Text>
              ))}
            </View>
          </Labelled>
          <Labelled label="Beyond school">
            <Bullets items={subject.beyondSchool} />
          </Labelled>
          <Labelled label="Project ideas">
            <Bullets items={subject.projects} />
          </Labelled>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Questions" />
        <FaqList items={PS_GUIDE_FAQS} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Then test the draft" />
        <Body>
          PS Builder sorts your experiences under the three questions and marks a draft against the same format, without
          writing it for you. If your course interviews, the interview method guide is the next step: anything in your
          statement can be asked about.
        </Body>
        <LinkLine>
          <TextLink label="PS Builder" target={guideTarget('/ps-builder', 'PS Builder')} />
          <TextLink label="Interview method guide" target={guideTarget('/interview-method', 'Interview method')} />
        </LinkLine>
      </View>

      <Footnote>{NON_AFFILIATION}</Footnote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.four,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  questionCard: {
    gap: Spacing.two,
  },
  numeral: {
    fontSize: 28,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -1,
  },
  example: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  exampleLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  lineIcon: {
    marginTop: 4,
  },
  callout: {
    borderRadius: Radius.card,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  timeline: {
    gap: Spacing.four,
  },
  timelineItem: {
    gap: 2,
  },
  when: {
    fontSize: 14,
    fontWeight: '700',
  },
  mistake: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  subject: {
    gap: Spacing.five,
  },
  subjectHead: {
    gap: 2,
  },
  subjectName: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  books: {
    gap: Spacing.two,
  },
  bookTitle: {
    fontWeight: '600',
  },
});
