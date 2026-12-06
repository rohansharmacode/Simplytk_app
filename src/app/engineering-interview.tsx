import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Screen, Segmented, Title } from '@/components/ui';
import {
  Before,
  Disclaimer,
  FactRow,
  FaqList,
  ModuleLink,
  ModuleList,
  Section,
  SmallPrint,
  SourceLinks,
  StepList,
  TrackHero,
  useCourseBands,
  useOpenModule,
} from '@/components/uni-interviews/parts';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  ENGINEERING_BEFORE,
  ENGINEERING_DEPARTMENTS,
  ENGINEERING_FAQS,
  ENGINEERING_INTRO,
  ENGINEERING_MARKING,
  ENGINEERING_SOURCE_LINKS,
  ENGINEERING_STEPS,
  ENGINEERING_TRACK,
  formatIsoDate,
  LAST_CHECKED,
  startModules,
  type DepartmentId,
} from '@/lib/uni-interviews';

const DEPARTMENT_OPTIONS = ENGINEERING_DEPARTMENTS.map((d) => [d.id, d.short] as const);

/**
 * Engineering Interview Practice (simplytk.com/engineering-interview): original maths and
 * physics questions for Imperial's Electrical and Electronic, Aeronautical and Mechanical
 * interviews, marked by the course tutor, with each department's interview in its own words.
 */
export default function EngineeringInterviewScreen() {
  const palette = usePalette();
  const { bands, loaded, error, refreshing, refresh } = useCourseBands();
  const open = useOpenModule();
  const [departmentId, setDepartmentId] = useState<DepartmentId>('eee');
  const department = ENGINEERING_DEPARTMENTS.find((d) => d.id === departmentId) ?? ENGINEERING_DEPARTMENTS[0];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: '' }} />
      <Title eyebrow="Universities" title="Engineering Interview Practice" />

      <TrackHero
        kicker="Imperial · EEE, Aeronautics and Mechanical"
        body={ENGINEERING_INTRO}
        track={ENGINEERING_TRACK}
        bands={bands}
        loaded={loaded}
      />
      <SourceLinks links={ENGINEERING_SOURCE_LINKS} />

      <ModuleList track={ENGINEERING_TRACK} bands={bands} loaded={loaded} error={error} />

      <Section
        title="Your department, in its own words"
        note={`Read from Imperial’s pages on ${formatIsoDate(LAST_CHECKED)}.`}>
        <Segmented options={DEPARTMENT_OPTIONS} value={departmentId} onChange={setDepartmentId} />
        <Card style={styles.department}>
          <Text accessibilityRole="header" style={[styles.name, { color: palette.text }]}>
            {department.name}
          </Text>
          <FactRow label="The interview">{department.length}</FactRow>
          <FactRow label="What they look for">{department.looksFor}</FactRow>
          <FactRow label="Their advice" url={department.url}>
            {department.advice}
          </FactRow>
          <FactRow label="Where to start">
            <View>
              {startModules(department).map((module) => (
                <ModuleLink key={module.id} module={module} onOpen={open} />
              ))}
            </View>
          </FactRow>
        </Card>
      </Section>

      <Section title="How to prepare once the invite arrives">
        <StepList steps={ENGINEERING_STEPS} />
      </Section>

      <Section title="Common questions">
        <FaqList items={ENGINEERING_FAQS} />
        <SmallPrint items={ENGINEERING_MARKING} />
      </Section>

      <Before body={ENGINEERING_BEFORE.body} links={ENGINEERING_BEFORE.links} />
      <Disclaimer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  department: {
    gap: Spacing.four,
  },
  name: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
