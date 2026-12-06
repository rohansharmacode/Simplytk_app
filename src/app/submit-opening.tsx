import { router, useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { openDocLink } from '@/components/doc-view';
import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { TextButton } from '@/components/tool-kit';
import { Button, Card, Kicker, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { canSubmitOpening, contributionBody, submitFailure } from '@/lib/contributions';
import { submitContribution } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

type Sent = 'form' | 'sent' | 'missing';

/**
 * simplytk.com/submit-opening: a link the tracker is missing, with optional notes. The site
 * reads the page and queues it for review (POST /api/app/contributions); until that route is
 * live for the account, the form opens on simplytk.com instead.
 */
export default function SubmitOpeningScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<Sent>('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (busy || !canSubmitOpening(url)) return;
    setBusy(true);
    setError(null);
    try {
      await submitContribution(contributionBody({ url, notes, email }));
      setState('sent');
    } catch (failure) {
      const outcome = submitFailure(failure);
      if (outcome.kind === 'missing') setState('missing');
      else setError(outcome.text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Title eyebrow="Tracker" title="Submit an opening" subtitle="Send us an opening we’re missing." />

      {state === 'sent' ? (
        <Card style={styles.card}>
          <Kicker color={palette.success}>Sent</Kicker>
          <Text accessibilityLiveRegion="polite" style={[styles.heading, { color: palette.text }]}>
            Thanks, it’s in the review queue
          </Text>
          <Button label="Back to tracker" onPress={() => router.navigate('/tracker')} />
          <TextButton
            label="Submit another"
            onPress={() => {
              setUrl('');
              setNotes('');
              setState('form');
            }}
          />
        </Card>
      ) : state === 'missing' ? (
        <Card style={styles.card}>
          <Kicker>Coming to the app soon</Kicker>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            The app can’t send this yet. The form is on simplytk.com: sign in there with the same account.
          </Text>
          <Button label="Open the form" onPress={() => openWebPage('/submit-opening', 'Submit an opening')} />
        </Card>
      ) : (
        <Card style={styles.card}>
          <Step n={1} title="The link">
            <Field
              variant="bare"
              label="Link to the opening"
              placeholder="https://careers.example.com/job/1234"
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              keyboardType="url"
              maxLength={2048}
            />
          </Step>
          <Step n={2} title="Notes (optional)">
            <Field
              variant="bare"
              label="Notes (optional)"
              placeholder="Deadline, who can apply, which programme"
              value={notes}
              onChangeText={setNotes}
              multiline
              minHeight={96}
              maxLength={5000}
            />
          </Step>
          <Step n={3} title="Email (optional)">
            <Field
              variant="bare"
              label="Email (optional)"
              placeholder="Your account’s email if left empty"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              maxLength={254}
            />
          </Step>
          {error ? (
            <Text accessibilityRole="alert" style={[styles.error, { backgroundColor: palette.dangerSoft, color: palette.text }]}>
              {error}
            </Text>
          ) : null}
          <Button label="Submit opening" disabled={!canSubmitOpening(url)} busy={busy} onPress={() => void submit()} />
          {busy ? <Text style={[styles.small, { color: palette.textSecondary }]}>Checking the listing…</Text> : null}
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            Each link is checked against the employer’s page before it goes on the tracker. You are not named next to it.
          </Text>
        </Card>
      )}

      <Button variant="secondary" label="How listings get on simplytk" onPress={() => openDocLink('/how-we-list', 'How we list')} />
    </Screen>
  );
}

/** One numbered step of the form, as on the site: a blue numeral, a title, its field. */
function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.step}>
      <View style={styles.stepHead}>
        <Text style={[styles.number, Tabular, { color: palette.tint }]}>{n}</Text>
        <Text style={[styles.stepTitle, { color: palette.text }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.four },
  heading: { ...Type.title3 },
  step: { gap: Spacing.two },
  stepHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.three },
  number: { ...Type.subhead, fontWeight: '600' },
  stepTitle: { ...Type.callout, fontWeight: '600' },
  body: { ...Type.subhead },
  small: { ...Type.footnote },
  error: { ...Type.footnote, borderRadius: Radius.small, padding: Spacing.three, overflow: 'hidden' },
});
