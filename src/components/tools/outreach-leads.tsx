import { useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { ComposeActions } from '@/components/tools/outreach-compose';
import { ActionLink, ActionRow, EMAIL_INPUT, TextField } from '@/components/tools/outreach-field';
import { Button, Card, Chip, Empty, Hero, HeroStats, Kicker, onHero, SectionHeader } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect } from '@/lib/haptics';
import { openOutside } from '@/lib/open';
import {
  contactLine,
  dueFollowUp,
  followUpLine,
  localToday,
  openableLink,
  OUTREACH_STATUS_LABELS,
  OUTREACH_STATUSES,
  outreachQueue,
  relativeTime,
  type OutreachStatus,
} from '@/lib/outreach';
import {
  deleteOutreachContact,
  saveOutreachContact,
  setOutreachStatus,
  type OutreachContact,
} from '@/lib/outreach-api';
import { classifyUrl } from '@/lib/site';

/**
 * Your outreach: the follow-up queue and every contact, with the controls that move a
 * contact along. The site shows it under the tool and as the dashboard's Outreach tab.
 */
export function OutreachLeads({
  contacts,
  onUpdated,
  onRemoved,
  onWrite,
}: {
  contacts: OutreachContact[];
  onUpdated: (contact: OutreachContact) => void;
  onRemoved: (id: string) => void;
  onWrite: () => void;
}) {
  const palette = usePalette();
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  if (!contacts.length) {
    return (
      <Empty
        title="Nobody written to yet"
        body="Draft a cold email with two follow-ups, send it from your own inbox, and each contact is tracked here with when to follow up."
        action={<Button label="Write a cold email" onPress={onWrite} />}
      />
    );
  }

  const queue = outreachQueue(contacts, localToday());

  /** One change at a time. A failure is an alert, since the card it came from may be far down the list. */
  async function attempt<T>(title: string, task: () => Promise<T>): Promise<T | null> {
    if (inFlight.current) return null;
    inFlight.current = true;
    setBusy(true);
    try {
      return await task();
    } catch (failure) {
      Alert.alert(title, failure instanceof Error ? failure.message : String(failure));
      return null;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function move(contact: OutreachContact, status: OutreachStatus) {
    const updated = await attempt('Couldn’t update that', () => setOutreachStatus(contact.id, status, localToday()));
    if (updated) {
      hapticCorrect();
      onUpdated(updated);
    }
  }

  async function saveAddress(contact: OutreachContact, email: string) {
    const updated = await attempt('Couldn’t save that address', () =>
      saveOutreachContact({ id: contact.id, name: contact.name, company: contact.company, email }),
    );
    if (updated) onUpdated(updated);
  }

  function remove(contact: OutreachContact) {
    const who = contact.name || 'this contact';
    Alert.alert(`Remove ${who}?`, 'They come off your outreach list, with the emails written for them.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const done = await attempt('Couldn’t remove that', () => deleteOutreachContact(contact.id));
          if (done) onRemoved(contact.id);
        },
      },
    ]);
  }

  return (
    <>
      <Hero>
        <Kicker color={onHero.secondary}>Your outreach</Kicker>
        <HeroStats
          stats={[
            { value: `${queue.stats.writtenTo}`, label: 'Written to' },
            { value: `${queue.stats.due}`, label: 'Follow-ups due' },
            { value: `${queue.stats.replies}`, label: 'Replies, calls' },
          ]}
        />
      </Hero>

      {queue.buckets.length ? (
        <>
          <SectionHeader title="Follow-ups" count={queue.buckets.reduce((sum, group) => sum + group.contacts.length, 0)} />
          <Text style={[styles.hint, { color: palette.textSecondary }]}>
            Day 3 and day 7, weekends skipped. Reply in the original thread where you can.
          </Text>
          {queue.buckets.map((group) => (
            <View key={group.bucket} style={styles.bucket}>
              <Kicker>{group.label}</Kicker>
              {group.contacts.map((contact) => {
                const followUp = dueFollowUp(contact);
                return (
                  <Card key={contact.id} style={styles.card}>
                    <ContactHead contact={contact} />
                    <Text style={[styles.hint, { color: palette.textSecondary }]}>{followUpLine(contact)}</Text>
                    {followUp ? (
                      <ComposeActions
                        quiet
                        kind="follow_up"
                        to={contact.email}
                        subject={contact.subject}
                        body={followUp.body}
                        who={contact.name}
                      />
                    ) : null}
                    <ActionRow>
                      <ActionLink
                        label="Sent it"
                        accessibilityLabel={`Sent the follow-up to ${contact.name}`}
                        disabled={busy}
                        onPress={() => move(contact, 'followed_up')}
                      />
                    </ActionRow>
                  </Card>
                );
              })}
            </View>
          ))}
        </>
      ) : null}

      <SectionHeader title="Contacts" count={contacts.length} />
      {contacts.map((contact) => (
        <ContactCard
          // The address box keeps its own text, so a change saved elsewhere remounts the card.
          key={`${contact.id}:${contact.email}`}
          contact={contact}
          busy={busy}
          onStatus={(status) => void move(contact, status)}
          onAddress={(email) => void saveAddress(contact, email)}
          onRemove={() => remove(contact)}
        />
      ))}
    </>
  );
}

