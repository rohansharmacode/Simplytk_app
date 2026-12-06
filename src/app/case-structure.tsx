import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, View } from 'react-native';

import { Note, ScoreBadge } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import {
  BandText,
  Bullets,
  Callout,
  CaseTypeTile,
  openCaseLink,
  Steps,
  TextLink,
} from '@/components/tools/case-ui';
import { Button, Card, Chip, Kicker, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import {
  ANY,
  canMark,
  clockLine,
  CONSULTING_COURSE,
  drawPrompt,
  filterPrompts,
  labelFor,
  MIN_STRUCTURE_CHARS,
  optionsWithPrompts,
  promptCount,
  STRUCTURE_PLACEHOLDER,
} from '@/lib/case';
import { getCaseStructure, markStructure, type StructureFeedback, type StructurePrompt } from '@/lib/case-api';
import { hideSplash } from '@/lib/splash';

type Phase = 'pick' | 'writing' | 'marked';

/**
 * The structuring drill: draw a case prompt, lay out the structure in two minutes, and have
 * it marked as an MBB interviewer would, for being tailored, MECE, prioritised and
 * hypothesis-led, never against one stored answer. Two valid ways in come back afterwards.
 */
export default function CaseStructureScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh } = useLoad(getCaseStructure);
  const [type, setType] = useState<string>(ANY);
  const [region, setRegion] = useState<string>(ANY);
  const [prompt, setPrompt] = useState<StructurePrompt | null>(null);
  const [phase, setPhase] = useState<Phase>('pick');
  const [structure, setStructure] = useState('');
  const [clarified, setClarified] = useState(false);
  const [feedback, setFeedback] = useState<StructureFeedback | null>(null);
  // Prompts done this visit, so a draw prefers a fresh one, as on the site.
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set());
  const [draws, setDraws] = useState(0);
  const startedAt = useRef(0);
  const took = useRef(0);
  const { run, busy, error: runError, setError } = useRun();

  useFocusEffect(hideSplash);

  const prompts = useMemo(() => data?.prompts ?? [], [data]);
  const types = useMemo(() => optionsWithPrompts(data?.types ?? [], prompts, 'type'), [data, prompts]);
  const regions = useMemo(() => optionsWithPrompts(data?.regions ?? [], prompts, 'region'), [data, prompts]);
  const pool = useMemo(() => filterPrompts(prompts, type, region), [prompts, type, region]);
  const seconds = data?.seconds ?? 120;
  const left = Math.ceil(
    useCountdown({ ms: seconds * 1000, resetKey: `${prompt?.id}:${draws}`, active: phase === 'writing', stepMs: 1000, resume: true }) / 1000,
  );

  function draw() {
    const next = drawPrompt(pool, done);
    if (!next) return;
    setPrompt(next);
    setStructure('');
    setClarified(false);
    setFeedback(null);
    setError(null);
    setDraws((n) => n + 1);
    startedAt.current = Date.now();
    setPhase('writing');
  }

  async function mark() {
    if (!prompt) return;
    const result = await run(() => markStructure({ promptId: prompt.id, structure, seconds: took.current }));
    if (result) setFeedback(result);
  }

  function submit() {
    if (!prompt) return;
    Keyboard.dismiss();
    took.current = (Date.now() - startedAt.current) / 1000;
    setDone((set) => new Set(set).add(prompt.id));
    setPhase('marked');
    void mark();
  }

  const typeLabel = prompt ? labelFor(data?.types ?? [], prompt.type) : '';
  const regionLabel = prompt ? labelFor(data?.regions ?? [], prompt.region) : '';
  const minutes = Math.round(seconds / 60);

  return (
    <Screen refreshing={phase === 'pick' && refreshing} onRefresh={phase === 'pick' ? refresh : undefined}>
      <Title eyebrow="Case prep" title="Case Structure" />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/case-structure', title: 'Case Structure' }} />

      {data && phase === 'pick' ? (
        <>
          <Card style={styles.card}>
            <Steps
              steps={[
                { icon: { ios: 'shuffle', android: 'shuffle' }, text: 'Draw a case prompt' },
                {
                  icon: { ios: 'list.bullet.indent', android: 'account_tree' },
                  text: `Structure it in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`,
                },
                { icon: { ios: 'checkmark.seal', android: 'verified' }, text: 'Get it marked like an MBB interviewer' },
              ]}
            />
          </Card>

          <Card style={styles.card}>
            <Kicker>Case type</Kicker>
            <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Case type">
              <Chip label="Any type" selected={type === ANY} onPress={() => setType(ANY)} />
              {types.map((option) => (
                <Chip key={option.key} label={option.label} selected={type === option.key} onPress={() => setType(option.key)} />
              ))}
            </View>
            <Kicker>Market</Kicker>
            <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Market">
              <Chip label="Any market" selected={region === ANY} onPress={() => setRegion(ANY)} />
              {regions.map((option) => (
                <Chip key={option.key} label={option.label} selected={region === option.key} onPress={() => setRegion(option.key)} />
              ))}
            </View>
            <Button
              label="Draw a prompt"
              icon={{ ios: 'shuffle', android: 'shuffle' }}
              disabled={pool.length === 0}
              onPress={draw}
            />
            <Note text={pool.length ? `${promptCount(pool.length)} available` : 'No prompts for this type in this market. Try another.'} />
          </Card>
        </>
      ) : null}

      {data && prompt && phase !== 'pick' ? (
        <Card style={styles.card}>
          <View style={styles.head}>
            <CaseTypeTile type={prompt.type} label={typeLabel} size={34} />
            <View style={styles.fill}>
              <Kicker>{`${typeLabel} · ${regionLabel}`}</Kicker>
            </View>
            {phase === 'writing' ? (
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
            ) : null}
          </View>
          <Text selectable style={[styles.prompt, { color: palette.text }]}>
            {prompt.prompt}
          </Text>

          {phase === 'writing' ? (
            <>
              {clarified ? (
                <View style={[styles.inset, { backgroundColor: palette.raised }]}>
                  <Kicker>The usual clarifying questions</Kicker>
                  <Bullets items={prompt.clarifications} muted />
                </View>
              ) : (
                <TextLink label="Ask the usual clarifying questions" onPress={() => setClarified(true)} />
              )}
              <Field
                label="Your structure"
                multiline
                minHeight={240}
                placeholder={STRUCTURE_PLACEHOLDER}
                value={structure}
                onChangeText={setStructure}
                hint={
                  structure.trim() && !canMark(structure)
                    ? `The buckets and a line on each: at least ${MIN_STRUCTURE_CHARS} characters.`
                    : 'Type it, or tap the keyboard’s mic and talk it through.'
                }
              />
              <Button
                label="Mark my structure"
                icon={{ ios: 'checkmark.seal', android: 'verified' }}
                disabled={!canMark(structure)}
                onPress={submit}
              />
              <Button variant="secondary" label="Different prompt" onPress={() => setPhase('pick')} />
            </>
          ) : null}

          {phase === 'marked' ? (
            <>
              <View style={styles.section}>
                <Text style={[styles.heading, { color: palette.text }]}>Your structure</Text>
                <Text selectable style={[styles.body, { color: palette.textSecondary }]}>
                  {structure}
                </Text>
              </View>

              {busy ? (
                <View style={styles.thinking}>
                  <ActivityIndicator color={palette.textSecondary} />
                  <Text style={[styles.small, { color: palette.textSecondary }]}>The interviewer is reading it…</Text>
                </View>
              ) : null}

              {runError && !feedback ? (
                <>
                  <Note text={runError} tone="error" />
                  <Button label="Try again" onPress={() => void mark()} />
                  <Button variant="secondary" label="Edit my structure" onPress={() => setPhase('writing')} />
                </>
              ) : null}

              {feedback ? <Marking feedback={feedback} scores={data.scores} /> : null}

              {feedback ? (
                <>
                  <Button label="Next prompt" icon={{ ios: 'shuffle', android: 'shuffle' }} onPress={draw} />
                  <TextLink label="Run a full case" onPress={() => openCaseLink({ label: 'Case Interview', path: '/case-interview' })} />
                </>
              ) : null}
            </>
          ) : null}
        </Card>
      ) : null}

      {data && phase === 'marked' && feedback ? (
        <Card style={styles.card}>
          <Kicker>Two valid ways in (not the answer)</Kicker>
          {feedback.models.map((model) => (
            <View key={model.name} style={[styles.inset, { backgroundColor: palette.raised }]}>
              <Text style={[styles.heading, { color: palette.text }]}>{model.name}</Text>
              {model.buckets.map((bucket, index) => (
                <View key={`${index}-${bucket.slice(0, 24)}`} style={styles.bucket}>
                  <Text style={[styles.body, styles.number, Tabular, { color: palette.textSecondary }]}>{`${index + 1}.`}</Text>
                  <Text style={[styles.body, styles.fill, { color: palette.textSecondary }]}>{bucket}</Text>
                </View>
              ))}
            </View>
          ))}
        </Card>
      ) : null}

      {data ? <TextLink label="Learn the method in the consulting course" onPress={() => openCaseLink(CONSULTING_COURSE)} /> : null}
    </Screen>
  );
}

