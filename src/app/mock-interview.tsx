import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { AccessibilityInfo, Keyboard, StyleSheet, View } from 'react-native';

import { Note, Picker } from '@/components/ai-tool';
import { ToggleRow } from '@/components/community';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text, TextInput } from '@/components/text';
import { FeedbackView } from '@/components/tools/answer-card';
import { ClockBar, DeliveryCard, MockHistory, MockSummaryView } from '@/components/tools/mock-interview-parts';
import { Button, Card, Group, Hero, HeroStats, Kicker, onHero, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { countWords, formatClock } from '@/lib/ai-tools';
import {
  analyseDelivery,
  blankRound,
  capFor,
  isMarked,
  MAX_OWN_QUESTIONS,
  MAX_OWN_TEXT_LENGTH,
  MIN_ANSWER_WORDS,
  MOCK_QUESTIONS_PER_SET,
  ownQuestionSet,
  parseOwnQuestions,
  pickBankQuestions,
  secondsLeft,
  secondsUsed,
  sourceLine,
  timingFor,
  withMark,
  withUnmarked,
  type MockPart,
} from '@/lib/mock-interview';
import {
  followUp,
  getInterviewPrep,
  getMockInterviews,
  prepQuestions,
  saveMockInterview,
  scoreAnswer,
  type AnswerFeedback,
  type MockRound,
  type PrepQuestion,
} from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

type Stage = 'setup' | 'prep' | 'answer' | 'review' | 'done';
type Live = { index: number; part: MockPart; prompt: string };
type Clock = { startedAt: number; deadline: number };
type SaveState = 'saving' | 'saved' | 'not_kept' | 'failed' | null;

/** The site caps the firm's name at this many characters. */
const FIRM_MAX = 80;

async function loadSetup() {
  const [prep, history] = await Promise.all([getInterviewPrep(), getMockInterviews()]);
  return { prep, history };
}

/**
 * HireVue Prep: the recorded round, rehearsed as simplytk.com/mock-interview runs it. A
 * question, a countdown to think, a hard cap to answer, one adaptive follow-up, then a mark
 * out of 10 with pace and filler feedback. The site records on camera; here the answer is
 * typed or dictated with the keyboard's mic against the same clock.
 */
export default function MockInterviewScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(loadSetup);
  // simplytk.com/mock-interview?extended=true opens with extended time on, as on the site.
  const params = useLocalSearchParams<{ extended?: string }>();
  const [company, setCompany] = useState('');
  const [programme, setProgramme] = useState('spring_week');
  const [sector, setSector] = useState('investment_banking');
  const [extended, setExtended] = useState(params.extended === 'true');
  // Questions the student brought, one per line: what a friend was asked, what the
  // recruiter's email said to expect. They replace the generated set.
  const [ownText, setOwnText] = useState('');
  const own = useMemo(() => parseOwnQuestions(ownText), [ownText]);

  const [stage, setStage] = useState<Stage>('setup');
  useLeaveGuard(stage === 'prep' || stage === 'answer' || stage === 'review');
  const [questions, setQuestions] = useState<PrepQuestion[]>([]);
  const [rounds, setRounds] = useState<MockRound[]>([]);
  const [live, setLive] = useState<Live | null>(null);
  const [answer, setAnswer] = useState('');
  const [clock, setClock] = useState<Clock | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [used, setUsed] = useState(0);
  const [marked, setMarked] = useState<AnswerFeedback | null>(null);
  const [save, setSave] = useState<SaveState>(null);
  // The set's settings as it started, so it is marked and saved as it was run.
  const [run, setRun] = useState({ company: '', sector: '', programme: '', extended: false });

  const generate = useRun();
  const mark = useRun();
  const probe = useRun();

  useFocusEffect(hideSplash);

  const timing = timingFor(run.extended);
  const firm = run.company || 'the firm';
  const bank = data?.prep.bank[sector] ?? [];
  const setTiming = timingFor(extended);
  const canStart = own.length > 0 || company.trim().length >= 2 || bank.length > 0;
  const setSize = own.length || (company.trim().length >= 2 ? MOCK_QUESTIONS_PER_SET : Math.min(MOCK_QUESTIONS_PER_SET, bank.length));

  function beginPrep(index: number, part: MockPart, prompt: string, extendedTime: boolean) {
    const at = Date.now();
    setLive({ index, part, prompt });
    setAnswer('');
    setMarked(null);
    setUsed(0);
    setNow(at);
    setClock({ startedAt: at, deadline: at + timingFor(extendedTime).prepSeconds * 1000 });
    setStage('prep');
  }

  function beginAnswer(automatic: boolean) {
    if (!live) return;
    const at = Date.now();
    setNow(at);
    setClock({ startedAt: at, deadline: at + capFor(timing, live.part) * 1000 });
    setStage('answer');
    if (automatic) AccessibilityInfo.announceForAccessibility('Time to answer. The clock is running.');
  }

  function finishAnswer(automatic: boolean) {
    if (!live || !clock) return;
    Keyboard.dismiss();
    setUsed(secondsUsed(clock.startedAt, Date.now(), capFor(timing, live.part)));
    setClock(null);
    setStage('review');
    if (automatic) AccessibilityInfo.announceForAccessibility('Time’s up.');
  }

  // When a clock runs out, thinking time becomes the answer and the answer is cut off.
  const timeUp = useEffectEvent(() => {
    if (stage === 'prep') beginAnswer(true);
    else if (stage === 'answer') finishAnswer(true);
  });

  useEffect(() => {
    if (!clock) return;
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (at >= clock.deadline) {
        clearInterval(timer);
        timeUp();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [clock]);

  async function start() {
    const name = company.trim();
    const set = await generate.run(async () => {
      if (own.length) return ownQuestionSet(own);
      if (name.length >= 2) return (await prepQuestions(name, programme, sector)).slice(0, MOCK_QUESTIONS_PER_SET);
      return pickBankQuestions(bank);
    });
    if (!set) return;
    if (!set.length) {
      generate.setError('No questions came back. Try again, or add your own.');
      return;
    }
    setRun({ company: name, sector, programme, extended });
    setQuestions(set);
    setRounds(set.map(blankRound));
    setSave(null);
    beginPrep(0, 'question', set[0].question, extended);
  }

  const cap = live ? capFor(timing, live.part) : 0;
  const delivery = useMemo(() => analyseDelivery(answer, used, cap), [answer, used, cap]);
  const current = live ? rounds[live.index] : undefined;
  const scored = !!live && isMarked(current, live.part);
  const words = countWords(answer);

  async function score() {
    if (!live) return;
    const transcript = answer.trim();
    const feedback = await mark.run(() => scoreAnswer(firm, live.prompt, transcript));
    if (!feedback) return;
    setMarked(feedback);
    setRounds((list) =>
      withMark(list, live.index, live.part, { prompt: live.prompt, transcript, seconds: used, delivery }, feedback),
    );
  }

  async function takeFollowUp() {
    if (!live) return;
    const next = await probe.run(() => followUp(firm, live.prompt, answer.trim()));
    if (next) beginPrep(live.index, 'follow_up', next.question, run.extended);
  }

  async function persist(set: MockRound[]) {
    setSave('saving');
    try {
      const result = await saveMockInterview({ ...run, rounds: set });
      setSave(result.saved ? 'saved' : 'not_kept');
      if (result.saved) void reload();
    } catch {
      setSave('failed');
    }
  }

  function advance() {
    if (!live) return;
    const kept = scored
      ? rounds
      : withUnmarked(rounds, live.index, live.part, { prompt: live.prompt, transcript: answer.trim(), seconds: used, delivery });
    setRounds(kept);
    mark.setError(null);
    probe.setError(null);
    const next = live.index + 1;
    if (next >= questions.length) {
      setLive(null);
      setStage('done');
      void persist(kept);
      return;
    }
    beginPrep(next, 'question', questions[next].question, run.extended);
  }

  function reset() {
    setStage('setup');
    setLive(null);
    setClock(null);
    setQuestions([]);
    setRounds([]);
    setSave(null);
    generate.setError(null);
  }

  const left = clock ? secondsLeft(clock.deadline, now) : 0;
  const place = live
    ? `Question ${live.index + 1} of ${questions.length}${live.part === 'follow_up' ? ' · follow-up' : ''}`
    : '';

  return (
    <Screen refreshing={stage === 'setup' && refreshing} onRefresh={stage === 'setup' ? refresh : undefined}>
      <Title eyebrow="AI tool" title="HireVue Prep" subtitle="A timed round, marked on pace, length and fillers." />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/mock-interview', title: 'HireVue Prep' }} />

      {data && stage === 'setup' ? (
        <>
          <Hero>
            <Kicker color={onHero.secondary}>A timed round, rehearsed</Kicker>
            <Text style={styles.heroBody}>
              A countdown to think, a hard cap to answer, one follow-up, then a mark out of 10. Type, or tap the
              keyboard’s mic and speak.
            </Text>
            <HeroStats
              stats={[
                { value: String(setSize), label: own.length ? 'Yours' : 'Questions' },
                { value: `${setTiming.prepSeconds}s`, label: 'Think' },
                { value: formatClock(setTiming.answerSeconds), label: 'Answer' },
                { value: formatClock(setTiming.followUpSeconds), label: 'Follow-up' },
              ]}
            />
          </Hero>

          <Card style={styles.card}>
            <Kicker>1 · Target</Kicker>
            <Field
              label="Firm (optional)"
              placeholder="e.g. KPMG"
              value={company}
              onChangeText={(text) => setCompany(text.slice(0, FIRM_MAX))}
            />
            <Picker label="Programme" options={data.prep.programmes} value={programme} onChange={setProgramme} />
            <Picker label="Sector" options={data.prep.sectors} value={sector} onChange={setSector} />
          </Card>

          <Card style={styles.card}>
            <Kicker>2 · Questions (optional)</Kicker>
            <Field
              label="Your own questions"
              multiline
              minHeight={96}
              placeholder={'Why KPMG?\nA time you persuaded someone'}
              value={ownText}
              onChangeText={(text) => setOwnText(text.slice(0, MAX_OWN_TEXT_LENGTH))}
              hint={
                own.length
                  ? `${own.length} of up to ${MAX_OWN_QUESTIONS} read. They replace the written set.`
                  : `One per line, up to ${MAX_OWN_QUESTIONS}. Blank and we write them.`
              }
            />
          </Card>

          <Card>
            <ToggleRow title="Extended time" subtitle="1.5x to think and answer" value={extended} onChange={setExtended} />
          </Card>

          <Note
            text={
              canStart
                ? `${sourceLine(own.length, company)}. No retake. Live AI help disqualifies at most firms.`
                : 'This sector has no question bank yet. Name a firm or add your own questions.'
            }
          />
          <Button
            label="Start the interview"
            icon={{ ios: 'play.fill', android: 'play_arrow' }}
            busy={generate.busy}
            disabled={!canStart}
            onPress={() => void start()}
          />
          <Note text={generate.error} tone="error" />

          {data.history.sessions.length ? (
            <>
              <SectionHeader title="Your past interviews" count={data.history.sessions.length} />
              <MockHistory sessions={data.history.sessions} />
            </>
          ) : null}
        </>
      ) : null}

      {stage === 'prep' && live ? (
        <>
          <ClockBar label={place} left={left} total={timing.prepSeconds} urgent={false} />
          <Card style={styles.card}>
            <Kicker>Think</Kicker>
            <Text accessibilityRole="header" style={[styles.prompt, { color: palette.text }]}>
              {live.prompt}
            </Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              The answer clock starts when this one runs out. There is no retake.
            </Text>
            <Button label="Answer now" icon={{ ios: 'mic.fill', android: 'mic' }} onPress={() => beginAnswer(false)} />
          </Card>
        </>
      ) : null}

      {stage === 'answer' && live ? (
        <>
          <ClockBar label={place} left={left} total={cap} urgent={left <= 15} />
          <Card style={styles.card}>
            <Text accessibilityRole="header" style={[styles.prompt, { color: palette.text }]}>
              {live.prompt}
            </Text>
            <TextInput
              accessibilityLabel="Your answer"
              autoFocus
              multiline
              placeholder="Answer here as you would say it out loud. Tap the keyboard’s mic to speak it."
              placeholderTextColor={palette.faint}
              value={answer}
              onChangeText={setAnswer}
              style={[styles.answer, { color: palette.text, backgroundColor: palette.raised }]}
            />
            <Button label="Finish answer" icon={{ ios: 'stop.fill', android: 'stop' }} onPress={() => finishAnswer(false)} />
          </Card>
        </>
      ) : null}

      {stage === 'review' && live ? (
        <>
          <View style={styles.reviewHead}>
            <Kicker>{`Question ${live.index + 1}${live.part === 'follow_up' ? ' · follow-up' : ''}`}</Kicker>
            <Text style={[styles.body, Tabular, { color: palette.textSecondary }]}>{`${formatClock(used)} used`}</Text>
          </View>
          <Card style={styles.card}>
            <Text accessibilityRole="header" style={[styles.prompt, { color: palette.text }]}>
              {live.prompt}
            </Text>
            <Field
              label="Your answer"
              multiline
              minHeight={140}
              placeholder="Nothing came through. Type what you said, or move on."
              value={answer}
              onChangeText={setAnswer}
              hint={scored ? undefined : 'Fix anything the dictation misheard before scoring: the mark is on the words.'}
            />
          </Card>

          {delivery.words > 0 ? <DeliveryCard delivery={delivery} /> : null}

          {scored && marked ? (
            <FeedbackView feedback={marked} showImproved={false} />
          ) : !scored ? (
            <>
              <Button
                label="Score this answer"
                icon={{ ios: 'sparkles', android: 'auto_awesome' }}
                busy={mark.busy}
                disabled={words < MIN_ANSWER_WORDS}
                onPress={() => void score()}
              />
              {words < MIN_ANSWER_WORDS ? <Note text={`At least ${MIN_ANSWER_WORDS} words to mark.`} /> : null}
              <Button variant="secondary" label="Skip marking" disabled={mark.busy} onPress={advance} />
            </>
          ) : null}
          <Note text={mark.error} tone="error" />
          {probe.busy ? <Note text="Interviewer is thinking…" /> : null}
          <Note text={probe.error} tone="error" />

          {scored ? (
            <>
              {live.part === 'question' && !current?.followUp ? (
                <Button
                  variant="secondary"
                  label="Take the follow-up"
                  icon={{ ios: 'arrow.turn.down.right', android: 'subdirectory_arrow_right' }}
                  busy={probe.busy}
                  onPress={() => void takeFollowUp()}
                />
              ) : null}
              <Button
                label={live.index + 1 >= questions.length ? 'See the summary' : 'Next question'}
                icon={{ ios: 'arrow.right', android: 'arrow_forward' }}
                disabled={probe.busy}
                onPress={advance}
              />
            </>
          ) : null}
        </>
      ) : null}

      {stage === 'done' ? (
        <>
          <MockSummaryView rounds={rounds} company={run.company} extended={run.extended} />
          {save === 'saving' ? <Note text="Saving this interview to your history…" /> : null}
          {save === 'saved' ? <Note text="Saved to your history." /> : null}
          {save === 'not_kept' ? <Note text="This interview is gone when you leave this screen. Note what you want to change." /> : null}
          {save === 'failed' ? (
            <>
              <Note text="This interview couldn’t be saved." tone="error" />
              <Button variant="secondary" label="Try saving again" onPress={() => void persist(rounds)} />
            </>
          ) : null}

          <Text style={[styles.body, { color: palette.textSecondary }]}>
            Rehearse here, then answer alone in the real thing. For the written half of the interview, the Firm Prep bank
            has the fit and behavioural questions.
          </Text>
          <Group>
            <Row
              icon={{ ios: 'checkmark.shield.fill', android: 'verified_user' }}
              title="What each firm allows"
              chevron
              onPress={() => openSitePath('/ai-rules', 'What each firm allows')}
            />
            <Row
              icon={{ ios: 'building.columns.fill', android: 'account_balance' }}
              title="Firm Prep"
              chevron
              onPress={() => openSitePath('/interview-prep', 'Firm Prep')}
            />
          </Group>
          <Button label="Run another set" icon={{ ios: 'arrow.clockwise', android: 'refresh' }} onPress={reset} />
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
  prompt: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  answer: {
    minHeight: 180,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  reviewHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
