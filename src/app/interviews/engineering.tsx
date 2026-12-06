import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Bullets, Fact, Faqs, Heading, Para, PracticeModules, SiteLink, SourceLink } from '@/components/interviews';
import { Text } from '@/components/text';
import { Card, Hero, HeroStats, Kicker, onHero, Screen, Segmented, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { bandsByQuestion } from '@/lib/course';
import {
  departmentStartModules,
  ENGINEERING_DEPARTMENTS,
  ENGINEERING_FAQS,
  ENGINEERING_MODULES,
  ENGINEERING_PRACTICE_QUESTION_COUNT,
  ENGINEERING_SHORT_NAMES,
  formatIsoDate,
  LAST_CHECKED,
  NON_AFFILIATION,
  OFFICIAL_LINKS,
  trackProgress,
  type EngineeringDepartment,
} from '@/lib/interviews/university';
import { getCourse } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/engineering-interview: Imperial EEE, Aeronautics and Mechanical practice. */
export default function EngineeringInterviewScreen() {
  const palette = usePalette();
  const { data, reload } = useLoad(getCourse);
  const [departmentId, setDepartmentId] = useState<EngineeringDepartment['id']>('eee');

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const bands = useMemo(() => bandsByQuestion(data?.progress ?? []), [data]);
  const progress = trackProgress(ENGINEERING_MODULES, data?.progress ?? []);
  const department = ENGINEERING_DEPARTMENTS.find((d) => d.id === departmentId) ?? ENGINEERING_DEPARTMENTS[0];

  return (
    <Screen>
      <Title eyebrow="Universities" title="Engineering practice" />
      <Hero>
        <Kicker color={onHero.secondary}>Imperial EEE, Aeronautics and Mechanical</Kicker>
        <Text style={styles.heroBody}>
          {`${ENGINEERING_PRACTICE_QUESTION_COUNT} original questions, marked on reasoning and numbers by the AI tutor.`}
        </Text>
        <HeroStats
          stats={[
            { value: data ? String(progress.answered) : '–', label: 'Answered' },
            { value: data ? String(progress.ready) : '–', label: 'Interview-ready' },
            { value: String(progress.total), label: 'Questions' },
          ]}
        />
      </Hero>
      <SourceLink label="Imperial's interview advice" url={OFFICIAL_LINKS.imperialInterviews} />

      <Heading>Topics</Heading>
      <PracticeModules modules={ENGINEERING_MODULES} bands={bands} />

      <Heading>Your department, in its own words</Heading>
      <Segmented
        options={ENGINEERING_DEPARTMENTS.map((d) => [d.id, ENGINEERING_SHORT_NAMES[d.id]] as const)}
        value={departmentId}
        onChange={setDepartmentId}
      />
      <Card style={styles.card}>
        <Fact label="The interview">{department.length}</Fact>
        <Fact label="What they look for">{department.looksFor}</Fact>
        <Fact label="Their advice">
          <View>
            <Para>{department.advice}</Para>
            <SourceLink label="Source" url={department.url} />
          </View>
        </Fact>
        <Fact label="Where to start">
          <View>
            {departmentStartModules(department).map((module) => (
              <SiteLinkToModule key={module.id} id={module.id} title={module.title} />
            ))}
          </View>
        </Fact>
      </Card>
      <Text style={[styles.small, { color: palette.faint }]}>{`Read from Imperial's pages on ${formatIsoDate(LAST_CHECKED)}.`}</Text>

      <Heading>How to prepare once the invite arrives</Heading>
      <Bullets
        mark="number"
        items={[
          'Be ready to explain the engineering in everything your personal statement mentions.',
          'Work problems out loud, on paper, without a calculator: assumptions, physics, numbers with units, then a size check.',
          'Take the hints: Aeronautics says it assesses coachability. Keep arithmetic quick with Mental Maths and estimates honest with Fermi Estimation.',
          'Record a practice interview with someone, as Aeronautics suggests, and check your working is easy to follow.',
        ]}
      />
      <View>
        <SiteLink label="PS Builder" to="/ps-builder" />
        <SiteLink label="Mental Maths" to="/mental-maths" />
        <SiteLink label="Fermi Estimation" to="/fermi" />
      </View>

      <Heading>Common questions</Heading>
      <Faqs items={ENGINEERING_FAQS} />
      <Para secondary>
        How it is marked: an AI tutor marks each answer 1 to 5 against that question&apos;s rubric; on a calculation the
        number has to be right. What you type is sent to an AI model to be marked. The website keeps the band, not the
        text, so leave out anything personal.
      </Para>
      <View>
        <SiteLink label="ESAT guide" to="/admissions-tests" />
        <SiteLink label="Imperial course finder" to="/universities" />
      </View>
      <Text style={[styles.small, { color: palette.faint }]}>{NON_AFFILIATION}</Text>
    </Screen>
  );
}

function SiteLinkToModule({ id, title }: { id: string; title: string }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="link"
      hitSlop={8}
      onPress={() => router.push({ pathname: '/course/[module]', params: { module: id } })}
      style={({ pressed }) => [styles.moduleLinkBox, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.moduleLink, { color: palette.tint }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heroBody: { color: onHero.secondary, fontSize: 15, lineHeight: 21 },
  card: { gap: Spacing.three },
  small: { fontSize: 12, lineHeight: 17 },
  moduleLink: { fontSize: 15, fontWeight: '600', paddingVertical: 6 },
  moduleLinkBox: { alignSelf: 'flex-start' },
});
