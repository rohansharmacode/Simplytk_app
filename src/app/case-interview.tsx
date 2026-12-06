import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { ToggleRow } from '@/components/community';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { ExhibitTable } from '@/components/tools/case-exhibit';
import {
  BandText,
  Bullets,
  Callout,
  CaseTypeTile,
  DifficultyMeter,
  openCaseLink,
  TextLink,
} from '@/components/tools/case-ui';
import { Button, Card, Hero, HeroStats, Kicker, onHero, Screen, SectionHeader, Title, type Icon } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { useSpeech } from '@/hooks/use-speech';
import {
  averageLine,
  bandName,
  bandTone,
  bestTotal,
  canSend,
  clockLine,
  drillForStage,
  labelFor,
  PIECE_DRILLS,
  shortStyle,
  splitCaseTitle,
  stageAverages,
  weakestStage,
} from '@/lib/case';
import {
  finishCase,
  getCaseInterview,
  startCase,
  submitCaseStage,
  type CaseDebrief,
  type CaseInterviewSetup,
  type CaseStageContent,
  type CaseStageResult,
  type CaseSummary,
} from '@/lib/case-api';
import { hideSplash } from '@/lib/splash';

type Turn = { content: CaseStageContent; answer: string; result: CaseStageResult };

/**
 * The full case interview: pick a case, then clarify, structure, read the exhibit, do the
 * maths, brainstorm and recommend, each answer marked 1 to 5 by the AI interviewer with the
 * model answer after it, and a debrief that names the habit to fix first. Answers are typed
 * or dictated with the keyboard's mic; the interviewer can read its lines aloud.
 */
