import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Cited, QuestionCard } from '@/components/tools/likely-questions-question';
import { Button, Card, Group, Hero, HeroStats, Kicker, onHero, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { tierNote } from '@/lib/ai-tools';
import {
  hasExpectations,
  INTERVIEW_KINDS,
  INTERVIEWER_JOB_MAX,
  interviewerFocus,
  prepareFirst,
  questionGroups,
  questionsAsText,
  researchLine,
  safeHref,
} from '@/lib/likely-questions';
import { jobDescriptionFor, loadList, type LikelyQuestionsResult } from '@/lib/likely-questions-api';
import { copyText, openOutside } from '@/lib/open';
import { hrefForSitePath } from '@/lib/routes';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

const INTERVIEWER_PATH = '/ai-interviewer';

/** Whether the AI Interviewer has a native screen, which takes the list as its focus. */
function interviewerHref(): string | null {
  const href = hrefForSitePath(INTERVIEWER_PATH);
  return href.startsWith('/page?') ? null : href;
}

/**
 * Hands the list to the AI Interviewer, which asks it out loud, as the site's "Practise"
 * button does: as `focus` and `jobDescription` to its native screen, or copied, ready to
 * paste, when it opens as the web page.
 */
async function practise(result: LikelyQuestionsResult, key: string) {
  const focus = interviewerFocus(result);
  const jobDescription = jobDescriptionFor(key).slice(0, INTERVIEWER_JOB_MAX);
  const href = interviewerHref();
  if (href) {
    router.push({ pathname: href, params: { focus, jobDescription } } as unknown as Href);
    return;
  }
  await copyText(focus);
  openWebPage(INTERVIEWER_PATH, 'AI Interviewer');
}

/** A list from the setup screen leaves for a new one; opened from a link, it starts one. */
function newList() {
  if (router.canGoBack()) router.back();
  else router.replace('/likely-questions');
}

/** One list of likely questions: what to expect, the questions by group, and the sources. */
export default function LikelyListScreen() {
  const palette = usePalette();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { data: result, error, missing, refreshing, refresh } = useLoad(() => loadList(id), id);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(hideSplash);

  async function copyList() {
    if (!result) return;
    try {
      await copyText(questionsAsText(result));
      setCopied(true);
      setActionError(null);
    } catch {
      setActionError('The list couldn’t be copied just now. Try again.');
    }
  }

  async function practiseList() {
    if (!result) return;
    try {
      await practise(result, id);
      setActionError(null);
    } catch {
      setActionError('The AI Interviewer couldn’t be opened just now. Try again.');
    }
  }

  const native = interviewerHref() !== null;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Interview prep" title="Likely questions" />

      <LoadState
        loaded={!!result}
        error={error}
        missing={missing}
        retry={refresh}
        web={{ path: '/likely-questions', title: 'Likely questions' }}
      />

      {result ? (
        <>
          <Hero>
            <Kicker color={onHero.secondary}>{INTERVIEW_KINDS[result.kind]?.label ?? 'Likely questions'}</Kicker>
            <Text accessibilityRole="header" style={styles.heroTitle}>
              {result.title}
            </Text>
            <HeroStats
              stats={[
                { value: `${result.questions.length}`, label: 'Questions' },
                { value: `${result.questions.filter((q) => q.likelihood === 'high').length}`, label: 'Very likely' },
                { value: `${result.sources.length}`, label: result.sources.length === 1 ? 'Source' : 'Sources' },
              ]}
            />
          </Hero>

          <View style={styles.actions}>
            <View style={styles.action}>
              <Button
                variant="secondary"
                label={copied ? 'Copied' : 'Copy the list'}
                icon={copied ? { ios: 'checkmark', android: 'check' } : { ios: 'doc.on.doc', android: 'content_copy' }}
                onPress={() => void copyList()}
              />
            </View>
            <View style={styles.action}>
              <Button variant="secondary" label="New list" icon={{ ios: 'plus', android: 'add' }} onPress={newList} />
            </View>
          </View>
          <Note text={actionError} tone="error" />

          <Card style={styles.card}>
            {result.summary ? (
              <Cited text={result.summary} sources={result.sources} style={[styles.summary, { color: palette.text }]} />
            ) : null}
            <View style={styles.research}>
              <SymbolView
                name={{ ios: 'globe', android: 'public', web: 'public' }}
                tintColor={palette.textSecondary}
                size={15}
                style={styles.researchIcon}
              />
              <Text style={[styles.small, styles.flex, { color: palette.textSecondary }]}>{researchLine(result)}</Text>
            </View>
          </Card>
          <Note text={tierNote(result.tier)} />

          <PrepareFirst result={result} />

          {hasExpectations(result) ? (
            <>
              <SectionHeader title="What to expect" icon={{ ios: 'binoculars.fill', android: 'travel_explore' }} />
              {result.format ? (
                <Card style={styles.card}>
                  <Kicker>The format</Kicker>
                  <Cited text={result.format} sources={result.sources} style={[styles.body, { color: palette.text }]} />
                </Card>
              ) : null}
              <CitedList title="What they look for" items={result.lookFor} result={result} />
              <CitedList title="Recent news to know" items={result.news} result={result} />
            </>
          ) : null}

          <SectionHeader
            title="The questions"
            icon={{ ios: 'list.number', android: 'format_list_numbered' }}
            count={result.questions.length}
          />
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            Grouped as an interviewer moves through them, the most likely first in each group.
          </Text>
          {questionGroups(result).map((group) => (
            <View key={group.category} style={styles.group}>
              <Text accessibilityRole="header" style={[styles.groupTitle, { color: palette.text }]}>
                {group.label}
              </Text>
              {group.items.map((question, i) => (
                <QuestionCard key={question.question} question={question} n={group.start + i} sources={result.sources} />
              ))}
            </View>
          ))}

          <SectionHeader title="Practise them out loud" icon={{ ios: 'waveform', android: 'graphic_eq' }} />
          <Card style={styles.card}>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              The AI Interviewer asks these questions out loud, follows up the way an interviewer would, and marks every
              answer.
            </Text>
            <Button
              label="Practise with the AI Interviewer"
              icon={{ ios: 'bubble.left.and.bubble.right.fill', android: 'forum' }}
              onPress={() => void practiseList()}
            />
            {native ? null : <Note text="The questions are copied for you, ready to paste as the interviewer’s focus." />}
          </Card>

          {result.sources.length ? (
            <>
              <SectionHeader title="Sources" icon={{ ios: 'link', android: 'link' }} count={result.sources.length} />
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                The pages the research cites. Reports from past candidates can be out of date or wrong, so treat them as a
                guide.
              </Text>
              <Group>
                {result.sources.map((source, i) => {
                  const href = safeHref(source.url);
                  return (
                    <Row
                      key={`${i}-${source.url}`}
                      leading={
                        <View style={styles.sourceNumber}>
                          <Text style={[styles.sourceNumberText, Tabular, { color: palette.textSecondary }]}>{`${i + 1}`}</Text>
                        </View>
                      }
                      title={source.title || source.domain}
                      subtitle={source.domain}
                      onPress={href ? () => void openOutside(href, 'browser') : undefined}
                    />
                  );
                })}
              </Group>
            </>
          ) : null}

          <Text style={[styles.small, { color: palette.faint }]}>
            No list covers every question an interviewer could ask, and an AI can get things wrong. Use it to prepare your
            stories and your reasoning, not to learn answers by heart.
          </Text>
        </>
      ) : null}
    </Screen>
  );
}