function ContactHead({ contact }: { contact: OutreachContact }) {
  const palette = usePalette();
  return (
    <View style={styles.head}>
      {contact.company ? <Kicker>{contact.company}</Kicker> : null}
      <Text style={[styles.name, { color: palette.text }]}>
        {contact.name || 'Unnamed contact'}
        {contact.role ? <Text style={{ color: palette.textSecondary }}>{` · ${contact.role}`}</Text> : null}
      </Text>
    </View>
  );
}

function ContactCard({
  contact,
  busy,
  onStatus,
  onAddress,
  onRemove,
}: {
  contact: OutreachContact;
  busy: boolean;
  onStatus: (status: OutreachStatus) => void;
  onAddress: (email: string) => void;
  onRemove: () => void;
}) {
  const palette = usePalette();
  const [address, setAddress] = useState(contact.email);
  const [open, setOpen] = useState(false);
  const hasEmail = contact.body.trim().length > 0;
  const linkedin = openableLink(contact.linkedinUrl);
  const who = contact.name || 'contact';

  function commitAddress() {
    const next = address.trim();
    if (next !== contact.email) onAddress(next);
  }

  return (
    <Card style={styles.card}>
      <ContactHead contact={contact} />
      <Text style={[styles.hint, { color: palette.textSecondary }]}>{contactLine(contact, relativeTime(contact.updatedAt))}</Text>

      <TextField
        label="Their address"
        placeholder="their@address.com"
        value={address}
        onChangeText={setAddress}
        input={{
          ...EMAIL_INPUT,
          maxLength: 254,
          accessibilityLabel: `Email address for ${who}`,
          returnKeyType: 'done',
          onEndEditing: commitAddress,
        }}
      />

      <View style={styles.status}>
        <Text style={[styles.label, { color: palette.textSecondary }]}>Status</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {OUTREACH_STATUSES.map((status) => (
            <Chip
              key={status}
              label={OUTREACH_STATUS_LABELS[status]}
              selected={contact.status === status}
              onPress={() => {
                if (!busy && status !== contact.status) onStatus(status);
              }}
            />
          ))}
        </ScrollView>
      </View>

      <ActionRow>
        {hasEmail ? (
          <ActionLink
            label={open ? 'Hide email' : 'Show email'}
            accessibilityLabel={`${open ? 'Hide' : 'Show'} the email to ${who}`}
            onPress={() => setOpen((value) => !value)}
          />
        ) : null}
        {linkedin ? (
          <ActionLink
            label="LinkedIn"
            accessibilityLabel={`${who} on LinkedIn`}
            onPress={() => openOutside(linkedin, classifyUrl(linkedin) === 'system' ? 'system' : 'browser')}
          />
        ) : null}
        <ActionLink label="Remove" accessibilityLabel={`Remove ${who}`} tone="danger" onPress={onRemove} />
      </ActionRow>

      {open && hasEmail ? (
        <View style={[styles.email, { backgroundColor: palette.raised }]}>
          <Text selectable style={[styles.subject, { color: palette.text }]}>
            {contact.subject || '(no subject)'}
          </Text>
          <Text selectable style={[styles.body, { color: palette.text }]}>
            {contact.body}
          </Text>
          {contact.status === 'drafted' ? (
            <>
              <ComposeActions quiet kind="first" to={contact.email} subject={contact.subject} body={contact.body} who={who} />
              <ActionRow>
                <ActionLink
                  label="Mark as sent"
                  accessibilityLabel={`Mark the email to ${who} as sent`}
                  disabled={busy}
                  onPress={() => onStatus('sent')}
                />
              </ActionRow>
            </>
          ) : null}
          {contact.followUps.map((followUp, index) => (
            <View key={index} style={styles.followUp}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>
                {`Follow-up ${index + 1} · day ${followUp.dayOffset} · ${followUp.tone}`}
              </Text>
              <Text selectable style={[styles.body, { color: palette.text }]}>
                {followUp.body}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 13,
    lineHeight: 18,
  },
  bucket: {
    gap: Spacing.two,
  },
  card: {
    gap: Spacing.three,
  },
  head: {
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 21,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  status: {
    gap: 6,
  },
  chips: {
    gap: Spacing.two,
    paddingRight: Spacing.three,
  },
  email: {
    borderRadius: 12,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  subject: {
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  followUp: {
    gap: 2,
    paddingTop: Spacing.two,
  },
});
