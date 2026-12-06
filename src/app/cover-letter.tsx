import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Note, Picker } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text, TextInput } from '@/components/text';
import { ScoreBoards, type ScoreBoardData } from '@/components/tools/cv-rater-board';
import { ClicheWarnings, LetterActions, LetterReviewView, ListCard, WordCount } from '@/components/tools/cover-letter-result';
import { Button, Card, Chip, Empty, Kicker, Loading, Screen, Segmented, Title } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { quotaLine, tierNote } from '@/lib/ai-tools';
import {
  AUTOSAVE_DELAY_MS,
  bandFor,
  canDraft,
  canReview,
  compileCliches,
  draftKey,
  letterScoreTone,
  lockerVerb,
  type WorkingDraft,
} from '@/lib/cover-letter';
import { isUsername } from '@/lib/cv-rater';
import { timeAgo } from '@/lib/community/feed';
import { pickCv } from '@/lib/pick-cv';
import {
  draftLetter,
  getCoverLetter,
  getLetterBoards,
  getSavedLetter,
  reviewLetter,
  saveLetterDraft,
  type BoardPeriod,
  type CoverLetterTool,
  type LengthBand,
  type LetterDraft,
  type LetterLockerEntry,
  type LetterReview,
  type LetterTarget,
  type Option,
  type UploadedFile,
} from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

type Tab = 'draft' | 'review' | 'saved';

const EMPTY_TARGET: LetterTarget = { company: '', role: '', sector: 'general', level: 'internship', jobDescription: '' };

/** The site's own words, shown with every draft. */
const DISCLAIMER = [
  'This is a first draft written by an AI model from your CV, not a finished letter. Read every line and check that you could defend it in an interview.',
  'Anything in [square brackets] is a gap the model could not fill from what you gave it. Replace all of them, in your own words.',
  'Recruiters read hundreds of these and can tell when nothing was changed. The draft is a starting structure, not something to copy across.',
];

function labelFor(options: Option[], key: string | undefined): string | null {
  return options.find((option) => option.key === key)?.label ?? null;
}

/**
 * The cover letter tool: a first draft from your own CV and the advert that never invents
 * anything, or a review of a letter you wrote against your field's standards. The form and the
 * letter save to the account as on the site, the Saved tab reopens past letters, and the boards
 * rank reviewed letters.
 */
