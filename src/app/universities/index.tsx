import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Chip, Group, Hero, HeroStats, Kicker, onHero, Screen, SectionHeader, Title, type Icon } from '@/components/ui';
import {
  Body,
  FaqList,
  Footnote,
  LinkLine,
  LinkRow,
  Paragraphs,
  TextLink,
  Timeline,
} from '@/components/universities/guide';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';
import { countdownLabel, isoDay } from '@/lib/universities/dates';
import { ABOUT, coursesFor, KEY_DATES_INTRO, practicePathFor, shortFacts, STAGES, TEST_FILTERS, type CourseFilter } from '@/lib/universities/hub';
import {
  ENTRY_YEAR,
  formatEventDate,
  IMPERIAL_COURSES,
  IMPERIAL_TIMELINE,
  isPastEvent,
  NON_AFFILIATION,
  nextTimelineEvent,
  OFFICIAL_LINKS,
  UNIVERSITIES_FAQS,
  type ImperialCourse,
} from '@/lib/universities/imperial';
import { guideTarget, officialTarget } from '@/lib/universities/links';

/** Each tool the stages point to, with its icon. */
const TOOL_ICONS: Record<string, Icon> = {
  '/pre-uni-tracker': { ios: 'graduationcap', android: 'school' },
  '/personal-statement-guide': { ios: 'book', android: 'menu_book' },
  '/ps-builder': { ios: 'pencil.line', android: 'edit_note' },
  '/admissions-tests': { ios: 'doc.text.fill', android: 'description' },
  '/admissions-questions': { ios: 'list.bullet.rectangle', android: 'quiz' },
  '/admissions-timed': { ios: 'clock.fill', android: 'schedule' },
  '/tmua-logic': { ios: 'puzzlepiece', android: 'extension' },
  '/interview-method': { ios: 'lightbulb', android: 'lightbulb' },
  '/efds-interview': { ios: 'questionmark.bubble.fill', android: 'quiz' },
  '/efds-mock': { ios: 'person.2.wave.2', android: 'record_voice_over' },
  '/engineering-interview': { ios: 'gearshape', android: 'settings' },
};

const FALLBACK_ICON: Icon = { ios: 'arrow.right', android: 'arrow_forward' };

/**
 * Applying to Imperial: which courses need which test and interview, every date of the
 * cycle, and the practice for each stage. Static facts copied from simplytk.com/universities,
 * each linked to the official page it was read from.
 */
