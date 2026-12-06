import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Group, Screen, SectionHeader, Stat, Title, type Icon } from '@/components/ui';
import {
  Body,
  Bullets,
  Footnote,
  LinkLine,
  LinkRow,
  openTarget,
  Paragraphs,
  TextLink,
  Timeline,
} from '@/components/universities/guide';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';
import {
  coursesSitting,
  DRILLS_INTRO,
  OFFICIAL_INTRO,
  OFFICIAL_STEPS,
  PRACTICE_INTRO,
  PRACTICE_TOOLS,
  testEvents,
} from '@/lib/universities/admissions-tests';
import { isoDay } from '@/lib/universities/dates';
import {
  ADMISSIONS_TESTS,
  DRILLS_FOR_TESTS,
  ENTRY_YEAR,
  formatIsoDate,
  LAST_CHECKED,
  NON_AFFILIATION,
  OFFICIAL_LINKS,
  TEST_FEE,
  type AdmissionsTest,
  type DrillForTests,
} from '@/lib/universities/imperial';
import { guideTarget, officialTarget } from '@/lib/universities/links';

const PRACTICE_ICONS: Record<string, Icon> = {
  '/admissions-questions': { ios: 'list.bullet.rectangle', android: 'quiz' },
  '/admissions-timed': { ios: 'clock.fill', android: 'schedule' },
  '/admissions-plan': { ios: 'checklist', android: 'checklist' },
};

/** The TMUA and ESAT for Imperial applicants: format, who sits each, dates and free practice. */
export default function AdmissionsTestsScreen() {
  const palette = usePalette();
  const [today, setToday] = useState(() => isoDay(new Date()));

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      setToday(isoDay(new Date()));
    }, []),
  );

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

      <View style={styles.section}>
        <SectionHeader title="Dates and fees" />
        <Body>
          {`Both tests share the same sittings. A sitting costs ${TEST_FEE.uk} in the UK and Ireland and ${TEST_FEE.elsewhere} elsewhere, paid to UAT-UK when you book. ${TEST_FEE.note}`}
        </Body>
        <TextLink label="Bursary rules" target={officialTarget(OFFICIAL_LINKS.uatBursary)} />
        <Timeline events={testEvents()} today={today} showSource={false} />
        <LinkLine>
          <TextLink label="UAT-UK's key dates" target={officialTarget(OFFICIAL_LINKS.uatDates)} />
          <TextLink label="UCAS deadlines on the Universities page" target={guideTarget('/universities', 'Universities')} />
        </LinkLine>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Start with the official materials" />
        <Body>{OFFICIAL_INTRO}</Body>
        <View style={styles.steps}>
          {OFFICIAL_STEPS.map((step, index) => (
            <View key={step.text} style={styles.step}>
              <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
              <View style={styles.stepText}>
                <Text style={[styles.stepBody, { color: palette.text }]}>{step.text}</Text>
                {step.link ? <TextLink label={step.link.label} target={guideTarget(step.link.to, step.link.label)} /> : null}
              </View>
            </View>
          ))}
        </View>
        <LinkLine>
          <TextLink label="UAT-UK's preparation page" target={officialTarget(OFFICIAL_LINKS.uatPrepare)} />
          <TextLink label="Imperial's admissions tests page" target={officialTarget(OFFICIAL_LINKS.imperialTests)} />
        </LinkLine>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Extra practice on the syllabus" />
        <Body>{PRACTICE_INTRO}</Body>
        <Group>
          {PRACTICE_TOOLS.map((tool) => (
            <LinkRow
              key={tool.to}
              icon={PRACTICE_ICONS[tool.to] ?? { ios: 'arrow.right', android: 'arrow_forward' }}
              title={tool.name}
              note={tool.note}
              target={guideTarget(tool.to, tool.name)}
            />
          ))}
        </Group>
      </View>

      <View style={styles.section}>
        <SectionHeader title="What our drills train, and what they do not" />
        <Paragraphs items={DRILLS_INTRO} />
        {DRILLS_FOR_TESTS.map((drill) => (
          <DrillCard key={drill.to} drill={drill} />
        ))}
      </View>

      <View style={styles.section}>
        <Body>Applying for Economics, Finance and Data Science?</Body>
        <TextLink label="Practise the interview" target={guideTarget('/efds-interview', 'EFDS interview practice')} />
      </View>

      <Footnote>{`${NON_AFFILIATION} Checked ${formatIsoDate(LAST_CHECKED)}.`}</Footnote>
    </Screen>
  );
}

