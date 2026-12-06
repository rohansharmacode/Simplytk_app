import { router, useFocusEffect } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Article, Body, Bullets, Figure, OfficialLink, SmallPrint, ToolCard } from '@/components/universities';
import { Card, Kicker, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { todayIso } from '@/lib/universities/guide';
import {
  ADMISSIONS_TESTS,
  DRILLS_FOR_TESTS,
  ENTRY_YEAR,
  formatEventDate,
  formatIsoDate,
  IMPERIAL_COURSES,
  IMPERIAL_TIMELINE,
  isPastEvent,
  LAST_CHECKED,
  NON_AFFILIATION,
  OFFICIAL_LINKS,
  TEST_FEE,
  type AdmissionsTest,
} from '@/lib/universities/imperial';
import { openSitePath } from '@/lib/web-pages';
import { hideSplash } from '@/lib/splash';

const PRACTICE_TOOLS = [
  { name: 'Question Bank', href: '/universities/questions', note: 'Every module, by topic and difficulty, with worked solutions.' },
  { name: 'Timed Sets', href: '/universities/timed', note: 'A starter check, a paper-length set or the hardest questions.' },
  { name: 'Study Plan', href: '/universities/plan', note: 'Every topic marked from your answers, weakest first.' },
] as const;

const OFFICIAL_STEPS = [
  'Read the specification for your test.',
  'Work through the past papers, with their worked answers, under timed conditions.',
  'Sit the two practice tests on the real test software.',
  'For TMUA Paper 2, read the Notes on Logic and Proof, then practise in TMUA Logic and Proof.',
];

/** The dates on the timeline that are about the tests, not the UCAS form. */
const TEST_EVENTS = IMPERIAL_TIMELINE.filter((event) => event.source === 'UAT-UK');

/** simplytk.com/admissions-tests: the TMUA and ESAT for Imperial applicants. */
export default function AdmissionsTestsScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const today = useMemo(() => todayIso(), []);
  return (
    <Screen>
      <Title
        eyebrow="Universities · Admissions tests"
        title="TMUA and ESAT"
        subtitle={`For Imperial applicants, ${ENTRY_YEAR} entry: who sits each test, the dates and the free practice.`}
      />

      {ADMISSIONS_TESTS.map((test) => (
        <TestSection key={test.id} test={test} />
      ))}

      <Article title="Dates and fees">
        <Body secondary>
          {`Both tests share the same sittings. A sitting costs ${TEST_FEE.uk} in the UK and Ireland and ${TEST_FEE.elsewhere} elsewhere. ${TEST_FEE.note}`}
        </Body>
        <OfficialLink label="Bursary rules" url={OFFICIAL_LINKS.uatBursary} />
        <Card>
          {TEST_EVENTS.map((event) => {
            const past = isPastEvent(event, today);
            return (
              <View key={event.id} style={[styles.event, past && styles.past]} accessibilityLabel={past ? `${event.title}, passed` : undefined}>
                <Text style={[styles.eventDate, { color: palette.text }]}>{formatEventDate(event)}</Text>
                <Text style={[styles.eventTitle, { color: palette.text }]}>{event.title}</Text>
                <Body secondary>{event.detail}</Body>
              </View>
            );
          })}
        </Card>
        <OfficialLink label="UAT-UK's key dates" url={OFFICIAL_LINKS.uatDates} />
      </Article>

      <Article title="Start with the official materials">
        <Body secondary>
          UAT-UK runs both tests and says its free materials are all you need. It does not endorse any paid preparation,
          including this site.
        </Body>
        {OFFICIAL_STEPS.map((step, index) => (
          <View key={step} style={styles.numbered}>
            <Text style={[styles.number, { color: palette.tint }]}>{index + 1}</Text>
            <View style={styles.flex}>
              <Body>{step}</Body>
            </View>
          </View>
        ))}
        <ToolCard label="TMUA Logic and Proof" note="Timed practice for the logic in Paper 2." onPress={() => openSitePath('/tmua-logic', 'TMUA Logic and Proof')} />
        <OfficialLink label="UAT-UK's preparation page" url={OFFICIAL_LINKS.uatPrepare} />
        <OfficialLink label="Imperial's admissions tests page" url={OFFICIAL_LINKS.imperialTests} />
      </Article>

      <Article title="Extra practice on the syllabus">
        <Body secondary>More questions on the topics the official papers show you drop marks on.</Body>
        {PRACTICE_TOOLS.map((tool) => (
          <ToolCard key={tool.href} label={tool.name} note={tool.note} onPress={() => router.push(tool.href)} />
        ))}
      </Article>

      <Article title="What our drills train, and what they do not">
        <Body secondary>
          Apart from the question bank above, TMUA Logic and Proof practises the logic content of Paper 2. The rest were
          built for employers&apos; online tests: none teaches the maths syllabus and none is a mock paper.
        </Body>
        <Body secondary>
          A few drills take a mark off for a wrong answer. The TMUA and ESAT never do, so in the real test answer every
          question.
        </Body>
        <Body secondary>
          A drill score is never a TMUA or ESAT score. UAT-UK says practice results are not necessarily a guide to the real
          thing, and we agree.
        </Body>
        {DRILLS_FOR_TESTS.map((drill) => (
          <Card key={drill.to} onPress={() => openSitePath(drill.to, drill.name)} accessibilityLabel={drill.name}>
            <Text style={[styles.drillName, { color: palette.tint }]}>{drill.name}</Text>
            <Bullets mark="check" items={[drill.trains]} />
            <Bullets mark="cross" items={[drill.doesNotCover]} />
          </Card>
        ))}
      </Article>

      <ToolCard
        label="Practise the EFDS interview"
        note="Applying for Economics, Finance and Data Science?"
        onPress={() => openSitePath('/efds-interview', 'EFDS interview')}
      />
      <SmallPrint>{`${NON_AFFILIATION} Checked ${formatIsoDate(LAST_CHECKED)}.`}</SmallPrint>
    </Screen>
  );
}