/** The interviewer's marks: the band overall, the four things marked, what to change, and the habit to fix first. */
function Marking({ feedback, scores }: { feedback: StructureFeedback; scores: { key: keyof StructureFeedback['scores']; label: string }[] }) {
  const palette = usePalette();
  return (
    <View style={styles.marking}>
      <View style={styles.overall}>
        <ScoreBadge score={feedback.band} outOf={5} />
        <Text style={[styles.body, { color: palette.textSecondary }]}>overall</Text>
      </View>
      <View style={styles.scores}>
        {scores.map((score) => (
          <View key={score.key} style={[styles.score, { backgroundColor: palette.raised }]}>
            <Text style={[styles.body, styles.fill, { color: palette.text }]}>{score.label}</Text>
            <BandText band={feedback.scores[score.key]} />
          </View>
        ))}
      </View>
      <Bullets items={feedback.feedback} />
      {feedback.fixFirst ? <Callout lead="Fix this first:" text={feedback.fixFirst} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  fill: {
    flex: 1,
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
  inset: {
    borderRadius: Radius.small,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  section: {
    gap: 4,
  },
  heading: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  thinking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  marking: {
    gap: Spacing.three,
  },
  overall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  scores: {
    gap: Spacing.two,
  },
  score: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  bucket: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  number: {
    minWidth: 18,
  },
});
