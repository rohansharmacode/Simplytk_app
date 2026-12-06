import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Card, Screen, Title } from '@/components/ui';
import {
  Before,
  Disclaimer,
  FactRow,
  FaqList,
  ModuleList,
  Prose,
  Section,
  SmallPrint,
  SourceLinks,
  StepList,
  TrackHero,
  useCourseBands,
} from '@/components/uni-interviews/parts';
import { Spacing } from '@/constants/theme';
import {
  EFDS_BEFORE,
  EFDS_FACTS,
  EFDS_FAQS,
  EFDS_INTERVIEW_SHAPE,
  EFDS_INTRO,
  EFDS_MARKING,
  EFDS_SOURCE_LINKS,
  EFDS_STEPS,
  EFDS_STEPS_NOTE,
  EFDS_TRACK,
  formatIsoDate,
  FOUNDER_INTERVIEW,
  LAST_CHECKED,
} from '@/lib/uni-interviews';

/**
 * EFDS Interview Practice (simplytk.com/efds-interview): original questions for Imperial's
 * Economics, Finance and Data Science interview, marked by the course tutor, with what the
 * interview is like, how to prepare and the facts for 2027 entry.
 */
export default function EfdsInterviewScreen() {
  const { bands, loaded, error, refreshing, refresh } = useCourseBands();

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: '' }} />
      <Title eyebrow="Universities" title="EFDS Interview Practice" />

      <TrackHero
        kicker="Imperial · Economics, Finance and Data Science"
        body={EFDS_INTRO}
        track={EFDS_TRACK}
        bands={bands}
        loaded={loaded}
      />
      <SourceLinks links={EFDS_SOURCE_LINKS} />

      <ModuleList track={EFDS_TRACK} bands={bands} loaded={loaded} error={error} />

      <Section title="What the interview is like">
        <Prose paragraphs={[EFDS_INTERVIEW_SHAPE]} />
        <Prose heading={FOUNDER_INTERVIEW.heading} intro={FOUNDER_INTERVIEW.intro} paragraphs={FOUNDER_INTERVIEW.paragraphs} />
      </Section>

      <Section title="How to prepare once the invite arrives">
        <StepList steps={EFDS_STEPS} note={EFDS_STEPS_NOTE} />
      </Section>

      <Section title="The facts for 2027 entry" note={`Read from Imperial’s pages on ${formatIsoDate(LAST_CHECKED)}.`}>
        <Card style={styles.facts}>
          {EFDS_FACTS.map((fact) => (
            <FactRow key={fact.label} label={fact.label} url={fact.url}>
              {fact.text}
            </FactRow>
          ))}
        </Card>
      </Section>

      <Section title="Common questions">
        <FaqList items={EFDS_FAQS} />
        <SmallPrint items={EFDS_MARKING} />
      </Section>

      <Before body={EFDS_BEFORE.body} links={EFDS_BEFORE.links} />
      <Disclaimer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  facts: {
    gap: Spacing.four,
  },
});