export default function CoverLetterScreen() {
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getCoverLetter);
  const [tab, setTab] = useState<Tab>('draft');
  const [target, setTarget] = useState<LetterTarget>(EMPTY_TARGET);
  const [notes, setNotes] = useState('');
  const [letter, setLetter] = useState('');
  const [username, setUsername] = useState('');
  const [cvId, setCvId] = useState<string | null>(null);
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [draft, setDraft] = useState<LetterDraft | null>(null);
  const [review, setReview] = useState<LetterReview | null>(null);
  const [boardKey, setBoardKey] = useState(0);
  const picking = useRun();
  const drafting = useRun();
  const reviewing = useRun();

  useFocusEffect(hideSplash);

  const cliches = useMemo(() => compileCliches(data?.cliches), [data?.cliches]);
  const band = bandFor(data?.lengthBands, target.sector);
  const chosenCv = file ? null : (cvId ?? data?.cvs[0]?.id ?? null);
  const needsUsername = data ? data.username === null : false;
  const named = !needsUsername || isUsername(username);
  const update = (next: Partial<LetterTarget>) => setTarget((current) => ({ ...current, ...next }));

  useAutosave(data, { ...target, notes, letter }, (saved) => {
    setTarget({
      company: saved.company,
      role: saved.role,
      sector: saved.sector || EMPTY_TARGET.sector,
      level: saved.level || EMPTY_TARGET.level,
      jobDescription: saved.jobDescription,
    });
    setNotes(saved.notes);
    setLetter(saved.letter);
  });

  async function choose() {
    const picked = await picking.run(pickCv);
    if (picked) setFile(picked);
  }

  async function write() {
    const source = file ?? (chosenCv ? { cvRatingId: chosenCv } : null);
    if (!source) return;
    const result = await drafting.run(() => draftLetter({ ...trimmed(target), notes: notes.trim(), ...source }));
    // A refused run may still have used the day's allowance, so it is read again either way.
    void reload();
    if (result) {
      setDraft(result);
      setLetter(result.letter);
    }
  }

  async function mark() {
    const result = await reviewing.run(() => reviewLetter({ ...trimmed(target), letter, username: username.trim() }));
    void reload();
    if (result) {
      setReview(result);
      setBoardKey((key) => key + 1);
    }
  }

  async function pullToRefresh() {
    setBoardKey((key) => key + 1);
    await refresh();
  }

  const sectorLabel = (key: string | undefined) => (data ? (labelFor(data.sectors, key) ?? 'your field') : 'your field');

  return (
    <Screen refreshing={refreshing} onRefresh={() => void pullToRefresh()}>
      <Title
        eyebrow="AI tools"
        title="Cover Letter AI"
        subtitle="Draft a letter from your CV and the advert, or get yours scored for your field."
      />
      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/cover-letter', title: 'Cover Letter AI' }} />

      {data ? (
        <>
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            Does the form ask questions instead of a letter?{' '}
            <Text
              accessibilityRole="link"
              onPress={() => openSitePath('/written-answers', 'Written Answers')}
              style={[styles.strong, { color: palette.tint }]}>
              Written Answers
            </Text>{' '}
            scores and drafts those.
          </Text>

          <Segmented
            options={[
              ['draft', 'Draft'],
              ['review', 'Review'],
              ['saved', 'Saved'],
            ]}
            value={tab}
            onChange={setTab}
          />

          {tab === 'draft' ? (
            <>
              <Card style={styles.card}>
                <Step n={1} title="Your CV" />
                {data.cvs.length ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                    {data.cvs.map((cv) => (
                      <Chip
                        key={cv.id}
                        label={[cv.fileName, cv.targetRole].filter(Boolean).join(' · ')}
                        selected={cv.id === chosenCv}
                        onPress={() => {
                          setFile(null);
                          setCvId(cv.id);
                        }}
                      />
                    ))}
                  </ScrollView>
                ) : null}
                <Button
                  variant={file || chosenCv ? 'secondary' : 'primary'}
                  label={file ? file.fileName : data.cvs.length ? 'Or upload a different CV' : 'Upload your CV'}
                  icon={file ? { ios: 'checkmark.circle.fill', android: 'check_circle' } : { ios: 'doc.badge.plus', android: 'upload_file' }}
                  busy={picking.busy}
                  onPress={() => void choose()}
                />
                <Note
                  text={picking.error ?? (data.cvs.length ? 'Reuse a CV you have already rated, or upload one. PDF, DOCX or TXT, up to 5 MB.' : 'PDF, DOCX or TXT, up to 5 MB.')}
                  tone={picking.error ? 'error' : undefined}
                />
              </Card>
              <Card style={styles.card}>
                <Step n={2} title="The role" />
                <TargetFields target={target} onChange={update} sectors={data.sectors} levels={data.levels} />
              </Card>
              <Card style={styles.card}>
                <Step n={3} title="Why this firm" />
                <Field
                  label="Why this firm (optional)"
                  multiline
                  minHeight={100}
                  placeholder="Optional. A desk you care about, someone you met, a trade you followed. Rough notes are fine."
                  value={notes}
                  onChangeText={(text) => setNotes(text.slice(0, 3000))}
                />
                <Note text={drafting.error} tone="error" />
                <Button
                  label={drafting.busy ? 'Writing your draft…' : 'Write my draft'}
                  icon={{ ios: 'sparkles', android: 'auto_awesome' }}
                  busy={drafting.busy}
                  disabled={!canDraft(target, !!file || !!chosenCv)}
                  onPress={() => void write()}
                />
                <Note text={quotaLine(data.quota.drafts, 'draft')} />
              </Card>

              {draft ? (
                <>
                  <Card style={styles.card}>
                    <Kicker>Read this before you send it</Kicker>
                    {DISCLAIMER.map((line) => (
                      <Text key={line} style={[styles.small, { color: palette.textSecondary }]}>
                        {line}
                      </Text>
                    ))}
                  </Card>
                  <Note text={tierNote(draft.tier)} />
                  <Card style={styles.card}>
                    <View style={styles.row}>
                      <Kicker>Your draft</Kicker>
                      {data.draft !== undefined ? <Text style={[styles.small, { color: palette.faint }]}>Saves as you edit</Text> : null}
                    </View>
                    <LetterBox value={letter} onChange={setLetter} label="Your cover letter draft" />
                    <LetterActions company={target.company} letter={letter} band={band} />
                    <ClicheWarnings text={letter} cliches={cliches} />
                  </Card>
                  <ListCard title="Fill these in before you send it" items={draft.gaps} />
                  <ListCard title="Other openings to try" items={draft.openings} quoted />
                  {draft.usedFromCv.length ? (
                    <Card style={styles.card}>
                      <Kicker>What it leaned on from your CV</Kicker>
                      {draft.usedFromCv.map((item) => (
                        <Text key={item} style={[styles.body, { color: palette.textSecondary }]}>
                          {item}
                        </Text>
                      ))}
                      <Text style={[styles.small, { color: palette.faint }]}>
                        If anything here is not on your CV, delete it from the letter. Check every claim.
                      </Text>
                    </Card>
                  ) : null}
                  <Button variant="secondary" label="Score this draft" onPress={() => setTab('review')} />
                </>
              ) : null}
            </>
          ) : null}

          {tab === 'review' ? (
            <>
              <Card style={styles.card}>
                <TargetFields target={target} onChange={update} sectors={data.sectors} levels={data.levels} />
                {needsUsername ? (
                  <Field
                    label="Leaderboard username"
                    placeholder="e.g. quant_hopeful"
                    value={username}
                    onChangeText={(text) => setUsername(text.slice(0, 20))}
                    hint="3 to 20 letters, numbers or underscores. You only pick it once, and it is the same name the CV rater uses."
                  />
                ) : null}
                <View style={styles.row}>
                  <Text style={[styles.label, { color: palette.textSecondary }]}>Your letter</Text>
                  <WordCount text={letter} band={band} />
                </View>
                <LetterBox
                  value={letter}
                  onChange={setLetter}
                  label="Your letter"
                  placeholder="Paste the cover letter you have written…"
                />
                <ClicheWarnings text={letter} cliches={cliches} />
                <Note text={reviewing.error} tone="error" />
                <Button
                  label={reviewing.busy ? 'Reading it…' : 'Score my letter'}
                  icon={{ ios: 'sparkles', android: 'auto_awesome' }}
                  busy={reviewing.busy}
                  disabled={!canReview(target, letter, named)}
                  onPress={() => void mark()}
                />
                <Note text={quotaLine(data.quota.reviews, 'review')} />
              </Card>
              {review ? (
                <LetterReviewView
                  review={review}
                  sectorLabel={sectorLabel(review.sector ?? target.sector)}
                  levelLabel={labelFor(data.levels, review.level ?? target.level)}
                  band={bandFor(data.lengthBands, review.sector ?? target.sector)}
                />
              ) : null}
            </>
          ) : null}

          {tab === 'saved' ? (
            <SavedLetters
              data={data}
              onReuse={(text) => {
                setLetter(text);
                setTab('review');
              }}
            />
          ) : null}

          <ScoreBoards
            load={(period) => loadBoards(period)}
            tone={letterScoreTone}
            detail={(entry) => labelFor(data.sectors, entry.sector) ?? entry.sector}
            uniCaption="Sum of each uni’s five best letter scores."
            emptyBody="Get a letter reviewed to claim the top spot."
            expandable
            refreshKey={boardKey}
          />
        </>
      ) : null}
    </Screen>
  );
}

