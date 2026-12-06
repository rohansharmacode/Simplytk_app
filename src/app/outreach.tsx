import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Note, Picker, Points } from '@/components/ai-tool';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { OutreachChecks } from '@/components/tools/outreach-checks';
import { ComposeActions } from '@/components/tools/outreach-compose';
import { ActionLink, ActionRow, EMAIL_INPUT, TextField } from '@/components/tools/outreach-field';
import { EmailFinder } from '@/components/tools/outreach-finder';
import { OutreachGuide } from '@/components/tools/outreach-guide';
import { OutreachLeads } from '@/components/tools/outreach-leads';
import { Button, Card, Chip, Group, Hero, Kicker, onHero, Row, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { quotaLine, tierNote } from '@/lib/ai-tools';
import { hapticFinished } from '@/lib/haptics';
import { copyText } from '@/lib/open';
import {
  countEmailWords,
  EMAIL_MAX_WORDS,
  FOLLOW_UP_GAPS_DAYS,
  formatDay,
  intentOptions,
  localToday,
  personKey,
  quotaExhausted,
  SUBJECT_IDEAL_MAX_CHARS,
} from '@/lib/outreach';
import {
  draftOutreach,
  getOutreach,
  saveOutreachContact,
  setOutreachStatus,
  type OutreachContact,
  type OutreachCvSource,
  type OutreachDraft,
  type OutreachFollowUp,
  type OutreachHome,
} from '@/lib/outreach-api';
import { pickCv } from '@/lib/pick-cv';
import type { UploadedFile } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

type Tab = 'write' | 'queue' | 'guide';

type Fields = {
  company: string;
  recipientName: string;
  recipientRole: string;
  aboutThem: string;
  intent: string;
  notes: string;
  email: string;
  linkedinUrl: string;
};

type CvChoice = { kind: 'none' } | { kind: 'saved'; id: string } | { kind: 'file'; file: UploadedFile };

/** The contact row a draft was saved to, who it is for, and the day it went. */
type SavedContact = { id: string | null; key: string; sentOn: string | null };

/** How many rated CVs to offer as chips; the rest are a re-upload away. */
const CV_CHIPS = 6;

const DISCLAIMER = [
  'This is a first draft written by an AI model from your CV and what you pasted about the reader. Read every line and check that you could stand behind it on a call.',
  'Anything in [square brackets] is a gap the model could not fill. Replace all of them, in your own words, before you send.',
  'Nothing is sent from here. The email opens in your own Gmail, Outlook or mail app, so the reply lands in your inbox and the firm sees your address, not ours.',
];

/**
 * Cold Email AI: a first email under 100 words to a named person at a firm, built from the
 * student's CV and what they found out about the reader, with the day 3 and day 7 follow-ups,
 * the person's likely address and a one-tap open in their own mail app. Also the outreach
 * queue (the site's /dashboard/outreach) and the guide.
 */
export default function OutreachScreen() {
  const params = useLocalSearchParams<{ view?: string; company?: string }>();
  const palette = usePalette();
  const { data, error, missing, refreshing, refresh, reload, setData } = useLoad(getOutreach);
  const [view, setView] = useState<Tab>(params.view === 'queue' ? 'queue' : params.view === 'guide' ? 'guide' : 'write');
  const [fields, setFields] = useState<Fields>({
    company: typeof params.company === 'string' ? params.company.slice(0, 80) : '',
    recipientName: '',
    recipientRole: '',
    aboutThem: '',
    intent: 'coffee_chat',
    notes: '',
    email: '',
    linkedinUrl: '',
  });
  const [cv, setCv] = useState<CvChoice>({ kind: 'none' });
  const [result, setResult] = useState<OutreachDraft | null>(null);
  const [showDraft, setShowDraft] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [followUps, setFollowUps] = useState<OutreachFollowUp[]>([]);
  const [saved, setSaved] = useState<SavedContact | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const picking = useRun();
  const drafting = useRun();
  const saving = useRun();

  useFocusEffect(hideSplash);

  const update = (next: Partial<Fields>) => setFields((prev) => ({ ...prev, ...next }));
  const key = personKey(fields.recipientName, fields.company);
  // A new name or firm after a draft is a new person: their save makes a new row.
  const current = saved && saved.key === key ? saved : null;
  const intents = intentOptions(data?.intents);
  const intent = intents.find((option) => option.key === fields.intent) ?? intents[0];
  const ready = fields.company.trim().length >= 2 && fields.recipientName.trim().length >= 2;
  const exhausted = quotaExhausted(data?.quota);
  const draftOpen = !!result && showDraft;

  function patchContacts(change: (contacts: OutreachContact[]) => OutreachContact[]) {
    setData((prev: OutreachHome | undefined) => (prev ? { ...prev, contacts: change(prev.contacts) } : prev));
  }

  async function chooseCv() {
    const picked = await picking.run(pickCv);
    if (picked) setCv({ kind: 'file', file: picked });
  }

  async function write() {
    const source: OutreachCvSource =
      cv.kind === 'file' ? cv.file : cv.kind === 'saved' ? { cvRatingId: cv.id } : null;
    const value = await drafting.run(() =>
      draftOutreach({ ...fields, ...(current?.id ? { contactId: current.id } : {}) }, source),
    );
    if (!value) {
      void reload();
      return;
    }
    hapticFinished();
    setResult(value);
    setSubject(value.subjects[0] ?? '');
    setBody(value.body);
    setFollowUps(value.followUps);
    setSaved({ id: value.contactId, key, sentOn: null });
    setDone(null);
    setShowDraft(true);
    void reload();
  }

  /** The edited words onto the contact row, so the queue shows what was actually sent. */
  async function persist(): Promise<OutreachContact> {
    const contact = await saveOutreachContact({
      ...(current?.id ? { id: current.id } : {}),
      name: fields.recipientName,
      role: fields.recipientRole,
      company: fields.company,
      email: fields.email,
      linkedinUrl: fields.linkedinUrl,
      intent: fields.intent,
      subject,
      body,
      followUps,
      notes: fields.notes,
    });
    setSaved({ id: contact.id, key, sentOn: current?.sentOn ?? null });
    return contact;
  }

  async function saveEdits() {
    setDone(null);
    const contact = await saving.run(persist);
    if (contact) {
      setDone('Saved to your outreach list.');
      void reload();
    }
  }

  async function markSent() {
    setDone(null);
    const contact = await saving.run(async () => {
      const row = await persist();
      return setOutreachStatus(row.id, 'sent', localToday());
    });
    if (contact) {
      hapticFinished();
      setSaved({ id: contact.id, key, sentOn: contact.sentOn });
      setDone(
        `Marked as sent. First follow-up due ${contact.nextFollowUpOn ? formatDay(contact.nextFollowUpOn) : 'in a few days'}, in Your outreach.`,
      );
      void reload();
    }
  }

  function startOver() {
    setFields((prev) => ({ ...prev, recipientName: '', recipientRole: '', aboutThem: '', notes: '', email: '', linkedinUrl: '' }));
    setResult(null);
    setShowDraft(false);
    setSaved(null);
    setDone(null);
  }

  return (
    <Screen key={`${view}:${draftOpen ? 'draft' : 'form'}`} refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Outreach" title="Cold Email AI" subtitle="A short first email and two follow-ups, opened in your own mail app." />
      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/outreach', title: 'Cold Email AI' }} />

      {data ? (
        <Segmented
          options={[
            ['write', 'Write'],
            ['queue', 'Your outreach'],
            ['guide', 'Guide'],
          ]}
          value={view}
          onChange={setView}
        />
      ) : null}

      {data && view === 'queue' ? (
        <OutreachLeads
          contacts={data.contacts}
          onUpdated={(contact) => {
            patchContacts((list) => list.map((row) => (row.id === contact.id ? contact : row)));
            void reload();
          }}
          onRemoved={(id) => {
            patchContacts((list) => list.filter((row) => row.id !== id));
            if (saved?.id === id) setSaved(null);
            void reload();
          }}
          onWrite={() => setView('write')}
        />
      ) : null}

      {data && view === 'guide' ? <OutreachGuide /> : null}

      {data && view === 'write' && !draftOpen ? (
        <>
          <Hero>
            <Kicker color={onHero.secondary}>Written for one person</Kicker>
            <Text style={styles.heroBody}>
              Tell it who you’re writing to and what you found out about them. You get a first email from your own CV, both
              follow-ups and their likely address. Nothing is invented: gaps stay in brackets.
            </Text>
          </Hero>

          {result ? (
            <Button variant="secondary" label="Back to the draft" icon={{ ios: 'arrow.uturn.left', android: 'undo' }} onPress={() => setShowDraft(true)} />
          ) : null}

          <Card style={styles.card}>
            <Step n={1} title="The ask" />
            <Picker label="What the email is for" options={intents} value={fields.intent} onChange={(value) => update({ intent: value })} />
            {intent ? <Note text={intent.full} /> : null}
          </Card>

          <Card style={styles.card}>
            <Step n={2} title="Who" />
            <TextField
              label="Firm"
              placeholder="Goldman Sachs"
              value={fields.company}
              onChangeText={(company) => update({ company })}
              input={{ maxLength: 80, autoCapitalize: 'words', autoCorrect: false }}
            />
            <TextField
              label="Name"
              placeholder="Priya Shah"
              value={fields.recipientName}
              onChangeText={(recipientName) => update({ recipientName })}
              input={{ maxLength: 80, autoCapitalize: 'words', autoCorrect: false, textContentType: 'none' }}
            />
            <TextField
              label="Role"
              placeholder="Associate, Equity Research"
              value={fields.recipientRole}
              onChangeText={(recipientRole) => update({ recipientRole })}
              input={{ maxLength: 120, autoCapitalize: 'words' }}
            />
            <TextField
              label="Email (optional)"
              placeholder="Blank to guess it"
              value={fields.email}
              onChangeText={(email) => update({ email })}
              input={{ ...EMAIL_INPUT, maxLength: 254 }}
            />
            <TextField
              label="LinkedIn (optional)"
              placeholder="linkedin.com/in/..."
              value={fields.linkedinUrl}
              onChangeText={(linkedinUrl) => update({ linkedinUrl })}
              input={{ ...EMAIL_INPUT, keyboardType: 'url', maxLength: 300 }}
            />
          </Card>

          <Card style={styles.card}>
            <Step n={3} title="What you know" />
            <TextField
              label="About them"
              multiline
              placeholder="A recent post, a deal, a talk, a line from their team page. The opener is built from this."
              value={fields.aboutThem}
              onChangeText={(aboutThem) => update({ aboutThem })}
              input={{ maxLength: 3000 }}
            />
            <TextField
              label="Why them (optional)"
              multiline
              minHeight={90}
              placeholder="Same university, a desk you follow, when you are free."
              value={fields.notes}
              onChangeText={(notes) => update({ notes })}
              input={{ maxLength: 2000 }}
            />
          </Card>

          <Card style={styles.card}>
            <Step n={4} title="Your CV (optional)" />
            {data.cvs.length && cv.kind !== 'file' ? (
              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>Reuse a CV you have already rated</Text>
                <View style={styles.chips}>
                  {data.cvs.slice(0, CV_CHIPS).map((entry) => {
                    const selected = cv.kind === 'saved' && cv.id === entry.id;
                    return (
                      <Chip
                        key={entry.id}
                        label={`${entry.targetRole || entry.fileName} · ${formatDay(entry.createdAt)}`}
                        selected={selected}
                        onPress={() => setCv(selected ? { kind: 'none' } : { kind: 'saved', id: entry.id })}
                      />
                    );
                  })}
                </View>
              </View>
            ) : null}
            {cv.kind === 'file' ? (
              <View style={styles.file}>
                <Text style={[styles.fileName, { color: palette.text }]} numberOfLines={2}>
                  {cv.file.fileName}
                </Text>
                <ActionLink label="Remove" accessibilityLabel={`Remove ${cv.file.fileName}`} tone="danger" onPress={() => setCv({ kind: 'none' })} />
              </View>
            ) : null}
            <Button
              variant="secondary"
              label={cv.kind === 'file' ? 'Choose a different CV' : data.cvs.length ? 'Or upload a different CV' : 'Upload your CV'}
              icon={{ ios: 'doc.badge.plus', android: 'upload_file' }}
              busy={picking.busy}
              onPress={() => void chooseCv()}
            />
            <Note text={picking.error ?? 'PDF, Word (.docx) or text, under 5 MB. Without one, the line on you is left in brackets.'} tone={picking.error ? 'error' : undefined} />
          </Card>

          <View style={styles.run}>
            <Button
              label={drafting.busy ? 'Writing the sequence' : 'Write the email and both follow-ups'}
              icon={{ ios: 'sparkles', android: 'auto_awesome' }}
              busy={drafting.busy}
              disabled={!ready || exhausted}
              onPress={() => void write()}
            />
            {drafting.busy ? <Note text="Writing the email and both follow-ups. This takes about twenty seconds." /> : null}
            {!ready && !drafting.busy ? <Note text="Add the firm and the person’s name to start." /> : null}
            <Note text={drafting.error} tone="error" />
            <Note text={quotaLine(data.quota, 'draft')} />
          </View>

          {result ? null : (
            <>
              <Kicker>What comes back</Kicker>
              <Group>
                <Row icon={{ ios: 'textformat', android: 'title' }} title="Three subject lines" subtitle={`Each under ${SUBJECT_IDEAL_MAX_CHARS} characters.`} />
                <Row icon={{ ios: 'envelope', android: 'mail' }} title="The email" subtitle={`Under ${EMAIL_MAX_WORDS} words, one small ask.`} />
                <Row
                  icon={{ ios: 'calendar.badge.clock', android: 'event_upcoming' }}
                  title="Two follow-ups"
                  subtitle={`Day ${FOLLOW_UP_GAPS_DAYS[0]} and day ${FOLLOW_UP_GAPS_DAYS[1]}, in one thread.`}
                />
                <Row icon={{ ios: 'at', android: 'alternate_email' }} title="Their likely address" subtitle="From the firm’s email format." />
                <Row icon={{ ios: 'arrow.up.forward.app', android: 'open_in_new' }} title="Opens in your mail app" subtitle="Gmail, Outlook or your own." />
              </Group>
            </>
          )}
        </>
      ) : null}

      {data && view === 'write' && draftOpen && result ? (
        <>
          <Card style={[styles.card, { backgroundColor: palette.warningSoft, borderColor: palette.warningSoft }]}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>Read this before you send it</Text>
            {DISCLAIMER.map((line) => (
              <Text key={line} style={[styles.small, { color: palette.textSecondary }]}>
                {line}
              </Text>
            ))}
          </Card>
          <Note text={tierNote(result.tier)} />

          <Card style={styles.card}>
            <Kicker>{`To ${fields.recipientName.trim()}, ${fields.company.trim()}`}</Kicker>
            <TextField label="Subject" value={subject} onChangeText={setSubject} input={{ maxLength: 200 }} />
            {result.subjects.length ? (
              <View style={styles.chips}>
                {result.subjects.map((option) => (
                  <Chip key={option} label={`${option} (${option.length})`} selected={option === subject} onPress={() => setSubject(option)} />
                ))}
              </View>
            ) : null}
            <TextField
              label="The email"
              multiline
              minHeight={260}
              value={body}
              onChangeText={setBody}
              input={{ maxLength: 4000 }}
              hint={
                <Text style={[styles.small, Tabular, { color: countEmailWords(body) > EMAIL_MAX_WORDS ? palette.warning : palette.faint }]}>
                  {`${countEmailWords(body)} words`}
                </Text>
              }
            />
            {result.personalisation ? (
              <Text style={[styles.small, { color: palette.textSecondary }]}>
                <Text style={[styles.strong, { color: palette.text }]}>Opener built on: </Text>
                {result.personalisation}
              </Text>
            ) : null}
            <ComposeActions kind="first" to={fields.email} subject={subject} body={body} />
            <ActionRow>
              <ActionLink
                label={current?.sentOn ? 'Marked as sent' : 'I sent it today'}
                disabled={saving.busy || !!current?.sentOn}
                onPress={markSent}
              />
              <ActionLink label="Save edits" disabled={saving.busy} onPress={saveEdits} />
            </ActionRow>
            <Note text={saving.error} tone="error" />
            {done ? <Text style={[styles.small, styles.strong, { color: palette.success }]}>{done}</Text> : null}
            <Note
              text={`Marking it sent schedules the follow-ups for day ${FOLLOW_UP_GAPS_DAYS[0]} and day ${FOLLOW_UP_GAPS_DAYS[1]}, skipping weekends, in Your outreach.`}
            />
          </Card>

          <OutreachChecks subject={subject} body={body} company={fields.company} recipientName={fields.recipientName} />

          <EmailFinder name={fields.recipientName} company={fields.company} email={fields.email} onPick={(email) => update({ email })} />

          {followUps.length ? (
            <Card style={styles.card}>
              <Kicker>The follow-ups</Kicker>
              <Text style={[styles.small, { color: palette.textSecondary }]}>
                Sent as replies in the same thread. One follow-up lifted replies by over 60% in the benchmark; the second is the
                last, and says so.
              </Text>
              {followUps.map((followUp, index) => (
                <TextField
                  key={index}
                  label={`Day ${followUp.dayOffset} · ${followUp.tone}`}
                  multiline
                  minHeight={130}
                  value={followUp.body}
                  onChangeText={(text) =>
                    setFollowUps((prev) => prev.map((item, i) => (i === index ? { ...item, body: text } : item)))
                  }
                  input={{ maxLength: 2000 }}
                  hint={
                    <ActionRow>
                      <ActionLink
                        label="Copy"
                        accessibilityLabel={`Copy the day ${followUp.dayOffset} follow-up`}
                        confirm="Copied"
                        onPress={() => copyText(followUp.body)}
                      />
                    </ActionRow>
                  }
                />
              ))}
            </Card>
          ) : null}

          <Points title="Fill these in before you send" points={result.gaps} tone="amber" />
          {result.usedFromCv.length ? (
            <>
              <Points title="What it leaned on from your CV" points={result.usedFromCv} tone="green" />
              <Note text="If anything here is not on your CV, delete it from the email." />
            </>
          ) : null}

          <View style={styles.run}>
            <Button variant="secondary" label="Change the details and redraft" onPress={() => setShowDraft(false)} />
            <Button variant="secondary" label="Write to someone else" onPress={startOver} />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

/** One numbered step of the form, as on the site: a small blue number, then its title. */
function Step({ n, title }: { n: number; title: string }) {
  const palette = usePalette();
  return (
    <View style={styles.step}>
      <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{n}</Text>
      <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
        {title}
      </Text>
    </View>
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
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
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
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  fileName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  run: {
    gap: Spacing.three,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  strong: {
    fontWeight: '600',
  },
});
