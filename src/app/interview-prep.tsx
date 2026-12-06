import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Note, Picker } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { AnswerCard } from '@/components/tools/answer-card';
import {
  Button,
  Card,
  Group,
  Hero,
  Kicker,
  onHero,
  Row,
  Screen,
  SectionHeader,
  Segmented,
  Title,
  type Icon,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { getInterviewPrep, prepQuestions, type BankQuestion, type Option, type PrepQuestion } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

/** The site caps the firm's name at this many characters. */
const FIRM_MAX = 80;

/** The bank's tabs when the site doesn't send its own labels. */
const BANK_CATEGORIES: Option[] = [
  { key: 'fit', label: 'Fit & motivation' },
  { key: 'behavioural', label: 'Behavioural' },
];

/** The site's "More interview prep" links. Each opens its native screen where there is one. */
const MORE_PREP: { path: string; title: string; subtitle: string; icon: Icon }[] = [
  {
    path: '/interview-course',
    title: 'Interview Course',
    subtitle: 'Technicals',
    icon: { ios: 'books.vertical.fill', android: 'menu_book' },
  },
  { path: '/practice', title: 'Practice Questions', subtitle: 'Quick-fire drills', icon: { ios: 'checklist', android: 'checklist' } },
  { path: '/mock-interview', title: 'HireVue Prep', subtitle: 'The recorded round', icon: { ios: 'video.fill', android: 'videocam' } },
  { path: '/quant-interview', title: 'Quant Interviewer', subtitle: 'Trading', icon: { ios: 'function', android: 'calculate' } },
  {
    path: '/ai-interviewer',
    title: 'AI Interviewer',
    subtitle: 'Any role you choose',
    icon: { ios: 'bubble.left.and.bubble.right.fill', android: 'forum' },
  },
  {
    path: '/likely-questions',
    title: 'Likely Questions',
    subtitle: 'From your CV and the web',
    icon: { ios: 'magnifyingglass', android: 'search' },
  },
  { path: '/ai-rules', title: 'What each firm allows', subtitle: 'AI rules by firm', icon: { ios: 'checkmark.shield.fill', android: 'verified_user' } },
];

/** The bank's questions in their categories, in the order the site lists the categories. */
function byCategory(bank: BankQuestion[], categories: Option[]) {
  const known = categories.map((category) => ({ ...category, questions: bank.filter((q) => q.category === category.key) }));
  const unknown = bank.filter((q) => !categories.some((category) => category.key === q.category));
  const groups = unknown.length ? [...known, { key: 'other', label: 'Other', questions: unknown }] : known;
  return groups.filter((group) => group.questions.length > 0);
}

/** Firm Prep: the questions a firm asks, answered and marked like a real interviewer would. */
export default function InterviewPrepScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh } = useLoad(getInterviewPrep);
  const [company, setCompany] = useState('');
  const [programme, setProgramme] = useState('spring_week');
  const [sector, setSector] = useState('investment_banking');
  const [category, setCategory] = useState<string | null>(null);
  const [questions, setQuestions] = useState<{ company: string; list: PrepQuestion[] } | null>(null);
  const { run, busy, error: runError } = useRun();

  useFocusEffect(hideSplash);

  async function generate() {
    const firm = company.trim();
    const list = await run(() => prepQuestions(firm, programme, sector));
    if (list) setQuestions({ company: firm, list });
  }

  const groups = byCategory(data?.bank[sector] ?? [], data?.categories?.length ? data.categories : BANK_CATEGORIES);
  const group = groups.find((g) => g.key === category) ?? groups[0];
  const firm = company.trim() || 'the firm';

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="AI tool" title="Firm Prep" subtitle="A firm's fit and behavioural questions, with your answers marked." />
      <Hero>
        <Kicker color={onHero.secondary}>The rehearsal room</Kicker>
        <Text style={styles.heroBody}>
          Pick the firm you applied to and practise the fit, behavioural and HireVue-style questions it asks. Each answer
          is marked out of 10 with what to fix.
        </Text>
        <Button variant="onHero" label="Rehearse the recorded round" onPress={() => openSitePath('/mock-interview', 'HireVue Prep')} />
      </Hero>

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/interview-prep', title: 'Firm Prep' }} />

      {data ? (
        <>
          <Card style={styles.card}>
            <Field
              label="Firm"
              placeholder="e.g. Goldman Sachs"
              value={company}
              onChangeText={(text) => setCompany(text.slice(0, FIRM_MAX))}
            />
            <Picker label="Programme" options={data.programmes} value={programme} onChange={setProgramme} />
            <Picker label="Sector" options={data.sectors} value={sector} onChange={setSector} />
            <Button
              label="Generate my questions"
              icon={{ ios: 'sparkles', android: 'auto_awesome' }}
              busy={busy}
              disabled={company.trim().length < 2}
              onPress={() => void generate()}
            />
            <Note text={runError} tone="error" />
          </Card>

          {questions ? (
            <>
              <SectionHeader title={`Questions for ${questions.company}`} count={questions.list.length} />
              {questions.list.map((q, i) => (
                <AnswerCard
                  key={`${questions.company}-${q.question}`}
                  index={i + 1}
                  question={q.question}
                  whatTheyTest={q.whatTheyTest}
                  tip={q.tip}
                  company={questions.company}
                />
              ))}
            </>
          ) : null}

          {group ? (
            <>
              <SectionHeader title="Question bank" count={groups.reduce((sum, g) => sum + g.questions.length, 0)} />
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                The fit and behavioural questions UK firms ask in this sector. Tap one to answer it.
              </Text>
              {groups.length > 1 ? (
                <Segmented
                  options={groups.map((g) => [g.key, `${g.label} ${g.questions.length}`] as const)}
                  value={group.key}
                  onChange={setCategory}
                />
              ) : null}
              {/* Every category stays mounted, so an answer being written survives a switch, as on the site. */}
              {groups.map((g) => (
                <View key={`${sector}-${g.key}`} style={[styles.list, g.key !== group.key && styles.hidden]}>
                  {g.questions.map((q, i) => (
                    <AnswerCard
                      key={q.question}
                      index={i + 1}
                      question={q.question}
                      whatTheyTest={q.whatTheyTest}
                      tip={q.tip}
                      company={firm}
                    />
                  ))}
                </View>
              ))}
            </>
          ) : null}

          <SectionHeader title="More interview prep" />
          <Group>
            {MORE_PREP.map((link) => (
              <Row
                key={link.path}
                icon={link.icon}
                title={link.title}
                subtitle={link.subtitle}
                chevron
                onPress={() => openSitePath(link.path, link.title)}
              />
            ))}
          </Group>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  list: {
    gap: Spacing.three,
  },
  hidden: {
    display: 'none',
  },
});
