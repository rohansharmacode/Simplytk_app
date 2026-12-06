import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Article, Body, Bullets, SmallPrint, ToolCard } from '@/components/universities';
import { Card, Chip, Kicker, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { NON_AFFILIATION } from '@/lib/universities/imperial';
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
} from '@/lib/universities/personal-statement-guide';
import { openSitePath } from '@/lib/web-pages';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/personal-statement-guide: the three-question UCAS statement for STEM and economics. */
export default function PersonalStatementGuideScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [subjectId, setSubjectId] = useState(PS_SUBJECTS[0].id);
  const subject = PS_SUBJECTS.find((entry) => entry.id === subjectId) ?? PS_SUBJECTS[0];
  const limit = PS_TOTAL_LIMIT.toLocaleString('en-GB');

  return (
    <Screen>
      <Title
        eyebrow="Universities · Personal statement"
        title="Personal statement guide"
        subtitle="Do not list what you have done. Take two or three things and show what you made of them."
      />
      <ToolCard label="Build yours in PS Builder" note="Sort your experiences under the three questions and get a draft marked." onPress={() => openSitePath('/ps-builder', 'PS Builder')} />

      <Article title="The format: three questions, one limit">
        <Body secondary>
          {`The statement is three answers sharing ${limit} characters, spaces included. Each answer must be at least ${PS_MIN_PER_ANSWER} characters; how you divide the rest is up to you. Universities receive the three answers as one document.`}
        </Body>
        {PS_QUESTIONS.map((question, index) => (
          <Card key={question}>
            <Text style={[styles.bigNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
            <Text style={[styles.strong, { color: palette.text }]}>{question}</Text>
            <Body secondary>{PS_QUESTION_NOTES[index]}</Body>
          </Card>
        ))}
      </Article>

      <Article title="The method">
        {PS_METHOD.map((step, index) => (
          <View key={step.title} style={styles.numbered}>
            <Text style={[styles.number, Tabular, { color: palette.tint }]}>{index + 1}</Text>
            <View style={styles.flex}>
              <Text style={[styles.strong, { color: palette.text }]}>{step.title}</Text>
              <Body secondary>{step.body}</Body>
            </View>
          </View>
        ))}
      </Article>

      <Article title="Listing against analysing">
        <Card>
          <Kicker color={palette.danger}>Listing</Kicker>
          <Body>{PS_DEPTH_EXAMPLE.listing}</Body>
        </Card>
        <Card style={{ backgroundColor: palette.tintSoft }}>
          <Kicker color={palette.tint}>Analysing</Kicker>
          <Body>{PS_DEPTH_EXAMPLE.analysing}</Body>
        </Card>
        <Body secondary>{PS_DEPTH_EXAMPLE.why}</Body>
      </Article>

      <Article title="Do and do not">
        <Text style={[styles.strong, { color: palette.text }]}>Do</Text>
        <Bullets mark="check" items={PS_DO} />
        <Text style={[styles.strong, { color: palette.text }]}>Do not</Text>
        <Bullets mark="cross" items={PS_DONT} />
      </Article>

      <Article title="A timeline">
        {PS_TIMELINE.map((stage) => (
          <View key={stage.when} style={styles.timeline}>
            <Text style={[styles.when, { color: palette.tint }]}>{stage.when}</Text>
            <Body secondary>{stage.what}</Body>
          </View>
        ))}
        <ToolCard label="Applying to Imperial" note="The dated deadlines for this cycle." onPress={() => openSitePath('/universities', 'Applying to Imperial')} />
      </Article>

      <Article title="Common mistakes, and the fix">
        {PS_MISTAKES.map((entry) => (
          <Card key={entry.mistake}>
            <Bullets mark="cross" items={[entry.mistake]} />
            <Bullets mark="check" items={[entry.fix]} />
          </Card>
        ))}
      </Article>

      <Article title="By subject">
        <Body secondary>
          What a strong statement tends to be about, and things worth reading and doing first. None of it is required and no
          list replaces following your own questions.
        </Body>
        <View style={styles.chips} accessibilityLabel="Subject">
          {PS_SUBJECTS.map((entry) => (
            <Chip key={entry.id} label={entry.name} selected={entry.id === subject.id} onPress={() => setSubjectId(entry.id)} />
          ))}
        </View>
        <Card>
          <Text style={[styles.subject, { color: palette.text }]}>{subject.name}</Text>
          <Body secondary>{`For ${subject.courses}.`}</Body>
          <Kicker>What to write about</Kicker>
          <Bullets items={subject.writeAbout} />
          <Kicker>Reading</Kicker>
          {subject.reading.map((book) => (
            <Text key={book.title} style={[styles.book, { color: palette.text }]}>
              <Text style={styles.bookTitle}>{book.title}</Text>
              {`, ${book.author}. `}
              <Text style={{ color: palette.textSecondary }}>{book.why}</Text>
            </Text>
          ))}
          <Kicker>Beyond school</Kicker>
          <Bullets items={subject.beyondSchool} />
          <Kicker>Project ideas</Kicker>
          <Bullets items={subject.projects} />
        </Card>
      </Article>

      <Article title="Questions">
        {PS_GUIDE_FAQS.map((faq) => (
          <View key={faq.q} style={styles.faq}>
            <Text style={[styles.strong, { color: palette.text }]}>{faq.q}</Text>
            <Body secondary>{faq.a}</Body>
          </View>
        ))}
      </Article>

      <Article title="Then test the draft">
        <Body secondary>
          PS Builder sorts your experiences under the three questions and marks a draft against the same format, without
          writing it for you. If your course interviews, the interview method guide is the next step: anything in your
          statement can be asked about.
        </Body>
        <ToolCard label="PS Builder" note="Draft the three answers and get them marked against a rubric." onPress={() => openSitePath('/ps-builder', 'PS Builder')} />
        <ToolCard label="Interview method guide" note="Seven steps for a problem you have not seen." onPress={() => openSitePath('/interview-method', 'Interview method')} />
      </Article>

      <SmallPrint>{NON_AFFILIATION}</SmallPrint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bigNumber: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  strong: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  numbered: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  number: {
    width: 20,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  flex: {
    flex: 1,
    gap: 4,
  },
  timeline: {
    gap: 4,
  },
  when: {
    fontSize: 14,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  subject: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  book: {
    fontSize: 15,
    lineHeight: 22,
  },
  bookTitle: {
    fontWeight: '600',
  },
  faq: {
    gap: 4,
  },
});