function TestSection({ test }: { test: AdmissionsTest }) {
  const palette = usePalette();
  const courses = IMPERIAL_COURSES.filter((course) => course.test === test.id);
  return (
    <Article kicker={test.fullName} title={test.name}>
      <Body secondary>{`Who sits it at Imperial: ${test.whoSitsIt}`}</Body>
      {test.papers.map((paper) => (
        <Card key={paper.name}>
          <Text style={[styles.eventTitle, { color: palette.text }]}>{paper.name}</Text>
          <View style={styles.figures}>
            <Figure value={String(paper.questions)} label="questions" />
            <Figure value={String(paper.minutes)} label="minutes" />
          </View>
          <Body secondary>{paper.content}</Body>
        </Card>
      ))}
      {test.id === 'esat' ? (
        <Card>
          <Kicker>The modules each department asks for</Kicker>
          {courses.map((course) => (
            <View key={course.id} style={styles.module}>
              <Text style={[styles.eventTitle, { color: palette.text }]}>{course.name}</Text>
              <Body secondary>{course.testDetail}</Body>
            </View>
          ))}
        </Card>
      ) : null}
      <Card>
        <Kicker>The rules</Kicker>
        <Bullets items={test.rules} />
        <Kicker>Scoring</Kicker>
        <Body secondary>{test.scoring}</Body>
        <OfficialLink label={`UAT-UK's page for the ${test.name}`} url={test.url} />
        <OfficialLink label="How Imperial reads your score" url={OFFICIAL_LINKS.imperialScores} />
      </Card>
    </Article>
  );
}

const styles = StyleSheet.create({
  event: {
    gap: 4,
    paddingVertical: Spacing.one,
  },
  past: {
    opacity: 0.5,
  },
  eventDate: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  eventTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  numbered: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  number: {
    width: 16,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  flex: {
    flex: 1,
  },
  figures: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
  module: {
    gap: 2,
  },
  drillName: {
    fontSize: 16,
    fontWeight: '700',
  },
});
