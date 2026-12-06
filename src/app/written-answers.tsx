import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet, View } from 'react-native';

import { Note, Picker, Points } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { AnswerActions, AnswerBox, LiveWarnings, TextAction } from '@/components/tools/written-answers-editor';
import { QuestionFields, Step } from '@/components/tools/written-answers-question';
import { DraftDisclaimer, ScoreResultView } from '@/components/tools/written-answers-result';
import { RunSheet } from '@/components/tools/written-answers-run';
import { Button, Card, Group, Hero, Kicker, onHero, Row, Screen, Segmented, SectionHeader, Title } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { countWords, quotaLine, tierNote } from '@/lib/ai-tools';
import { hapticFinished } from '@/lib/haptics';
import { pickCv } from '@/lib/pick-cv';
import type { UploadedFile } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';
import {
  answerScoreTone,
  bankEntryState,
  draftBlocker,
  EMPTY_STATE,
  hasWork,
  limitOf,
  notesPlaceholder,
  quotaUsedUp,
  readWorkingState,
  relativeTime,
  scoreBlocker,
  startingState,
  submissionKey,
  targetOf,
  typeOf,
  WRITTEN_NOTES_MAX_CHARS,
  type Incoming,
  type WorkingState,
} from '@/lib/written-answers';
import {
  draftWrittenAnswer,
  getWrittenAnswers,
  saveWrittenAnswerState,
  scoreWrittenAnswer,
  type BankAnswer,
  type SavedRun,
  type WrittenAnswerDraft,
  type WrittenAnswerScore,
} from '@/lib/written-answers-api';

type Tab = 'score' | 'draft' | 'saved';

const VIEWS = [
  ['score', 'Score'],
  ['draft', 'Draft'],
  ['saved', 'Saved'],
] as const;

function isView(value: unknown): value is Tab {
  return value === 'score' || value === 'draft' || value === 'saved';
}

/** Edits wait this long for the next keystroke before they are saved to the site. */
const AUTOSAVE_DELAY_MS = 1200;

const REPLACE_PROMPT = 'This replaces the answer in the editor. Save that one to your answer bank first if you want to keep it.';

