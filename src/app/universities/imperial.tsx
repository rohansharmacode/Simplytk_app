import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Article, Body, OfficialLink, SmallPrint, ToolCard } from '@/components/universities';
import { Card, Chip, Kicker, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { ABOUT, checkedLine, coursesFor, interviewPracticeFor, shortFacts, STAGES, TEST_FILTERS, todayIso } from '@/lib/universities/guide';
import {
  ENTRY_YEAR,
  formatEventDate,
  formatIsoDate,
  IMPERIAL_COURSES,
  IMPERIAL_TIMELINE,
  isPastEvent,
  LAST_CHECKED,
  nextTimelineEvent,
  NON_AFFILIATION,
  OFFICIAL_LINKS,
  UNIVERSITIES_FAQS,
  type AdmissionsTestId,
} from '@/lib/universities/imperial';
import { openSitePath } from '@/lib/web-pages';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/universities: applying to Imperial, by course, with every date and the practice for each stage. */
export default function ImperialScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [filter, setFilter] = useState<AdmissionsTestId | 'all'>('all');
  const today = useMemo(() => todayIso(), []);
  const next = nextTimelineEvent(today);
  const courses = coursesFor(IMPERIAL_COURSES, filter);

  return (
    <Screen>
      <Title eyebrow={`Imperial College London · ${ENTRY_YEAR} entry`} title="Applying to Imperial" subtitle="Tests, interviews and dates by course." />

      <View style={styles.chips} accessibilityLabel="Filter by test">
        {TEST_FILTERS.map((option) => (
          <Chip key={option.id} label={option.label} selected={filter === option.id} onPress={() => setFilter(option.id)} />
        ))}
      </View>

      {courses.map((course) => {
        const facts = shortFacts(course);
        const practice = interviewPracticeFor(course);
        return (
          <Card key={course.id}>
            <Text style={[styles.courseName, { color: palette.text }]}>{course.name}</Text>
            <View style={styles.facts}>
              <Text style={[styles.fact, { color: palette.text }]}>{`Test: ${facts.test}`}</Text>
              <Text style={[styles.fact, { color: palette.text }]}>{`Interview: ${facts.interview}`}</Text>
            </View>
            <Body secondary>{course.testDetail}</Body>
            <Body secondary>{course.interview}</Body>
            <View style={styles.links}>
              <OfficialLink label="Imperial's page" url={course.url} />
              {practice ? (
                <Pressable
                  accessibilityRole="link"
                  hitSlop={8}
                  onPress={() => openSitePath(practice, 'Interview practice')}
                  style={({ pressed }) => pressed && { opacity: 0.5 }}>
                  <Text style={[styles.practice, { color: palette.tint }]}>Practise the interview</Text>
                </Pressable>
              ) : null}
            </View>
          </Card>
        );
      })}
      <SmallPrint>{`Shortened from Imperial's own admissions tests and interviews pages for ${ENTRY_YEAR} entry.`}</SmallPrint>
      <View style={styles.links}>
        <OfficialLink label="Admissions tests" url={OFFICIAL_LINKS.imperialTests} />
        <OfficialLink label="Interviews" url={OFFICIAL_LINKS.imperialInterviews} />
      </View>

      <Article title="Key dates">
        <Body secondary>
          {`The ${ENTRY_YEAR} entry cycle, in UK time. Interviews run November to March with no published dates; invitations come by email, sometimes with about a week's notice.`}
        </Body>
        {IMPERIAL_TIMELINE.map((event) => {
          const past = isPastEvent(event, today);
          const isNext = next?.id === event.id;
          return (
            <Card key={event.id} style={[isNext && { backgroundColor: palette.tintSoft }, past && styles.past]}>
              <Kicker color={isNext ? palette.tint : undefined}>
                {`${formatEventDate(event)}${past ? ' · Passed' : isNext ? ' · Next' : ''}`}
              </Kicker>
              <Text style={[styles.eventTitle, { color: palette.text }]}>{event.title}</Text>
              <Body secondary>{event.detail}</Body>
              <OfficialLink label={event.source} url={event.url} />
            </Card>
          );
        })}
      </Article>

      <Article title="Practice for each stage">
        {STAGES.map((stage) => (
          <View key={stage.title} style={styles.stage}>
            <Kicker>{stage.n}</Kicker>
            <Text style={[styles.eventTitle, { color: palette.text }]}>{stage.title}</Text>
            <Body secondary>{stage.body}</Body>
            {stage.free.map((tool) => (
              <ToolCard key={tool.path} label={tool.label} note={tool.note} onPress={() => openSitePath(tool.path, tool.label)} />
            ))}
            <OfficialLink label={stage.official.label} url={stage.official.href} />
          </View>
        ))}
      </Article>

      <Article title="Who wrote this">
        <Body secondary>{ABOUT[0]}</Body>
        <Body secondary>{checkedLine(formatIsoDate(LAST_CHECKED))}</Body>
        <Body secondary>{ABOUT[1]}</Body>
      </Article>

      <Article title="Common questions">
        {UNIVERSITIES_FAQS.map((faq) => (
          <Card key={faq.q}>
            <Text style={[styles.eventTitle, { color: palette.text }]}>{faq.q}</Text>
            <Body secondary>{faq.a}</Body>
          </Card>
        ))}
      </Article>

      <SmallPrint>{NON_AFFILIATION}</SmallPrint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  courseName: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  facts: {
    gap: 2,
  },
  fact: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.four,
  },
  practice: {
    fontSize: 15,
    fontWeight: '600',
    paddingVertical: 6,
  },
  eventTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
  },
  past: {
    opacity: 0.6,
  },
  stage: {
    gap: Spacing.two,
  },
});
