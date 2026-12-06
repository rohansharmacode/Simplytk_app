import { router, useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Bullets, Heading, Para, SiteLink } from '@/components/interviews';
import { Text } from '@/components/text';
import { Button, Card, Hero, HeroStats, Kicker, onHero, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  CASE_PREP_STATS,
  CASE_STAGE_LABELS,
  CASE_STAGE_TESTS,
  CASE_STAGES,
  FIRMS,
  FIRMS_NOTE,
  PREP_STEPS,
  STAGE_TOOLS,
  TIMELINES,
  TIMELINES_NOTE,
} from '@/lib/interviews/case-prep';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

/** simplytk.com/case-prep: the six stages, the three firms, their dates and the order to prepare in. */
export default function CasePrepScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title eyebrow="Consulting" title="Case interview prep" />

      <Hero>
        <Kicker color={onHero.secondary}>McKinsey, BCG and Bain</Kicker>
        <Text style={styles.heroBody}>Full AI cases, a drill for each stage, formats and dates.</Text>
        <HeroStats stats={CASE_PREP_STATS.map((s) => ({ value: String(s.value), label: s.label }))} />
        <Button variant="onHero" label="Run a full case" onPress={() => openSitePath('/case-interview', 'Case Interview')} />
      </Hero>
      <SiteLink label="Learn the method in the consulting course" to="/interview-course?track=consulting" />

      <Heading>The six stages</Heading>
      {CASE_STAGES.map((stage, i) => (
        <Card
          key={stage}
          accessibilityLabel={`${i + 1}. ${CASE_STAGE_LABELS[stage]}. ${STAGE_TOOLS[stage].label}`}
          onPress={() => openSitePath(STAGE_TOOLS[stage].to, STAGE_TOOLS[stage].label)}
          style={styles.card}>
          <View style={styles.stageHead}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>{CASE_STAGE_LABELS[stage]}</Text>
            <Text style={[styles.stageNumber, Tabular, { color: palette.faint }]}>{i + 1}</Text>
          </View>
          <Para secondary>{CASE_STAGE_TESTS[stage]}</Para>
          <Text style={[styles.linkText, { color: palette.tint }]}>{STAGE_TOOLS[stage].label}</Text>
        </Card>
      ))}

      <Heading>What each firm does</Heading>
      {FIRMS.map((firm) => (
        <Card key={firm.name} style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>{firm.name}</Text>
          <Text style={[styles.format, { color: palette.tint }]}>{firm.format}</Text>
          <Kicker>The case</Kicker>
          <Para secondary>{firm.case}</Para>
          <Kicker>The fit interview</Kicker>
          <Para secondary>{firm.fit}</Para>
          <Kicker>Before the interview</Kicker>
          <Para secondary>{firm.test}</Para>
          <View>
            {firm.train.map((link) => (
              <SiteLink key={link.to + link.label} label={link.label} to={link.to} />
            ))}
          </View>
        </Card>
      ))}
      <Text style={[styles.note, { color: palette.faint }]}>{FIRMS_NOTE}</Text>

      <Heading>When the firms open</Heading>
      <Para secondary>{TIMELINES_NOTE}</Para>
      {TIMELINES.map((entry) => (
        <Card key={entry.market} style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>{entry.market}</Text>
          <Bullets items={entry.lines} />
        </Card>
      ))}
      <Button variant="secondary" label="Consulting openings in the tracker" onPress={() => router.navigate('/tracker')} />

      <Heading>How to prepare, in order</Heading>
      {PREP_STEPS.map((item, i) => (
        <Card
          key={item.step}
          accessibilityLabel={`${i + 1}. ${item.step}`}
          onPress={() => openSitePath(item.link.to, item.link.label)}
          style={styles.card}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>{`${i + 1}. ${item.step}`}</Text>
          <Para secondary>{item.text}</Para>
          <Text style={[styles.linkText, { color: palette.tint }]}>{item.link.label}</Text>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroBody: { color: onHero.secondary, fontSize: 15, lineHeight: 21 },
  card: { gap: Spacing.two },
  stageHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stageNumber: { fontSize: 22, fontWeight: '700' },
  cardTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.2 },
  format: { fontSize: 14, fontWeight: '600' },
  linkText: { fontSize: 15, fontWeight: '600' },
  note: { fontSize: 12, lineHeight: 17 },
});
