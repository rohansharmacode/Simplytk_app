import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { ActionLink, ActionRow } from '@/components/tools/outreach-field';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { copyText, openOutside } from '@/lib/open';
import { composeLinks, replySubject, type MailClient } from '@/lib/outreach';

const NO_APP: Record<MailClient, string> = {
  mail: 'No mail app opened it. Copy the email and paste it into yours.',
  gmail: 'Gmail didn’t open. Copy the email and paste it into Gmail.',
  outlook: 'Outlook didn’t open. Copy the email and paste it into Outlook.',
};

/**
 * Open a filled-in email in the student's own mail client: its app if it's installed, else
 * its web compose page in the browser sheet. Nothing is sent: they press send themselves.
 */
export async function openCompose(client: MailClient, to: string, subject: string, body: string): Promise<void> {
  for (const link of composeLinks(client, to, subject, body, Platform.OS)) {
    if (/^https:/i.test(link)) {
      await openOutside(link, 'browser');
      return;
    }
    try {
      await Linking.openURL(link);
      return;
    } catch {
      // Not installed, or nothing claims the link: try the next way.
    }
  }
  throw new Error(NO_APP[client]);
}

/**
 * The three ways an email leaves, as on the site (Mail app, Gmail, Outlook), plus a copy. A
 * follow-up goes as a reply in the same thread, which no compose link can open, so its
 * subject is prefilled "Re:" and the queue says to reply from the thread where they can.
 * `quiet` is the row of text buttons for a list of contacts.
 */
export function ComposeActions({
  to,
  subject,
  body,
  kind,
  quiet,
  who,
}: {
  to: string;
  subject: string;
  body: string;
  kind: 'first' | 'follow_up';
  quiet?: boolean;
  /** Whose email this is, for screen readers in a list of contacts. */
  who?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const subjectLine = kind === 'follow_up' ? replySubject(subject) : subject;
  const suffix = who ? `, ${who}` : '';

  async function open(client: MailClient) {
    setError(null);
    try {
      await openCompose(client, to, subjectLine, body);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    }
  }

  const links = (
    <ActionRow>
      {quiet ? <ActionLink label="Mail app" accessibilityLabel={`Open in your mail app${suffix}`} onPress={() => open('mail')} /> : null}
      <ActionLink label="Gmail" accessibilityLabel={`Open in Gmail${suffix}`} onPress={() => open('gmail')} />
      <ActionLink label="Outlook" accessibilityLabel={`Open in Outlook${suffix}`} onPress={() => open('outlook')} />
      <ActionLink
        label={kind === 'follow_up' ? 'Copy' : 'Copy email'}
        accessibilityLabel={`Copy the ${kind === 'follow_up' ? 'follow-up' : 'email'}${suffix}`}
        confirm="Copied"
        onPress={() => copyText(body)}
      />
    </ActionRow>
  );

  if (quiet) {
    return (
      <View style={styles.quiet}>
        {links}
        <Note text={error} tone="error" />
      </View>
    );
  }
  return (
    <View style={styles.stack}>
      <Button
        label="Open in your mail app"
        icon={{ ios: 'envelope.fill', android: 'mail' }}
        onPress={() => void open('mail')}
      />
      {links}
      <Note text={error} tone="error" />
      {to.trim() ? null : <Note text="No address yet. Pick one under Find their address, or add it in your mail app." />}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
  quiet: {
    gap: Spacing.one,
  },
});
