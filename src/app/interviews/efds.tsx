import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bullets, Fact, Faqs, Heading, Para, PracticeModules, SiteLink, SourceLink } from '@/components/interviews';
import { Text } from '@/components/text';
import { Card, Hero, HeroStats, Kicker, onHero, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { bandsByQuestion } from '@/lib/course';
import {
  EFDS_FACTS,
  EFDS_FAQS,
  EFDS_MODULES,
  EFDS_PRACTICE_QUESTION_COUNT,
  formatIsoDate,
  FOUNDER_INTERVIEW,
  LAST_CHECKED,
  NON_AFFILIATION,
  OFFICIAL_LINKS,
  trackProgress,
} from '@/lib/interviews/university';
import { getCourse } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/efds-interview: Imperial Economics, Finance and Data Science practice. */
export default function EfdsInterviewScreen() {
  const palette = usePalette();
  const { data, reload } = useLoad(getCourse);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const bands = useMemo(() => bandsByQuestion(data?.progress ?? []), [data]);
  const progress = trackProgress(EFDS_MODULES, data?.progress ?? []);

  return (
    <Screen>
      <Title eyebrow="Universities" title="EFDS practice" />
      <Hero>
        <Kicker color={onHero.secondary}>Imperial Economics, Finance and Data Science</Kicker>
        <Text style={styles.heroBody}>
          {`${EFDS_PRACTICE_QUESTION_COUNT} original questions for Imperial's EFDS interview, each marked on your reasoning by the AI tutor.`}
        </Text>
        <HeroStats
          stats={[
            { value: data ? String(progress.answered) : '–', label: 'Answered' },
            { value: data ? String(progress.ready) : '–', label: 'Interview-ready' },
            { value: String(progress.total), label: 'Questions' },
          ]}
        />
      </Hero>
      <View>
        <SourceLink label="Imperial's course page" url={OFFICIAL_LINKS.efdsCourse} />
        <SourceLink label="Imperial students on preparing" url={OFFICIAL_LINKS.efdsInterviewBlog} />
      </View>

      <Heading>Topics</Heading>
      <PracticeModules modules={EFDS_MODULES} bands={bands} />

      <Heading>What the interview is like</Heading>
      <Para>
        Imperial describes 20 to 30 minutes online with an academic on your motivation, analytical thinking and
        communication, with no prior knowledge expected. Students describe a few minutes on why you applied, then one
        open problem.
      </Para>
      <Card style={styles.card}>
        <Kicker>{`Tanuj's own interview (${FOUNDER_INTERVIEW.cycle})`}</Kicker>
        <Para secondary>
          Tanuj, a current EFDS student, built this practice. Questions differ between interviewers, and the practice
          questions do not repeat his problem.
        </Para>
        <Para>{FOUNDER_INTERVIEW.shape}</Para>
        <Para>{FOUNDER_INTERVIEW.prepTime}</Para>
        <Para>{FOUNDER_INTERVIEW.mocks}</Para>
        <Para>{FOUNDER_INTERVIEW.recording}</Para>
      </Card>

      <Heading>How to prepare once the invite arrives</Heading>
      <Bullets
        mark="number"
        items={[
          'Read your personal statement as an interviewer would and list every follow-up it invites.',
          'Answer, get marked, answer again. Spend most of your time on the open problems, as the interview does.',
          'The real thing is spoken: talk it through, record yourself, then run the spoken mock interview.',
          "Do one mock with a person, ideally a first-year reached through LinkedIn, as Imperial's students suggest.",
        ]}
      />
      <View>
        <SiteLink label="PS Builder" to="/ps-builder" />
        <SiteLink label="EFDS mock interview" to="/efds-mock" />
      </View>
      <Para secondary>Practise themes, not scripts: no help of any kind is allowed in the interview itself.</Para>

      <Heading>The facts for 2027 entry</Heading>
      <Para secondary>{`Read from Imperial's pages on ${formatIsoDate(LAST_CHECKED)}.`}</Para>
      <Card style={styles.card}>
        {EFDS_FACTS.map((fact) => (
          <Fact key={fact.label} label={fact.label}>
            <View>
              <Para>{fact.text}</Para>
              <SourceLink label="Source" url={fact.url} />
            </View>
          </Fact>
        ))}
      </Card>

      <Heading>Common questions</Heading>
      <Faqs items={EFDS_FAQS} />
      <Para secondary>
        How it is marked: an AI tutor marks each answer 1 to 5 against that question&apos;s rubric, on reasoning rather
        than knowledge. It can be wrong, so treat the band as a prompt, not a verdict. What you type is sent to an AI
        model to be marked. The website keeps the band, not the text, so leave out anything personal.
      </Para>
      <View>
        <SiteLink label="TMUA guide" to="/admissions-tests" />
        <SiteLink label="PS Builder" to="/ps-builder" />
      </View>
      <Text style={[styles.small, { color: palette.faint }]}>{NON_AFFILIATION}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroBody: { color: onHero.secondary, fontSize: 15, lineHeight: 21 },
  card: { gap: Spacing.three },
  small: { fontSize: 12, lineHeight: 17 },
});
