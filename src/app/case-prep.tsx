import { useFocusEffect } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { Bullets, Labelled, openCaseLink, STAGE_ICONS, TextLink } from '@/components/tools/case-ui';
import { Button, Card, Hero, HeroStats, IconTile, Kicker, onHero, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  CONSULTING_COURSE,
  FIRMS,
  FIRMS_NOTE,
  HUB_STAGES,
  HUB_STATS,
  PREP_STEPS,
  TIMELINES,
  TIMELINES_NOTE,
  type HubStage,
} from '@/lib/case';
import { hideSplash } from '@/lib/splash';

/**
 * Case Prep: the way into consulting interviews. The full AI case, a drill for each stage,
 * what McKinsey, BCG and Bain each do, when they open in London, Hong Kong and Singapore,
 * and the order to prepare in. The content is the site's /case-prep page.
 */
export default function CasePrepScreen() {
  const palette = usePalette();

  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title
        eyebrow="Consulting"
        title="Case interview prep"
        subtitle="McKinsey, BCG and Bain: full AI cases, a drill for each stage, formats and dates."
      />

      <Hero>
        <Kicker color={onHero.secondary}>A full case with an AI interviewer</Kicker>
        <Text style={styles.heroBody}>
          Clarify, structure, read the exhibit, do the maths, brainstorm and recommend. Each stage is marked 1 to 5, with the
          model answer afterwards and a debrief on what to fix first.
        </Text>
        <Button
          variant="onHero"
          label="Run a full case"
          icon={{ ios: 'play.fill', android: 'play_arrow' }}
          onPress={() => openCaseLink({ label: 'Case Interview', path: '/case-interview' })}
        />
        <HeroStats stats={HUB_STATS} />
      </Hero>
      <Button
        variant="secondary"
        label={CONSULTING_COURSE.label}
        icon={{ ios: 'graduationcap', android: 'school' }}
        onPress={() => openCaseLink(CONSULTING_COURSE)}
      />

      <SectionHeader title="The six stages" count={HUB_STAGES.length} />
      <Card style={styles.list}>
        {HUB_STAGES.map((stage, index) => (
          <Fragment key={stage.key}>
            {index > 0 ? <View style={[styles.separator, { backgroundColor: palette.hair }]} /> : null}
            <StageItem stage={stage} number={index + 1} />
          </Fragment>
        ))}
      </Card>

      <SectionHeader title="What each firm does" />
      {FIRMS.map((firm) => (
        <Card key={firm.name} style={styles.card}>
          <View style={styles.firmHead}>
            <Text accessibilityRole="header" style={[styles.firm, { color: palette.text }]}>
              {firm.name}
            </Text>
            <Text style={[styles.format, { color: palette.tint }]}>{firm.format}</Text>
          </View>
          <Labelled label="The case" text={firm.case} />
          <Labelled label="The fit interview" text={firm.fit} />
          <Labelled label="Before the interview" text={firm.test} />
          <View style={styles.links}>
            {firm.train.map((link) => (
              <TextLink key={link.path + link.label} label={link.label} onPress={() => openCaseLink(link)} />
            ))}
          </View>
        </Card>
      ))}
      <Note text={FIRMS_NOTE} />

      <SectionHeader title="When the firms open" />
      <Note text={TIMELINES_NOTE} />
      {TIMELINES.map((entry) => (
        <Card key={entry.market} style={styles.card}>
          <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
            {entry.market}
          </Text>
          <Bullets items={entry.lines} muted />
          <TextLink label={entry.tracker.label} onPress={() => openCaseLink(entry.tracker)} />
        </Card>
      ))}

      <SectionHeader title="How to prepare, in order" />
      {PREP_STEPS.map((item, index) => (
        <Card key={item.step} style={styles.card} onPress={() => openCaseLink(item.link)}>
          <View style={styles.stepHead}>
            <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
            <Text style={[styles.cardTitle, styles.fill, { color: palette.text }]}>{item.step}</Text>
          </View>
          <Text style={[styles.body, styles.indent, { color: palette.textSecondary }]}>{item.text}</Text>
          <Text style={[styles.linkLabel, styles.indent, { color: palette.tint }]}>{item.link.label}</Text>
        </Card>
      ))}
    </Screen>
  );
}

/** One stage of a case: what it is marked for, and the tool that trains it. */
function StageItem({ stage, number }: { stage: HubStage; number: number }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={`Opens the ${stage.tool.label}`}
      onPress={() => openCaseLink(stage.tool)}
      style={({ pressed }) => [styles.stage, pressed && { backgroundColor: palette.muted }]}>
      <IconTile icon={STAGE_ICONS[stage.key]} />
      <View style={styles.fill}>
        <View style={styles.stageHead}>
          <Text style={[styles.cardTitle, styles.fill, { color: palette.text }]}>{stage.label}</Text>
          <Text style={[styles.stageNumber, Tabular, { color: palette.faint }]}>{number}</Text>
        </View>
        <Text style={[styles.body, { color: palette.textSecondary }]}>{stage.tests}</Text>
        <Text style={[styles.linkLabel, { color: palette.tint }]}>{stage.tool.label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  list: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  separator: {
    height: 1,
    marginLeft: Spacing.four + 36 + Spacing.three,
  },
  stage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three + 2,
  },
  stageHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  stageNumber: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.5,
  },
  card: {
    gap: Spacing.three,
  },
  firmHead: {
    gap: 2,
  },
  firm: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  format: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  links: {
    gap: Spacing.one,
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  stepHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  stepNumber: {
    fontSize: 15,
    fontWeight: '700',
    minWidth: 12,
  },
  indent: {
    marginLeft: 12 + Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  linkLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  fill: {
    flex: 1,
  },
});