export default function CaseInterviewScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getCaseInterview);
  const [selected, setSelected] = useState<CaseSummary | null>(null);
  const [opening, setOpening] = useState('');
  const [current, setCurrent] = useState<CaseStageContent | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [answer, setAnswer] = useState('');
  const [debrief, setDebrief] = useState<CaseDebrief | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [readAloud, setReadAloud] = useState(false);
  // Read when an answer comes back, which can be after the toggle has moved.
  const reading = useRef(false);
  const startedAt = useRef(0);
  const { run, busy, error: runError, setError } = useRun();
  const { run: runFinish, busy: finishing, error: finishError } = useRun();
  // The hook stays on; the toggle decides what is read, and turning it off stops the voice.
  const { speak, stop } = useSpeech(true);

  useFocusEffect(hideSplash);

  const stages = data?.stages ?? [];
  const stageInfo = stages.find((s) => s.key === current?.stage);
  const left = Math.ceil(
    useCountdown({
      ms: (stageInfo?.seconds ?? 0) * 1000,
      resetKey: `${selected?.id}:${current?.stage}`,
      active: !!current && !busy,
      stepMs: 1000,
      resume: true,
    }) / 1000,
  );
  const maxTotal = stages.length * 5;

  function say(line: string) {
    if (reading.current) void speak(line);
  }

  /** What the interviewer said last: the reply to the last stage, or the opening, and the ask. */
  function lastLine() {
    const said = turns.length ? turns[turns.length - 1].result.interviewerReply : opening;
    return [said, current?.prompt].filter(Boolean).join(' ');
  }

  function toggleReadAloud(on: boolean) {
    reading.current = on;
    setReadAloud(on);
    if (on) void speak(lastLine());
    else stop();
  }

  async function begin(summary: CaseSummary) {
    setStarting(summary.id);
    const started = await run(() => startCase(summary.id));
    setStarting(null);
    if (!started) return;
    setSelected(summary);
    setOpening(started.opening);
    setCurrent(started.first);
    setTurns([]);
    setAnswer('');
    setDebrief(null);
    startedAt.current = Date.now();
    say(`${started.opening} ${started.first.prompt}`);
  }

  async function finish(caseId: string) {
    const result = await runFinish(() => finishCase(caseId));
    if (!result) return;
    setDebrief(result);
    void reload();
  }

  async function send() {
    if (!selected || !current) return;
    Keyboard.dismiss();
    const content = current;
    const text = answer;
    const result = await run(() =>
      submitCaseStage({
        caseId: selected.id,
        stage: content.stage,
        answer: text,
        seconds: (Date.now() - startedAt.current) / 1000,
      }),
    );
    if (!result) return;
    setTurns((list) => [...list, { content, answer: text, result }]);
    setAnswer('');
    setCurrent(result.next);
    say([result.interviewerReply, result.next?.prompt].filter(Boolean).join(' '));
    if (result.next) startedAt.current = Date.now();
    else void finish(selected.id);
  }

  function reset() {
    stop();
    setSelected(null);
    setCurrent(null);
    setTurns([]);
    setAnswer('');
    setDebrief(null);
    setError(null);
  }

  function leave() {
    if (!current || !turns.length) {
      reset();
      return;
    }
    Alert.alert('Leave this case?', 'The stages you have done so far are not kept.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: reset },
    ]);
  }

  return (
    <Screen refreshing={!selected && refreshing} onRefresh={selected ? undefined : refresh}>
      <Title
        eyebrow="Case prep"
        title="Case Interview"
        subtitle={selected ? undefined : 'A full case in six stages, each marked 1 to 5, with a debrief on what to fix first.'}
      />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/case-interview', title: 'Case Interview' }} />

      {data && !selected ? (
        <Catalogue data={data} starting={starting} disabled={busy} onStart={(summary) => void begin(summary)} error={runError} />
      ) : null}

      {data && selected ? (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={leave}
            hitSlop={8}
            style={({ pressed }) => [styles.back, pressed && { opacity: 0.5 }]}>
            <SymbolView name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }} tintColor={palette.tint} size={13} weight="bold" />
            <Text style={[styles.backLabel, { color: palette.tint }]}>All cases</Text>
          </Pressable>

          <Card style={styles.card}>
            <Kicker>{`${labelFor(data.types, selected.type)} · ${labelFor(data.styles, selected.style)}`}</Kicker>
            <Text accessibilityRole="header" style={[styles.caseTitle, { color: palette.text }]}>
              {selected.title}
            </Text>
            <View style={styles.strip}>
              {stages.map((stage, index) => {
                const turn = turns.find((t) => t.content.stage === stage.key);
                const active = current?.stage === stage.key;
                const color = active ? palette.tint : turn ? palette.text : palette.textSecondary;
                return (
                  <View
                    key={stage.key}
                    accessible
                    accessibilityLabel={`${stage.label}: ${turn ? `${turn.result.band} out of 5` : active ? 'now' : 'to come'}`}
                    style={styles.stripItem}>
                    {turn ? (
                      <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={color} size={12} weight="bold" />
                    ) : (
                      <Text style={[styles.stripText, Tabular, { color }]}>{`${index + 1}.`}</Text>
                    )}
                    <Text numberOfLines={1} style={[styles.stripText, styles.flexShrink, active && styles.strong, { color }]}>
                      {stage.label}
                    </Text>
                    {turn ? <Text style={[styles.stripText, styles.strong, Tabular, { color }]}>{turn.result.band}</Text> : null}
                  </View>
                );
              })}
            </View>
            <ToggleRow
              title="Read the interviewer aloud"
              subtitle="In the phone's own voice. You answer by typing, or with the keyboard's mic."
              value={readAloud}
              onChange={toggleReadAloud}
            />
          </Card>

          <Card style={styles.card}>
            <Kicker>Interviewer</Kicker>
            <Text selectable style={[styles.body, { color: palette.text }]}>
              {opening}
            </Text>
          </Card>

          {turns.map((turn) => (
            <TurnCard
              key={turn.content.stage}
              turn={turn}
              label={stages.find((stage) => stage.key === turn.content.stage)?.label ?? labelFor([], turn.content.stage)}
              bands={data.bands}
            />
          ))}

          {current ? (
            <Card style={styles.card}>
              <View style={styles.stageHead}>
                <Kicker>{stageInfo?.label ?? labelFor([], current.stage)}</Kicker>
                <View
                  accessible
                  accessibilityRole="timer"
                  accessibilityLabel={left > 0 ? `${left} seconds left` : 'Over time'}
                  style={styles.clock}>
                  <SymbolView
                    name={{ ios: 'timer', android: 'timer', web: 'timer' }}
                    tintColor={left > 0 ? palette.textSecondary : palette.danger}
                    size={15}
                  />
                  <Text style={[styles.clockText, Tabular, { color: left > 0 ? palette.textSecondary : palette.danger }]}>
                    {clockLine(left)}
                  </Text>
                </View>
              </View>
              <Text selectable style={[styles.prompt, { color: palette.text }]}>
                {current.prompt}
              </Text>
              {current.exhibit ? <ExhibitTable exhibit={current.exhibit} /> : null}
              {stageInfo ? (
                <Text style={[styles.small, { color: palette.textSecondary }]}>{`Marked for: ${stageInfo.tests}`}</Text>
              ) : null}
              <Field
                label="Your answer"
                multiline
                minHeight={current.stage === 'structure' ? 220 : 140}
                placeholder="Write it as you would say it to the interviewer. Tap the keyboard's mic to speak it."
                value={answer}
                onChangeText={setAnswer}
                hint={answer.trim() && !canSend(answer) ? 'Say a little more: a sentence or two.' : undefined}
              />
              <Button
                label="Send to the interviewer"
                icon={{ ios: 'paperplane.fill', android: 'send' }}
                busy={busy}
                disabled={!canSend(answer)}
                onPress={() => void send()}
              />
              <Note text={busy ? 'The interviewer is thinking…' : null} />
              <Note text={runError} tone="error" />
            </Card>
          ) : null}

          {!current && turns.length > 0 ? (
            <Card style={styles.card}>
              <Kicker>Debrief</Kicker>
              {finishing ? (
                <View style={styles.thinking}>
                  <ActivityIndicator color={palette.textSecondary} />
                  <Text style={[styles.small, { color: palette.textSecondary }]}>Writing the debrief…</Text>
                </View>
              ) : null}
              {finishError && !debrief ? (
                <>
                  <Note text={finishError} tone="error" />
                  <Button variant="secondary" label="Try again" onPress={() => void finish(selected.id)} />
                </>
              ) : null}
              {debrief ? (
                <>
                  <Text
                    accessibilityLabel={`${debrief.total} out of ${maxTotal}`}
                    style={[styles.total, Tabular, { color: palette.text }]}>
                    {debrief.total}
                    <Text style={[styles.outOf, { color: palette.textSecondary }]}>{`/${maxTotal}`}</Text>
                  </Text>
                  <Text style={[styles.body, { color: palette.textSecondary }]}>
                    {averageLine(data.bands, debrief.total, stages.length)}
                  </Text>
                  <Callout lead="Fix this first:" text={debrief.fixFirst} />
                </>
              ) : null}
              <Button label="Another case" icon={{ ios: 'arrow.clockwise', android: 'refresh' }} disabled={finishing} onPress={reset} />
              <TextLink label="Back to Case Prep" onPress={() => router.dismissTo('/case-prep')} />
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

/** The list of cases, the student's averages by stage, and the single-stage drills. */
function Catalogue({
  data,
  starting,
  disabled,
  onStart,
  error,
}: {
  data: CaseInterviewSetup;
  starting: string | null;
  disabled: boolean;
  onStart: (summary: CaseSummary) => void;
  error: string | null;
}) {
  const palette = usePalette();
  const history = data.attempts;
  const keys = data.stages.map((stage) => stage.key);
  const averages = stageAverages(history, keys);
  const weakest = weakestStage(history, keys);
  const drill = drillForStage(weakest);
  const maxTotal = data.stages.length * 5;
  const best = history.reduce((top, attempt) => Math.max(top, attempt.total), 0);

  return (
    <>
      <Hero>
        <Kicker color={onHero.secondary}>Typed, or spoken with the keyboard’s mic</Kicker>
        <Text style={styles.heroBody}>
          Answer each stage as you would say it to the interviewer. The clock is a guide: nothing is cut off, but the
          interviewer sees how long you took.
        </Text>
        <HeroStats
          stats={[
            { value: String(data.cases.length), label: 'Cases' },
            { value: String(history.length), label: 'You have run' },
            { value: best > 0 ? `${best}/${maxTotal}` : '–', label: 'Your best' },
          ]}
        />
      </Hero>

      <SectionHeader title="Pick a case" count={data.cases.length} />
      {data.cases.map((summary) => (
        <CaseCard
          key={summary.id}
          summary={summary}
          data={data}
          best={bestTotal(history, summary.id)}
          maxTotal={maxTotal}
          busy={starting === summary.id}
          disabled={disabled}
          onStart={() => onStart(summary)}
        />
      ))}
      <Note text={error} tone="error" />

      {history.length > 0 ? (
        <>
          <SectionHeader title={`Your averages, ${history.length} ${history.length === 1 ? 'case' : 'cases'}`} />
          <Card style={styles.card}>
            {data.stages.map((stage) => {
              const value = averages[stage.key];
              return (
                <View key={stage.key} style={styles.average}>
                  <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>
                    {stage.label}
                    {stage.key === weakest ? <Text style={[styles.strong, { color: palette.tint }]}> · weakest</Text> : null}
                  </Text>
                  <Text
                    style={[
                      styles.averageValue,
                      Tabular,
                      { color: value === null ? palette.textSecondary : toneColors(palette, bandTone(value)).fg },
                    ]}>
                    {value === null ? '·' : value.toFixed(1)}
                  </Text>
                </View>
              );
            })}
            {drill ? <TextLink label={drill.label} onPress={() => openCaseLink(drill)} /> : null}
            {history[0]?.fixFirst ? (
              <Text style={[styles.body, { color: palette.textSecondary }]}>{`Last debrief: ${history[0].fixFirst}`}</Text>
            ) : null}
          </Card>
        </>
      ) : null}

      <Card style={styles.card}>
        <Text style={[styles.body, { color: palette.text }]}>Short on time? Drill one piece:</Text>
        <View style={styles.pieces}>
          {PIECE_DRILLS.map((link) => (
            <TextLink key={link.path} label={link.label} onPress={() => openCaseLink(link)} />
          ))}
        </View>
      </Card>
    </>
  );
}

/** A case to start: its type, market, difficulty, style, length and the student's best. */
function CaseCard({
  summary,
  data,
  best,
  maxTotal,
  busy,
  disabled,
  onStart,
}: {
  summary: CaseSummary;
  data: CaseInterviewSetup;
  best: number;
  maxTotal: number;
  busy: boolean;
  disabled: boolean;
  onStart: () => void;
}) {
  const palette = usePalette();
  const { name, question } = splitCaseTitle(summary.title);
  const type = labelFor(data.types, summary.type);
  const region = labelFor(data.regions, summary.region);
  const style = shortStyle(labelFor(data.styles, summary.style));
  const label = [
    name,
    question,
    `${type}, ${region}, ${summary.difficulty}`,
    `${style}, ${summary.minutes} minutes`,
    best > 0 ? `Your best ${best} out of ${maxTotal}` : '',
  ]
    .filter(Boolean)
    .join('. ');
  return (
    <Card accessibilityLabel={label} onPress={disabled ? undefined : onStart} style={[styles.card, disabled && !busy && styles.dim]}>
      <View style={styles.caseHead}>
        <CaseTypeTile type={summary.type} label={type} />
        <View style={styles.caseMeta}>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{region}</Text>
          <DifficultyMeter difficulty={summary.difficulty} />
        </View>
      </View>
      <View style={styles.caseText}>
        <Text style={[styles.caseName, { color: palette.text }]}>{name}</Text>
        {question ? <Text style={[styles.body, { color: palette.textSecondary }]}>{question}</Text> : null}
      </View>
      <View style={styles.facts}>
        <Fact icon={{ ios: 'person.2', android: 'group' }} text={style} />
        <Fact icon={{ ios: 'clock', android: 'schedule' }} text={`${summary.minutes} min`} />
        {best > 0 ? <Fact icon={{ ios: 'trophy', android: 'emoji_events' }} text={`${best}/${maxTotal}`} strong /> : null}
        {busy ? <ActivityIndicator color={palette.tint} style={styles.push} /> : null}
      </View>
    </Card>
  );
}

function Fact({ icon, text, strong }: { icon: Icon; text: string; strong?: boolean }) {
  const palette = usePalette();
  const color = strong ? palette.text : palette.textSecondary;
  return (
    <View style={styles.fact}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={13} />
      <Text style={[styles.small, strong && styles.strong, { color }]}>{text}</Text>
    </View>
  );
}

/** A marked stage: the ask, the answer, the band, the feedback, the interviewer's reply and the model answer. */
function TurnCard({ turn, label, bands }: { turn: Turn; label: string; bands: string[] }) {
  const palette = usePalette();
  const { content, result } = turn;
  return (
    <Card style={styles.card}>
      <View style={styles.stageHead}>
        <Kicker>{label}</Kicker>
        <BandText band={result.band} name={bandName(bands, result.band)} size={14} />
      </View>
      <Text style={[styles.body, { color: palette.textSecondary }]}>{content.prompt}</Text>
      {content.exhibit ? <ExhibitTable exhibit={content.exhibit} /> : null}
      <View style={styles.section}>
        <Text style={[styles.heading, { color: palette.text }]}>Your answer</Text>
        <Text selectable style={[styles.body, { color: palette.text }]}>
          {turn.answer}
        </Text>
      </View>
      <Bullets items={result.feedback} />
      {result.interviewerReply ? (
        <View style={[styles.reply, { backgroundColor: palette.raised }]}>
          <Kicker>The interviewer</Kicker>
          <Text selectable style={[styles.body, { color: palette.text }]}>{`“${result.interviewerReply}”`}</Text>
        </View>
      ) : null}
      <View style={styles.section}>
        <Text style={[styles.heading, { color: palette.text }]}>The model answer</Text>
        <Text selectable style={[styles.body, { color: palette.textSecondary }]}>
          {result.modelAnswer}
        </Text>
      </View>
    </Card>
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
  dim: {
    opacity: 0.6,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    minHeight: 32,
  },
  backLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  caseTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  strip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.two,
  },
  stripItem: {
    width: '33.33%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: Spacing.two,
  },
  stripText: {
    fontSize: 13,
    lineHeight: 18,
  },
  flexShrink: {
    flexShrink: 1,
  },
  strong: {
    fontWeight: '700',
  },
  stageHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  clock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  clockText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
  },
  prompt: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '500',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  heading: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
  },
  section: {
    gap: 4,
  },
  reply: {
    borderRadius: Radius.small,
    padding: Spacing.three,
    gap: 4,
  },
  thinking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  total: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '800',
    letterSpacing: -1,
  },
  outOf: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 0,
  },
  average: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  averageValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  flex: {
    flex: 1,
  },
  pieces: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.four,
  },
  caseHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  caseMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  caseText: {
    gap: 2,
  },
  caseName: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.four,
    rowGap: Spacing.one,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  push: {
    marginLeft: 'auto',
  },
});