/** Asks before something replaces writing in the editor. */
function confirmReplace(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      'Replace the answer in the editor?',
      REPLACE_PROMPT,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Replace it', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

function shortDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/**
 * Written Answers: the free-text questions on an application form, scored out of 100 against
 * what that kind of question is marked on, or drafted from the student's own CV and notes.
 * Scoring leads, as on the site: employers differ on AI help and none accepts a model's text
 * pasted in. The editor is the site's working state, so an answer started on either carries
 * over, and finished answers go to the answer bank that Autofill types from.
 */
export default function WrittenAnswersScreen() {
  const palette = usePalette();
  const params = useLocalSearchParams<{ view?: string; company?: string; role?: string; bank?: string }>();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getWrittenAnswers);
  const [view, setView] = useState<Tab>(isView(params.view) ? params.view : 'score');
  const [state, setState] = useState<WorkingState>(EMPTY_STATE);
  const [bankId, setBankId] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  /** The working state as the site had it when the screen opened, so an unchanged editor is not saved back. */
  const [serverCopy, setServerCopy] = useState<string | null>(null);
  const [pending, setPending] = useState<Incoming | null>(null);
  const [scoreResult, setScoreResult] = useState<WrittenAnswerScore | null>(null);
  const [scoredKey, setScoredKey] = useState<string | null>(null);
  const [draftResult, setDraftResult] = useState<WrittenAnswerDraft | null>(null);
  const [cvId, setCvId] = useState<string | null>(null);
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [openRun, setOpenRun] = useState<string | null>(null);
  const scoring = useRun();
  const drafting = useRun();
  const picking = useRun();
  const lastSaved = useRef<string | null>(null);
  const unsaved = useRef<WorkingState | null>(null);

  useFocusEffect(hideSplash);

  // The editor starts from the site's working state, or from what a link asked for, once.
  if (data && !restored) {
    const saved = data.state ? readWorkingState(data.state) : null;
    const start = startingState({
      saved,
      bank: data.bank?.answers ?? [],
      link: { bank: params.bank, company: params.company, role: params.role },
    });
    setRestored(true);
    // An empty editor on a first visit is what the site would read back too, so it is not saved.
    setServerCopy(JSON.stringify(saved ?? EMPTY_STATE));
    setState(start.state);
    setBankId(start.bankId);
    setPending(start.pending);
  }

  // Sends the edit the autosave is holding, if there is one.
  const flush = useCallback(() => {
    const next = unsaved.current;
    if (!next) return;
    unsaved.current = null;
    const json = JSON.stringify(next);
    lastSaved.current = json;
    saveWrittenAnswerState(next).catch(() => {
      // Best effort, as on the site: the tool still works without the synced state. The
      // next edit tries again.
      if (lastSaved.current === json) lastSaved.current = '';
    });
  }, []);

  // Saved as they type, only once the stored state has been read back, so an empty form
  // never overwrites what was there before it loaded.
  useEffect(() => {
    if (!restored) return;
    if (lastSaved.current === null) lastSaved.current = serverCopy;
    if (JSON.stringify(state) === lastSaved.current) {
      unsaved.current = null;
      return;
    }
    unsaved.current = state;
    const timer = setTimeout(flush, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [restored, state, serverCopy, flush]);

  // Leaving the screen, or the app, inside the autosave delay would otherwise drop the last edit.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') flush();
    });
    return () => {
      subscription.remove();
      flush();
    };
  }, [flush]);

  const update = (next: Partial<WorkingState>) => {
    // A different question is a different answer in the bank.
    if (next.question !== undefined && next.question !== state.question) setBankId(null);
    setState((previous) => ({ ...previous, ...next }));
  };

  const open = (next: WorkingState, id: string | null) => {
    setState(next);
    setBankId(id);
    setPending(null);
    setScoreResult(null);
    setScoredKey(null);
    setDraftResult(null);
    setView('score');
  };

  /** Whether to open an answer from Saved, asking first when it would replace writing in the editor. */
  async function mayReplaceWith(next: WorkingState): Promise<boolean> {
    const same = next.question === state.question && next.answer === state.answer;
    return same || !hasWork(state) || confirmReplace();
  }

  async function openFromBank(entry: BankAnswer) {
    const next = bankEntryState(state, entry.question, entry.answer);
    if (await mayReplaceWith(next)) open(next, entry.id);
  }

  function onBanked(saved: BankAnswer) {
    setBankId(saved.id);
    void reload();
  }

  async function score() {
    const key = submissionKey(state);
    const result = await scoring.run(() => scoreWrittenAnswer({ ...targetOf(state), answer: state.answer }));
    // A rejected run may still have spent an allowance, so the quota is read again either way.
    void reload();
    if (result) {
      hapticFinished();
      setScoreResult(result);
      setScoredKey(key);
    }
  }

  async function choose() {
    const picked = await picking.run(pickCv);
    if (picked) setFile(picked);
  }

  const chosenCv = file ? null : (cvId ?? data?.cvs[0]?.id ?? null);

  async function draft() {
    const source = file ?? (chosenCv ? { cvRatingId: chosenCv } : null);
    if (!source) return;
    // The draft lands in the same editor as an answer they wrote.
    if (state.answer.trim() && !(await confirmReplace())) return;
    const result = await drafting.run(() => draftWrittenAnswer({ ...targetOf(state), notes: state.notes, ...source }));
    void reload();
    if (result) {
      hapticFinished();
      setDraftResult(result);
      setScoreResult(null);
      setScoredKey(null);
      setBankId(null);
      setState((previous) => ({ ...previous, answer: result.answer }));
    }
  }

  // Asked while the sheet is still up, so the question never races the sheet sliding away.
  async function loadRun(run: SavedRun) {
    const next: WorkingState = {
      ...state,
      company: run.company,
      role: run.role,
      sector: run.sector,
      level: run.level,
      question: run.question,
      questionType: run.questionType,
      limitAmount: run.limit.amount,
      limitUnit: run.limit.unit,
      answer: run.answer,
      notes: '',
    };
    if (!(await mayReplaceWith(next))) return;
    setOpenRun(null);
    open(next, null);
  }

  const limit = limitOf(state);
  const type = typeOf(state);
  const scoreQuota = data?.quota.scores;
  const draftQuota = data?.quota.drafts;
  const unchanged = scoreResult !== null && scoredKey === submissionKey(state);
  const scoreWhy = scoreBlocker(state);
  const draftWhy = draftBlocker(state, !!file || !!chosenCv);
  const banked = (data?.bank?.answers ?? []).filter((entry) => entry.answer.trim().length > 0);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="AI tools" title="Written answers" />
      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/written-answers', title: 'Written answers' }} />

      {data ? (
        <>
          <Hero>
            <Kicker color={onHero.secondary}>Application form questions</Kicker>
            <Text style={styles.heroBody}>
              Score your answers to the questions on an application form, or draft one from your CV. Saved, so they are ready
              the day the form opens.
            </Text>
          </Hero>

          {pending ? (
            <View style={[styles.banner, { backgroundColor: palette.warningSoft }]}>
              <Text accessibilityRole="header" style={[styles.bannerTitle, { color: palette.text }]}>
                You have an unfinished answer in the editor
              </Text>
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                {`${pending.label} would replace it. Save the one you have to your answer bank first if you want to keep it.`}
              </Text>
              <View style={styles.bannerActions}>
                <Button label="Replace it" onPress={() => open(pending.state, pending.bankId)} />
                <Button variant="secondary" label="Keep what I have" onPress={() => setPending(null)} />
              </View>
            </View>
          ) : null}

          <Segmented options={VIEWS} value={view} onChange={setView} />

          {view === 'score' ? (
            <>
              <Step n={1} title="The question">
                <QuestionFields state={state} onChange={update} sectors={data.sectors} levels={data.levels} questions={data.questions} />
              </Step>
              <Step n={2} title="Your answer">
                <AnswerBox
                  label="Your answer"
                  value={state.answer}
                  onChange={(answer) => update({ answer })}
                  limit={limit}
                  placeholder="Paste the answer you have written, or write it here. It saves as you type."
                />
                <AnswerActions question={state.question} answer={state.answer} bankId={bankId} onBanked={onBanked} />
                <LiveWarnings text={state.answer} company={state.company} />
              </Step>
              <View style={styles.run}>
                <Button
                  label={unchanged ? 'Scored. Change it to score again' : 'Score my answer'}
                  icon={unchanged ? undefined : { ios: 'sparkles', android: 'auto_awesome' }}
                  busy={scoring.busy}
                  disabled={!!scoreWhy || unchanged || quotaUsedUp(scoreQuota)}
                  onPress={() => void score()}
                />
                {scoring.busy ? <Note text="Marking it. This takes up to half a minute." /> : null}
                <Note text={scoring.error} tone="error" />
                {!scoring.busy && !unchanged ? <Note text={scoreWhy} /> : null}
                <Note text={quotaLine(scoreQuota, 'score')} />
              </View>
              {scoreResult ? <ScoreResultView result={scoreResult} sectors={data.sectors} levels={data.levels} /> : null}
            </>
          ) : null}

          {view === 'draft' ? (
            <>
              <Step n={1} title="The question">
                <QuestionFields state={state} onChange={update} sectors={data.sectors} levels={data.levels} questions={data.questions} />
              </Step>
              <Step n={2} title="Your CV">
                {data.cvs.length ? (
                  <Picker
                    label="Reuse a CV you have rated"
                    options={data.cvs.map((cv) => ({
                      key: cv.id,
                      label: [cv.targetRole || cv.fileName, shortDate(cv.createdAt)].filter(Boolean).join(' · '),
                    }))}
                    value={chosenCv ?? ''}
                    onChange={(id) => {
                      setCvId(id);
                      setFile(null);
                    }}
                  />
                ) : null}
                <Button
                  variant="secondary"
                  label={file ? file.fileName : data.cvs.length ? 'Or upload a different CV' : 'Upload your CV'}
                  icon={{ ios: 'doc.badge.plus', android: 'upload_file' }}
                  busy={picking.busy}
                  onPress={() => void choose()}
                />
                <Note text={picking.error ?? 'PDF, DOCX or TXT, up to 5 MB.'} tone={picking.error ? 'error' : undefined} />
              </Step>
              <Step n={3} title="Your notes">
                <Field
                  label="Your notes for this answer"
                  multiline
                  minHeight={130}
                  placeholder={notesPlaceholder(type)}
                  value={state.notes}
                  onChangeText={(notes) => update({ notes: notes.slice(0, WRITTEN_NOTES_MAX_CHARS) })}
                  hint="The draft uses only your CV and these notes. What it does not know it leaves as a gap for you to fill, so it never makes up a reason or a result."
                />
              </Step>
              <View style={styles.run}>
                <Button
                  label="Write my draft"
                  icon={{ ios: 'sparkles', android: 'auto_awesome' }}
                  busy={drafting.busy}
                  disabled={!!draftWhy || quotaUsedUp(draftQuota)}
                  onPress={() => void draft()}
                />
                {drafting.busy ? <Note text="Writing your draft. This takes up to half a minute." /> : null}
                <Note text={drafting.error} tone="error" />
                {!drafting.busy ? <Note text={draftWhy} /> : null}
                <Note text={quotaLine(draftQuota, 'draft')} />
              </View>

              {draftResult ? (
                <>
                  <DraftDisclaimer title={data.disclaimer.title} lines={data.disclaimer.lines} />
                  <Note text={tierNote(draftResult.tier)} />
                  <Card style={styles.card}>
                    <AnswerBox label="Your draft" value={state.answer} onChange={(answer) => update({ answer })} limit={limit} />
                    <AnswerActions question={state.question} answer={state.answer} bankId={bankId} onBanked={onBanked} />
                    <TextAction
                      label="Score it once you have rewritten it"
                      icon={{ ios: 'checkmark.seal', android: 'grading' }}
                      onPress={() => setView('score')}
                    />
                    <LiveWarnings text={state.answer} company={state.company} />
                  </Card>
                  <Points title="Fill these in before you use it" points={draftResult.gaps} tone="amber" />
                  {draftResult.usedFromCv.length ? (
                    <>
                      <Points title="What it leaned on" points={draftResult.usedFromCv} />
                      <Note text="If anything here is not true of you, delete it from the answer. Check every claim." />
                    </>
                  ) : null}
                </>
              ) : null}
            </>
          ) : null}

          {view === 'saved' ? (
            <>
              <SectionHeader title="Your answer bank" count={banked.length} />
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                {data.bank
                  ? `Finished answers, ready to paste, and typed into the form for you if you use Autofill. ${banked.length} of ${data.bank.limit}.`
                  : 'Your answer bank couldn’t be loaded. Pull down to try again.'}
              </Text>
              {data.bank && banked.length ? (
                <Group>
                  {banked.map((entry) => (
                    <Row
                      key={entry.id}
                      icon={{ ios: 'tray.full.fill', android: 'inventory_2' }}
                      title={entry.question}
                      subtitle={[`${countWords(entry.answer)} words`, entry.updatedAt ? `saved ${relativeTime(entry.updatedAt)}` : null]
                        .filter(Boolean)
                        .join(' · ')}
                      pill={{ label: 'Score it' }}
                      onPress={() => void openFromBank(entry)}
                    />
                  ))}
                </Group>
              ) : data.bank ? (
                <Note text="Nothing banked yet. Score or draft an answer, then save it here." />
              ) : null}
              <TextAction
                label="Manage in Autofill"
                icon={{ ios: 'arrow.up.right.square', android: 'open_in_new' }}
                onPress={() => openSitePath('/autofill', 'Autofill')}
              />

              <SectionHeader title="Past runs" count={data.runs.length} />
              {data.runs.length ? (
                <Group>
                  {data.runs.map((entry) => (
                    <Row
                      key={entry.id}
                      icon={
                        entry.kind === 'score'
                          ? { ios: 'checkmark.seal.fill', android: 'grading' }
                          : { ios: 'square.and.pencil', android: 'edit_note' }
                      }
                      tone={entry.score != null ? answerScoreTone(entry.score) : 'blue'}
                      title={entry.question}
                      subtitle={[entry.company, `${entry.kind === 'score' ? 'Scored' : 'Drafted'} ${relativeTime(entry.createdAt)}`]
                        .filter(Boolean)
                        .join(' · ')}
                      pill={entry.score != null ? { label: `${entry.score}`, tone: answerScoreTone(entry.score) } : undefined}
                      chevron={entry.score == null}
                      onPress={() => setOpenRun(entry.id)}
                    />
                  ))}
                </Group>
              ) : (
                <Note text="Nothing scored or drafted yet." />
              )}
            </>
          ) : null}

          <SectionHeader title="How an answer is scored" />
          <Card style={styles.card}>
            <Text style={[styles.body, { color: palette.text }]}>
              Employers that publish how they mark (the Civil Service, the NHS, Teach First) score a written answer against set
              criteria, and what the criteria are depends on the question. This tool does the same. A “why this firm” answer is
              marked on research a competitor could not claim and on how it ties to you. A “tell us about a time” answer is
              marked on one example: what you did yourself, which should be most of the answer, and what came of it. A
              commercial awareness answer is marked on getting the facts right, explaining why they matter and holding a view.
            </Text>
            <Text style={[styles.body, { color: palette.text }]}>
              The model gives each of those a mark out of four against written descriptions of each mark, and the score out of
              100 is worked out from fixed weights, so the same answer always gets the same number. The checks at the top (the
              limit, the employer’s name, stock phrases, “I” against “we”) are counted from your answer and not judged by a model
              at all. An answer over the form’s limit cannot score above 55 until it fits.
            </Text>
            <Text style={[styles.body, { color: palette.text }]}>
              Banks, law firms and consultancies do not publish their marking schemes, so the criteria and weights here are this
              tool’s own, built from published careers guidance. It is an AI read, not the employer’s marker, and it cannot check
              whether what you say about a firm or a deal is true.
            </Text>
          </Card>

          <SectionHeader title="Using AI on application answers" />
          <Card style={styles.card}>
            <Text style={[styles.body, { color: palette.text }]}>
              Employers do not agree on this. Some say AI help is fine for planning and checking, some ask you to confirm every
              answer is your own work, and a few rule AI-written answers out. None accepts a model’s text pasted in as it came.
              Read the form’s own rule first; AI rules by employer lists what each one has published.
            </Text>
            <TextAction
              label="AI rules by employer"
              icon={{ ios: 'arrow.up.right.square', android: 'open_in_new' }}
              onPress={() => openSitePath('/ai-rules', 'AI rules by employer')}
            />
            <Text style={[styles.body, { color: palette.text }]}>
              That is why scoring comes first here: you write it, and the tool marks it. A draft is built only from your CV and
              your notes, leaves a gap wherever it would have to make something up, and is there to be rewritten in your own
              words.
            </Text>
          </Card>
          <Text style={[styles.body, { color: palette.textSecondary }]}>Applying with a letter instead? The cover letter tool drafts and scores those.</Text>
          <TextAction label="Cover letter" icon={{ ios: 'envelope', android: 'mail' }} onPress={() => openSitePath('/cover-letter', 'Cover letter')} />

          <RunSheet
            id={openRun}
            sectors={data.sectors}
            levels={data.levels}
            onClose={() => setOpenRun(null)}
            onLoad={(run) => void loadRun(run)}
            onDeleted={() => {
              setOpenRun(null);
              void reload();
            }}
          />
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
  banner: {
    borderRadius: Radius.card,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  bannerActions: {
    gap: Spacing.two,
    paddingTop: Spacing.one,
  },
  card: {
    gap: Spacing.three,
  },
  run: {
    gap: Spacing.two,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
});