function TestSection({ test }: { test: AdmissionsTest }) {
  const palette = usePalette();
  const courses = test.id === 'esat' ? coursesSitting('esat') : [];
  return (
    <View style={styles.section}>
      <View style={styles.testHead}>
        <SectionHeader title={test.name} />
        <Text style={[styles.fullName, { color: palette.textSecondary }]}>{test.fullName}</Text>
      </View>
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        <Text style={[styles.strong, { color: palette.text }]}>Who sits it at Imperial: </Text>
        {test.whoSitsIt}
      </Text>

      {test.papers.map((paper) => (
        <Card key={paper.name}>
          <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
            {paper.name}
          </Text>
          <View style={styles.stats}>
            <Stat value={String(paper.questions)} label="questions" />
            <Stat value={String(paper.minutes)} label="minutes" />
          </View>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{paper.content}</Text>
        </Card>
      ))}

      {courses.length ? (
        <Card style={styles.table}>
          <Text style={[styles.tableCaption, { color: palette.textSecondary }]}>The modules each Imperial department asks for</Text>
          {courses.map((course) => (
            <View
              key={course.id}
              accessible
              accessibilityLabel={`${course.name}: ${course.testDetail}`}
              style={[styles.tableRow, { borderTopColor: palette.hair }]}>
              <Text style={[styles.tableName, { color: palette.text }]}>{course.name}</Text>
              <Text style={[styles.small, { color: palette.textSecondary }]}>{course.testDetail}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      <Card>
        <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
          The rules
        </Text>
        <Bullets items={test.rules} />
        <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
          Scoring
        </Text>
        <Text style={[styles.small, { color: palette.textSecondary }]}>{test.scoring}</Text>
        <View style={styles.cardLinks}>
          <TextLink label={`UAT-UK's page for the ${test.name}`} target={officialTarget(test.url)} />
          <TextLink label="How Imperial reads your score" target={officialTarget(OFFICIAL_LINKS.imperialScores)} />
        </View>
      </Card>
    </View>
  );
}

function DrillCard({ drill }: { drill: DrillForTests }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${drill.name}. Trains: ${drill.trains} Does not cover: ${drill.doesNotCover}`}
      onPress={() => openTarget(guideTarget(drill.to, drill.name))}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card>
        <View style={styles.drillHead}>
          <Text style={[styles.cardTitle, styles.flex, { color: palette.text }]}>{drill.name}</Text>
          <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={palette.faint} size={13} />
        </View>
        <View style={styles.drillLine}>
          <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={palette.tint} size={14} weight="semibold" style={styles.drillIcon} />
          <Text style={[styles.small, styles.flex, { color: palette.textSecondary }]}>{drill.trains}</Text>
        </View>
        <View style={styles.drillLine}>
          <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={palette.faint} size={14} weight="semibold" style={styles.drillIcon} />
          <Text style={[styles.small, styles.flex, { color: palette.textSecondary }]}>{drill.doesNotCover}</Text>
        </View>
      </Card>
    </Pressable>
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
  testHead: {
    gap: Spacing.three,
  },
  fullName: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  strong: {
    fontWeight: '600',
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
  stats: {
    flexDirection: 'row',
    gap: Spacing.five,
  },
  table: {
    gap: 0,
    paddingVertical: Spacing.three,
  },
  tableCaption: {
    fontSize: 13,
    fontWeight: '600',
    paddingBottom: Spacing.two,
  },
  tableRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.two + 2,
    gap: 2,
  },
  tableName: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  cardLinks: {
    gap: Spacing.two,
  },
  steps: {
    gap: Spacing.three,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  stepNumber: {
    width: 18,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    gap: Spacing.one,
  },
  stepBody: {
    fontSize: 16,
    lineHeight: 24,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  drillHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  drillLine: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  drillIcon: {
    marginTop: 3,
  },
});
