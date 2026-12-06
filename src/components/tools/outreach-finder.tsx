import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { ActionLink, ActionRow, EMAIL_INPUT, TextField } from '@/components/tools/outreach-field';
import { Card, Kicker } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { copyText } from '@/lib/open';
import { EMAIL_PATTERN_LABELS, formatLabel, guessEmails, knownFormatFor } from '@/lib/outreach';

/** How many guesses to list, as on the site. */
const MAX_GUESSES = 6;

/**
 * Guesses the address from the firm's reported format and the person's name. Every guess is
 * labelled as a guess: a firm can change its format, and a wrong first send to a real person
 * is a cost the tool must not hide.
 */
export function EmailFinder({
  name,
  company,
  email,
  onPick,
}: {
  name: string;
  company: string;
  email: string;
  onPick: (email: string) => void;
}) {
  const palette = usePalette();
  const known = knownFormatFor(company);
  // A firm with a known format fills the domain in, until the student types their own.
  const [typed, setTyped] = useState<string | null>(null);
  const domain = typed ?? known?.domain ?? '';
  const guesses = guessEmails(name, domain, known).slice(0, MAX_GUESSES);

  return (
    <Card style={styles.card}>
      <Kicker>Find their address</Kicker>
      <Text style={[styles.body, { color: palette.textSecondary }]}>
        Large firms use one format for everyone. Type the firm’s email domain and the likely addresses are built from their
        name, most common first.
      </Text>
      <TextField
        label="Email domain"
        placeholder="gs.com"
        value={domain}
        onChangeText={setTyped}
        input={{ ...EMAIL_INPUT, keyboardType: 'url', maxLength: 120 }}
        hint={
          known
            ? `Reported format for ${known.firm}: ${formatLabel(known)}${known.note ? `. ${known.note}` : '.'}`
            : undefined
        }
      />

      {guesses.length ? (
        <View style={styles.guesses}>
          {guesses.map((guess) => {
            const using = email.trim().toLowerCase() === guess.email;
            return (
              <View key={guess.email} style={[styles.guess, { backgroundColor: palette.raised }]}>
                <Text selectable style={[styles.address, { color: palette.text }]}>
                  {guess.email}
                </Text>
                <Text style={[styles.small, { color: palette.textSecondary }]}>
                  {EMAIL_PATTERN_LABELS[guess.pattern]}
                  {guess.reported ? ' · reported format for this firm' : ''}
                </Text>
                <ActionRow>
                  <ActionLink
                    label="Copy"
                    accessibilityLabel={`Copy ${guess.email}`}
                    confirm="Copied"
                    onPress={() => copyText(guess.email)}
                  />
                  <ActionLink
                    label={using ? 'Using this' : 'Use this'}
                    accessibilityLabel={using ? `Using ${guess.email}` : `Use ${guess.email}`}
                    tone={using ? 'quiet' : 'tint'}
                    disabled={using}
                    onPress={() => onPick(guess.email)}
                  />
                </ActionRow>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          Add the person’s full name and the firm’s domain to see the likely addresses.
        </Text>
      )}

      <Text style={[styles.small, { color: palette.textSecondary }]}>
        These are guesses from public formats, not confirmed addresses. Search the exact address in quotes before you send,
        send to one guess rather than several, and if it bounces try the next.
      </Text>
      <TextField
        label="Or paste the address you already have"
        placeholder="their@address.com"
        value={email}
        onChangeText={onPick}
        input={{ ...EMAIL_INPUT, maxLength: 254 }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  guesses: {
    gap: Spacing.two,
  },
  guess: {
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: 2,
  },
  address: {
    fontSize: 15,
    fontWeight: '600',
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
});
