import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { Field } from '@/components/community';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Kicker, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { getOpeningAllowance, OPENING_LINK_MAX, OPENING_NOTES_MAX, openingLinkProblem, submitOpening } from '@/lib/resources';
import { SiteApiMissing } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

const WEB = { path: '/submit-opening', title: 'Submit an opening' };

const message = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

/**
 * Submit an opening (simplytk.com/submit-opening): a link and optional notes go to the
 * team's review queue, and approved ones join the tracker. Signed in only, as on the site.
 */
export default function SubmitOpeningScreen() {
  const palette = usePalette();
  const router = useRouter();
  const allowance = useLoad(getOpeningAllowance);
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  // The site answered the submission with its 404 page: the route isn't live yet.
  const [missingOnSend, setMissingOnSend] = useState(false);

  useFocusEffect(useCallback(() => hideSplash(), []));

  const missing = allowance.missing || missingOnSend;
  const ready = !missing && (allowance.data !== undefined || !!allowance.error);
  const remaining = allowance.data?.remaining;
  const used = remaining !== undefined && remaining <= 0;

  async function send() {
    const problem = openingLinkProblem(url);
    if (problem) {
      Alert.alert('Check the link', problem);
      return;
    }
    setSending(true);
    try {
      await submitOpening({ url, notes });
      setSent(true);
      allowance.setData((current) => (current ? { ...current, remaining: Math.max(0, current.remaining - 1) } : current));
    } catch (failure) {
      if (failure instanceof SiteApiMissing) setMissingOnSend(true);
      else Alert.alert('Couldn’t send that', message(failure));
    } finally {
      setSending(false);
    }
  }

  function another() {
    setUrl('');
    setNotes('');
    setSent(false);
  }

  return (
    <Screen>
      <Title eyebrow="Tracker" title="Submit an opening" subtitle="Send us an opening we’re missing." />

      <LoadState
        loaded={ready}
        error={missing ? null : allowance.error}
        missing={missing}
        retry={() => void allowance.reload()}
        web={WEB}
      />

      {!ready ? null : sent ? (
        <Card style={styles.card}>
          <SymbolView
            name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
            tintColor={palette.success}
            size={28}
          />
          <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
            Thanks, it’s in the review queue
          </Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            The team checks every link. Once it’s approved it shows in the tracker for everyone.
          </Text>
          <View style={styles.actions}>
            <Button label="Back to tracker" onPress={() => router.navigate('/tracker')} />
            <Button variant="secondary" label="Submit another" disabled={used} onPress={another} />
          </View>
        </Card>
      ) : (
        <Card style={styles.card}>
          <Kicker>The link</Kicker>
          <Field
            label="Link to the opening"
            placeholder="https://careers.example.com/job/1234"
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            keyboardType="url"
            maxLength={OPENING_LINK_MAX}
          />
          <Kicker>Notes (optional)</Kicker>
          <Field
            label="Notes (optional)"
            placeholder="Deadline, who can apply, which programme"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={OPENING_NOTES_MAX}
          />
          {used ? (
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              That’s the most you can send in an hour. Try again in a little while.
            </Text>
          ) : null}
          {sending ? (
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              Checking the listing. This can take up to half a minute.
            </Text>
          ) : null}
          <Button
            label="Submit opening"
            busy={sending}
            disabled={!url.trim() || used}
            onPress={() => void send()}
          />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  heading: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    gap: Spacing.two,
  },
});