export default function UniversitiesScreen() {
  const palette = usePalette();
  const [filter, setFilter] = useState<CourseFilter>('all');
  // The phone's own day, read again whenever the screen comes back into view.
  const [today, setToday] = useState(() => isoDay(new Date()));

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      setToday(isoDay(new Date()));
    }, []),
  );

  const next = nextTimelineEvent(today);
  const countdown = next ? countdownLabel(next, today) : null;
  const upcoming = IMPERIAL_TIMELINE.filter((event) => !isPastEvent(event, today)).length;
  const interviewing = IMPERIAL_COURSES.filter((course) => course.interviews === 'yes').length;
  const courses = coursesFor(filter);

  return (
    <Screen>
      <Title
        eyebrow={`Imperial College London · ${ENTRY_YEAR} entry`}
        title="Applying to Imperial"
        subtitle="Tests, interviews and dates by course."
      />

      <Hero>
        <Kicker color={onHero.secondary}>{next ? `Next date · ${countdown}` : `${ENTRY_YEAR} entry`}</Kicker>
        {next ? (
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>{next.title}</Text>
            <Text style={styles.heroBody}>{formatEventDate(next)}</Text>
          </View>
        ) : (
          <Text style={styles.heroTitle}>{`Every date of the ${ENTRY_YEAR} entry cycle has passed.`}</Text>
        )}
        <HeroStats
          stats={[
            { value: String(IMPERIAL_COURSES.length), label: 'Courses' },
            { value: String(interviewing), label: 'Interviewing' },
            { value: String(upcoming), label: 'Dates to come' },
          ]}
        />
      </Hero>

      <View style={styles.section}>
        <SectionHeader title="Find your course" />
        <View style={styles.chips} accessibilityLabel="Filter by test">
          {TEST_FILTERS.map(([value, label]) => (
            <Chip key={value} label={label} selected={value === filter} onPress={() => setFilter(value)} />
          ))}
        </View>
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
        <Body>{`Shortened from Imperial's own admissions tests and interviews pages for ${ENTRY_YEAR} entry.`}</Body>
        <LinkLine>
          <TextLink label="Admissions tests" target={officialTarget(OFFICIAL_LINKS.imperialTests)} />
          <TextLink label="Interviews" target={officialTarget(OFFICIAL_LINKS.imperialInterviews)} />
        </LinkLine>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Key dates" />
        <Body>{KEY_DATES_INTRO}</Body>
        <Timeline events={IMPERIAL_TIMELINE} today={today} nextId={next?.id} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Practice for each stage" />
        {STAGES.map((stage) => (
          <View key={stage.title} style={styles.stage}>
            <View style={styles.stageHead}>
              <Kicker>{stage.n}</Kicker>
              <Text accessibilityRole="header" style={[styles.stageTitle, { color: palette.text }]}>
                {stage.title}
              </Text>
              <Text style={[styles.stageBody, { color: palette.textSecondary }]}>{stage.body}</Text>
            </View>
            <Group>
              {stage.tools.map((tool) => (
                <LinkRow
                  key={tool.to}
                  icon={TOOL_ICONS[tool.to] ?? FALLBACK_ICON}
                  title={tool.label}
                  note={tool.note}
                  target={guideTarget(tool.to, tool.label)}
                />
              ))}
            </Group>
            <TextLink label={stage.official.label} target={officialTarget(stage.official.href)} />
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Who wrote this" />
        <Paragraphs items={ABOUT} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Common questions" />
        <FaqList items={UNIVERSITIES_FAQS} />
      </View>

      <Footnote>{NON_AFFILIATION}</Footnote>
    </Screen>
  );
}

function CourseCard({ course }: { course: ImperialCourse }) {
  const palette = usePalette();
  const facts = shortFacts(course);
  const practice = practicePathFor(course);
  return (
    <Card>
      <Text accessibilityRole="header" style={[styles.courseName, { color: palette.text }]}>
        {course.name}
      </Text>
      <View style={styles.facts}>
        <Fact icon={{ ios: 'doc.text.fill', android: 'description' }} label="Test" text={facts.test} />
        <Fact icon={{ ios: 'bubble.left', android: 'chat_bubble' }} label="Interview" text={facts.interview} />
      </View>
      <View style={styles.details}>
        <Text style={[styles.detail, { color: palette.textSecondary }]}>{course.testDetail}</Text>
        <Text style={[styles.detail, { color: palette.textSecondary }]}>{course.interview}</Text>
      </View>
      <LinkLine>
        <TextLink label="Imperial's page" target={officialTarget(course.url)} />
        {practice ? <TextLink label="Practise the interview" target={guideTarget(practice, 'Interview practice')} /> : null}
      </LinkLine>
    </Card>
  );
}

function Fact({ icon, label, text }: { icon: Icon; label: string; text: string }) {
  const palette = usePalette();
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${text}`}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={palette.tint} size={15} style={styles.factIcon} />
      <Text style={[styles.factText, { color: palette.text }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.four,
  },
  heroText: {
    gap: Spacing.one,
  },
  heroTitle: {
    color: onHero.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  courseName: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  facts: {
    gap: Spacing.two,
  },
  fact: {
    flexDirection: 'row',
    gap: Spacing.two + 2,
  },
  factIcon: {
    marginTop: 2,
  },
  factText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
  },
  details: {
    gap: Spacing.two,
  },
  detail: {
    fontSize: 14,
    lineHeight: 20,
  },
  stage: {
    gap: Spacing.three,
  },
  stageHead: {
    gap: Spacing.one,
  },
  stageTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  stageBody: {
    fontSize: 15,
    lineHeight: 22,
  },
});
