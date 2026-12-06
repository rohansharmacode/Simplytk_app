import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Button, Card, Kicker, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { DELETE_WORD, deleteConfirmed } from '@/lib/community/account';
import { describeFailure } from '@/lib/failure';
import { signOut } from '@/lib/session';
import { deleteAccount } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

const WEB = { path: '/dashboard/settings', title: 'Account settings' };

/** What deleting the account takes with it, in the words the student knows them by. */
const LOST = [
  'Your applications and their stages',
  'Your streak',
  'Your league place and points',
  'Your community posts and comments',
  'Your clans and friends',
  'Your saved openings',
  'Your CV ratings',
];

/**
 * Deleting the account, reached from Account settings (the App Store asks for it in the app).
 * Three steps so nobody does it by accident: read what is lost, type DELETE, then confirm in
 * an alert. Only after the alert does the app call the website.
 */
export default function DeleteAccountScreen() {
  const palette = usePalette();
  const router = useRouter();
  const [step, setStep] = useState<'review' | 'type'>('review');
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => hideSplash(), []));

  const remove = () => {
    if (!deleteConfirmed(confirmText)) return;
    setBusy(true);
    // Promise chains, not try/finally: the React Compiler skips any function with a finally.
    void deleteAccount()
      .then(
        // The account is gone, so a sign-out that stumbles is never reported as a failed delete.
        () => signOut().catch(() => Alert.alert('Your account is deleted', 'Close the app and open it again to finish.')),
        (failure: unknown) => {
          const { text, missing: notInApp } = describeFailure(failure);
          if (notInApp) {
            // The App Store asks for deletion in the app; until the site serves it to the app,
            // the website's settings page (in the app's web view) does it.
            Alert.alert('Delete it on simplytk.com', 'Deleting from the app needs a website update. Until then, delete your account at the bottom of Settings on simplytk.com.', [
              { text: 'Not now', style: 'cancel' },
              { text: 'Open Settings', onPress: () => openWebPage(WEB.path, WEB.title) },
            ]);
          } else {
            Alert.alert('Couldn’t delete your account', text);
          }
        },
      )
      .finally(() => setBusy(false));
  };

  const confirm = () => {
    if (!deleteConfirmed(confirmText)) return;
    Alert.alert('Delete your account for good?', 'Everything listed before goes, on the app and on simplytk.com.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: remove },
    ]);
  };

  return (
    <Screen>
      <Title eyebrow="Account" title="Delete account" />

      {step === 'review' ? (
        <>
          <Card style={styles.card}>
            <Kicker>Deleting your account removes</Kicker>
            <View style={styles.list}>
              {LOST.map((item) => (
                <View key={item} style={styles.item}>
                  <Text type="body" style={{ color: palette.textSecondary }}>
                    •
                  </Text>
                  <Text type="body" style={[styles.itemText, { color: palette.text }]}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>
            <Text type="subhead" style={{ color: palette.textSecondary }}>
              It is deleted on simplytk.com too, and it can’t be undone.
            </Text>
          </Card>
          <Button label="Continue" onPress={() => setStep('type')} />
          <Button variant="secondary" label="Keep my account" onPress={() => router.back()} />
        </>
      ) : (
        <>
          <Card style={styles.card}>
            <Text type="body" style={{ color: palette.text }}>
              To be sure, type {DELETE_WORD} below.
            </Text>
            <Field
              variant="bare"
              label={`Type ${DELETE_WORD} to confirm`}
              value={confirmText}
              onChangeText={setConfirmText}
              autoCapitalize="characters"
            />
          </Card>
          <Button variant="destructive" label="Delete my account" busy={busy} disabled={!deleteConfirmed(confirmText)} onPress={confirm} />
          <Button variant="secondary" label="Keep my account" onPress={() => router.back()} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  list: {
    gap: Spacing.one,
  },
  item: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  itemText: {
    flex: 1,
  },
});