async function loadBoards(period: BoardPeriod): Promise<ScoreBoardData> {
  const { board, universities } = await getLetterBoards(period);
  return {
    entries: board.entries,
    near: [],
    you: board.you,
    caption: board.entries.length
      ? `${board.totalReviewed} letters reviewed.${board.yourBest != null ? ` Your best: ${board.yourBest}/100.` : ''}`
      : null,
    universities,
  };
}

function trimmed(target: LetterTarget): LetterTarget {
  return { ...target, company: target.company.trim(), role: target.role.trim() };
}

/**
 * Restores the working draft the site keeps once, then saves the form a moment after each change,
 * as /cover-letter does, so a letter started on the web carries on here and the other way round.
 * Nothing is saved before the stored draft has been read, so an empty form never overwrites it,
 * and nothing at all on a site build that does not keep one. Leaving the screen saves at once.
 */
function useAutosave(data: CoverLetterTool | undefined, current: WorkingDraft, restore: (saved: WorkingDraft) => void) {
  const restored = useRef(false);
  const lastSaved = useRef<string | null>(null);
  // An older site build sends no draft field and keeps none.
  const keeps = data?.draft !== undefined;
  const latest = useRef({ draft: current, keeps });
  const key = draftKey(current);

  useEffect(() => {
    latest.current = { draft: current, keeps };
  });

  useEffect(() => {
    if (restored.current || !data) return;
    restored.current = true;
    if (data.draft) {
      lastSaved.current = draftKey(data.draft);
      restore(data.draft);
    } else {
      lastSaved.current = draftKey(latest.current.draft);
    }
  }, [data, restore]);

  useEffect(() => {
    if (!keeps || !restored.current || key === lastSaved.current) return;
    const timer = setTimeout(() => save(latest.current.draft, lastSaved), AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [keeps, key]);

  useEffect(() => {
    const pending = latest;
    return () => {
      const { draft, keeps: keeping } = pending.current;
      if (keeping && restored.current && draftKey(draft) !== lastSaved.current) save(draft, lastSaved);
    };
  }, []);
}

/** Best effort, as on the site: the tool works without the synced draft, and a failed save is tried again on the next change. */
function save(draft: WorkingDraft, lastSaved: { current: string | null }) {
  lastSaved.current = draftKey(draft);
  saveLetterDraft(draft).catch(() => {
    lastSaved.current = null;
  });
}

/** A big box for a whole letter. */
function LetterBox({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (text: string) => void;
  label: string;
  placeholder?: string;
}) {
  const palette = usePalette();
  return (
    <TextInput
      accessibilityLabel={label}
      multiline
      placeholder={placeholder}
      placeholderTextColor={palette.faint}
      value={value}
      onChangeText={(text) => onChange(text.slice(0, 12000))}
      style={[styles.letter, { color: palette.text, backgroundColor: palette.raised }]}
    />
  );
}

/** One numbered step of the draft form. */
function Step({ n, title }: { n: number; title: string }) {
  const palette = usePalette();
  return (
    <View style={styles.step}>
      <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{n}</Text>
      <Text accessibilityRole="header" style={[styles.stepTitle, { color: palette.text }]}>
        {title}
      </Text>
    </View>
  );
}

function TargetFields({
  target,
  onChange,
  sectors,
  levels,
}: {
  target: LetterTarget;
  onChange: (next: Partial<LetterTarget>) => void;
  sectors: Option[];
  levels: Option[];
}) {
  return (
    <>
      <Field label="Firm" placeholder="e.g. Jane Street" value={target.company} onChangeText={(company) => onChange({ company: company.slice(0, 80) })} />
      <Field
        label="Role"
        placeholder="e.g. Quantitative Trading Spring Week 2027"
        value={target.role}
        onChangeText={(role) => onChange({ role: role.slice(0, 120) })}
      />
      <Picker label="Field" options={sectors} value={target.sector} onChange={(sector) => onChange({ sector })} />
      <Picker label="Stage" options={levels} value={target.level} onChange={(level) => onChange({ level })} />
      <Field
        label="Job advert (optional)"
        multiline
        minHeight={90}
        placeholder="Paste the advert"
        value={target.jobDescription}
        onChangeText={(jobDescription) => onChange({ jobDescription: jobDescription.slice(0, 12000) })}
      />
    </>
  );
}

/** The Saved tab: past drafts and reviews, each reopened in place with its feedback. */
function SavedLetters({ data, onReuse }: { data: CoverLetterTool; onReuse: (letter: string) => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (!data.locker) {
    return (
      <Empty
        title="Saved letters are on simplytk.com"
        body="Open the tool on the website to see the letters you have saved."
        action={<Button variant="secondary" label="Open on the website" onPress={() => openSitePath('/cover-letter', 'Cover Letter AI')} />}
      />
    );
  }
  if (!data.locker.length) return <Empty title="Nothing saved yet" body="Every draft and review you run is kept here." />;
  return (
    <>
      {data.locker.map((entry) => (
        <SavedLetterCard
          key={entry.id}
          entry={entry}
          data={data}
          open={entry.id === openId}
          onToggle={() => setOpenId((current) => (current === entry.id ? null : entry.id))}
          onReuse={onReuse}
        />
      ))}
    </>
  );
}

function SavedLetterCard({
  entry,
  data,
  open,
  onToggle,
  onReuse,
}: {
  entry: LetterLockerEntry;
  data: CoverLetterTool;
  open: boolean;
  onToggle: () => void;
  onReuse: (letter: string) => void;
}) {
  const palette = usePalette();
  const when = `${lockerVerb(entry.kind)} ${timeAgo(entry.createdAt, new Date())}`;
  return (
    <Card style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${entry.company}, ${entry.role}. ${when}${entry.score != null ? `. Scored ${entry.score} out of 100` : ''}`}
        accessibilityHint={open ? 'Hides the letter' : 'Shows the letter'}
        onPress={onToggle}
        style={({ pressed }) => [styles.savedHead, pressed && styles.pressed]}>
        <View style={styles.savedText}>
          <Text style={[styles.savedTitle, { color: palette.text }]} numberOfLines={2}>
            {`${entry.company} · ${entry.role}`}
          </Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{when}</Text>
        </View>
        {entry.score != null ? (
          <Text style={[styles.savedScore, Tabular, { color: toneColors(palette, letterScoreTone(entry.score)).fg }]}>{entry.score}</Text>
        ) : null}
        <SymbolView
          name={{ ios: open ? 'chevron.up' : 'chevron.down', android: open ? 'expand_less' : 'expand_more', web: 'expand_more' }}
          tintColor={palette.faint}
          size={14}
        />
      </Pressable>
      {open ? <SavedLetterBody id={entry.id} data={data} onReuse={onReuse} /> : null}
    </Card>
  );
}

function SavedLetterBody({ id, data, onReuse }: { id: string; data: CoverLetterTool; onReuse: (letter: string) => void }) {
  const palette = usePalette();
  const { data: saved, error, reload } = useLoad(() => getSavedLetter(id), id);
  if (!saved) {
    return error ? (
      <>
        <Note text={error} tone="error" />
        <Button variant="secondary" label="Try again" onPress={() => void reload()} />
      </>
    ) : (
      <Loading />
    );
  }
  const band: LengthBand = bandFor(data.lengthBands, saved.sector);
  return (
    <View style={styles.savedBody}>
      <Text selectable style={[styles.body, { color: palette.text }]}>
        {saved.letter}
      </Text>
      <LetterActions company={saved.company} letter={saved.letter} band={band} />
      <Button variant="secondary" label="Load into the editor" onPress={() => onReuse(saved.letter)} />
      {saved.review ? (
        <LetterReviewView
          review={saved.review}
          sectorLabel={labelFor(data.sectors, saved.review.sector ?? saved.sector) ?? 'your field'}
          levelLabel={labelFor(data.levels, saved.review.level)}
          band={band}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
  },
  strong: {
    fontWeight: '700',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  chips: {
    gap: Spacing.two,
    paddingRight: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  letter: {
    minHeight: 260,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    fontSize: 16,
    lineHeight: 23,
    textAlignVertical: 'top',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '700',
  },
  stepTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  savedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  savedText: {
    flex: 1,
    gap: 2,
  },
  savedTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  savedScore: {
    fontSize: 22,
    fontWeight: '800',
  },
  savedBody: {
    gap: Spacing.three,
  },
  pressed: {
    opacity: 0.6,
  },
});
