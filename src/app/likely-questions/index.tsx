import { router, useFocusEffect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, StyleSheet } from 'react-native';

import { Note, Picker } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { DocumentsCard } from '@/components/tools/likely-questions-documents';
import { HowItWorks, RunProgress, SavedLists } from '@/components/tools/likely-questions-parts';
import { Button, Card, Hero, Kicker, onHero, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { quotaLine } from '@/lib/ai-tools';
import {
  documentLabel,
  INTERVIEW_KIND_OPTIONS,
  INTERVIEW_KINDS,
  interviewSubject,
  LQ_NOTES_MAX,
  LQ_ORGANISATION_MAX,
  LQ_ROLE_MAX,
  newSavedList,
  quotaUsedUp,
  roleReady,
  runSteps,
  SUGGESTED_DOCUMENTS,
  withDocument,
  type HeldDocument,
} from '@/lib/likely-questions';
import {
  deleteLikelyList,
  forgetList,
  getLikelyQuestions,
  keepList,
  pickDocument,
  predictLikelyQuestions,
  readDocument,
  RunLost,
  type DocumentKind,
  type InterviewKind,
  type SavedLikelyQuestions,
} from '@/lib/likely-questions-api';
import { hideSplash } from '@/lib/splash';

function openList(id: string) {
  router.push({ pathname: '/likely-questions/[id]', params: { id } });
}

/**
 * Likely Questions: say what the interview is for and add what you applied with; the site
 * searches the web for what that interview asks and writes the questions you're most likely
 * to face, with sources and how to answer each. Each list opens on its own screen and is kept
 * on the account.
 */
export default function LikelyQuestionsScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload, setData } = useLoad(getLikelyQuestions);
  const [kind, setKind] = useState<InterviewKind>('job');
  const [organisation, setOrganisation] = useState('');
  const [role, setRole] = useState('');
  const [notes, setNotes] = useState('');
  const [documents, setDocuments] = useState<HeldDocument[]>([]);
  const [docKind, setDocKind] = useState<DocumentKind>(SUGGESTED_DOCUMENTS.job);
  const [docError, setDocError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  /** What the running list is for, as it was sent. */
  const [runSubject, setRunSubject] = useState('');
  const [runError, setRunError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const reading = useRun();
  const mounted = useRef(true);
  /** Set from the tap that starts a run until it ends, so a double tap can't start two. */
  const inFlight = useRef(false);
  const documentCount = useRef(0);

  useFocusEffect(hideSplash);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // The run's steps move on with the clock, as on the site.
  useEffect(() => {
    if (!running) return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const def = INTERVIEW_KINDS[kind];
  const ready = roleReady(role);
  const usedUp = data ? quotaUsedUp(data.quota) : false;
  const progress = runSteps(data?.research ?? true, runSubject, seconds);
  const stepLabel = running ? progress.steps[progress.current] : null;

  // VoiceOver hears each step as the run reaches it (TalkBack follows the live region).
  useEffect(() => {
    if (stepLabel) AccessibilityInfo.announceForAccessibility(stepLabel);
  }, [stepLabel]);

  function chooseKind(next: InterviewKind) {
    setKind(next);
    if (!documents.length) setDocKind(SUGGESTED_DOCUMENTS[next]);
  }

  function addDocument(document: Omit<HeldDocument, 'id'>) {
    documentCount.current += 1;
    const id = `doc-${documentCount.current}`;
    setDocuments((current) => withDocument(current, document, id));
  }

  function showDocError(message: string | null) {
    setDocError(message);
    reading.setError(null);
  }

  async function upload() {
    const kindNow = docKind;
    setDocError(null);
    const read = await reading.run(async () => {
      const file = await pickDocument(documentLabel(kindNow));
      return file ? readDocument(kindNow, file) : null;
    });
    if (read) addDocument({ kind: kindNow, name: read.name, text: read.text, words: read.words });
  }

  async function find() {
    if (inFlight.current || !data || !ready) return;
    inFlight.current = true;
    const startedAt = Date.now();
    const before = data.saved.map((saved) => saved.id);
    const jobDescription = documents.find((document) => document.kind === 'job_description')?.text ?? '';
    const request = {
      kind,
      organisation: organisation.trim(),
      role: role.trim(),
      notes: notes.trim(),
      documents: documents.map((document) => ({ kind: document.kind, name: document.name, text: document.text })),
    };
    setRunError(null);
    setSeconds(0);
    setRunSubject(interviewSubject(request.role, request.organisation));
    setRunning(true);
    // Promise chains, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const result = await predictLikelyQuestions(request);
      const key = keepList(result, jobDescription);
      void reload();
      if (mounted.current) openList(key);
    })()
      .catch(async (failure: unknown) => {
        let message = failure instanceof Error ? failure.message : String(failure);
        if (failure instanceof RunLost) {
          // The list may have been written and saved all the same: look for it.
          const state = await getLikelyQuestions().catch(() => null);
          if (state) setData(state);
          const found = state ? newSavedList(before, state.saved, startedAt) : null;
          if (found) {
            if (mounted.current) openList(found.id);
            return;
          }
          message = `${message} If it was written, it shows under Your saved lists in a minute: pull down to check.`;
        }
        setRunError(message);
      })
      .finally(() => {
        inFlight.current = false;
        setRunning(false);
      });
  }

  async function remove(saved: SavedLikelyQuestions) {
    setDeleting(saved.id);
    setListError(null);
    await (async () => {
      await deleteLikelyList(saved.id);
      forgetList(saved.id);
      setData((current) => (current ? { ...current, saved: current.saved.filter((item) => item.id !== saved.id) } : current));
      void reload();
    })()
      .catch((failure: unknown) => {
        setListError(failure instanceof Error ? failure.message : String(failure));
      })
      .finally(() => setDeleting(null));
  }

  function confirmRemove(saved: SavedLikelyQuestions) {
    Alert.alert(`Delete “${saved.title}”?`, 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void remove(saved) },
    ]);
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Interview prep" title="Likely questions" />

      <LoadState
        loaded={!!data}
        error={error}
        missing={missing}
        retry={refresh}
        web={{ path: '/likely-questions', title: 'Likely questions' }}
      />

      {data ? (
        <>
          <Hero>
            <Kicker color={onHero.secondary}>From what you sent and the web</Kicker>
            <Text style={styles.heroBody}>
              Say what the interview is for and add what you applied with. It searches the web for what this interview
              asks, then writes the questions you are most likely to face, with the sources and how to answer each.
            </Text>
          </Hero>

          <Card style={styles.card}>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              What is the interview?
            </Text>
            <Picker label="Kind of interview" options={INTERVIEW_KIND_OPTIONS} value={kind} onChange={chooseKind} />
            <Field
              label={def.organisation}
              placeholder={`e.g. ${def.organisationExample}`}
              value={organisation}
              onChangeText={(text) => setOrganisation(text.slice(0, LQ_ORGANISATION_MAX))}
            />
            <Field
              label="Role, course or round"
              placeholder={`e.g. ${def.roleExample}`}
              multiline
              minHeight={72}
              value={role}
              onChangeText={(text) => setRole(text.slice(0, LQ_ROLE_MAX))}
            />
            <Field
              label="What you know about the format (optional)"
              placeholder="e.g. Two 30 minute interviews, one with a VP and one with an MD. Told to expect a technical question on valuation."
              multiline
              minHeight={96}
              value={notes}
              onChangeText={(text) => setNotes(text.slice(0, LQ_NOTES_MAX))}
            />
          </Card>

          <DocumentsCard
            documents={documents}
            onRemove={(id) => setDocuments((current) => current.filter((document) => document.id !== id))}
            onAdd={addDocument}
            kind={docKind}
            onKind={setDocKind}
            uploading={reading.busy}
            onUpload={() => void upload()}
            error={docError ?? reading.error}
            onError={showDocError}
          />

          <Card style={styles.card}>
            {running ? (
              <>
                <RunProgress steps={progress.steps} current={progress.current} />
                <Note text="This takes one to two minutes. Keep the app open." />
              </>
            ) : (
              <>
                <HowItWorks research={data.research} />
                <Button
                  label="Find my likely questions"
                  icon={{ ios: 'magnifyingglass', android: 'search' }}
                  disabled={!ready || reading.busy || usedUp}
                  onPress={() => void find()}
                />
                {usedUp ? null : <Note text={ready ? 'Takes one to two minutes.' : 'Say what the interview is for first.'} />}
                <Note text={quotaLine(data.quota, 'list')} />
              </>
            )}
            <Note text={runError} tone="error" />
            <Note text="Only the kind of interview, the organisation and the role are searched for, never your documents or notes. Those go to the AI model that writes the questions and are not kept. The list is saved to your account until you delete it." />
          </Card>

          {data.saved.length ? (
            <>
              <SectionHeader
                title="Your saved lists"
                icon={{ ios: 'tray.full.fill', android: 'inventory_2' }}
                count={data.saved.length}
              />
              <Text style={[styles.body, { color: palette.textSecondary }]}>Kept on your account until you delete them.</Text>
              <SavedLists
                saved={data.saved}
                onOpen={(saved) => openList(saved.id)}
                onDelete={confirmRemove}
                deleting={deleting}
              />
              <Note text={listError} tone="error" />
            </>
          ) : null}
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
  heading: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
});