/** "Prepare these first": the very likely questions, reported ones ahead. */
function PrepareFirst({ result }: { result: LikelyQuestionsResult }) {
  const palette = usePalette();
  const first = prepareFirst(result.questions);
  if (!first.length) return null;
  return (
    <>
      <SectionHeader title="Prepare these first" icon={{ ios: 'star.fill', android: 'star' }} />
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        The questions most likely to come up, the ones candidates report ahead.
      </Text>
      <Card style={styles.card}>
        {first.map((question, i) => (
          <View key={question.question} style={styles.numbered}>
            <Text style={[styles.number, Tabular, { color: palette.textSecondary }]}>{`${i + 1}.`}</Text>
            <Text style={[styles.body, styles.flex, { color: palette.text }]}>{question.question}</Text>
          </View>
        ))}
      </Card>
    </>
  );
}

/** A card of short points from the research, each with its sources. */
function CitedList({ title, items, result }: { title: string; items: string[]; result: LikelyQuestionsResult }) {
  const palette = usePalette();
  if (!items.length) return null;
  return (
    <Card style={styles.card}>
      <Kicker>{title}</Kicker>
      {items.map((item, i) => (
        <View key={`${i}-${item.slice(0, 24)}`} style={styles.numbered}>
          <View style={[styles.dot, { backgroundColor: palette.tint }]} />
          <Cited text={item} sources={result.sources} style={[styles.body, styles.flex, { color: palette.text }]} />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  heroTitle: {
    color: onHero.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  action: {
    flexGrow: 1,
    flexBasis: 150,
  },
  card: {
    gap: Spacing.three,
  },
  summary: {
    fontSize: 16,
    lineHeight: 23,
  },
  research: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  researchIcon: {
    marginTop: 2,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  flex: {
    flex: 1,
  },
  group: {
    gap: Spacing.three,
  },
  groupTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginTop: Spacing.two,
  },
  numbered: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  number: {
    minWidth: 22,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
  },
  sourceNumber: {
    width: 36,
    alignItems: 'center',
  },
  sourceNumberText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
