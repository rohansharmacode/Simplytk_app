import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ToggleRow } from '@/components/community';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Group, Kicker, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { alertFailure } from '@/hooks/use-run';
import {
  birthDateFrom,
  DELETE_WORD,
  deleteConfirmed,
  HEADLINE_MAX,
  headlineProblem,
  PROFILE_LINK_PLATFORMS,
  renameWait,
  usernameProblem,
} from '@/lib/community/account';
import { signOut } from '@/lib/session';
import {
  confirmAge,
  deleteAccount,
  deleteProfileLink,
  getAccount,
  getProfileSettings,
  saveHeadline,
  saveProfileLink,
  saveProfileVisibility,
  saveUsername,
  type ProfileVisibility,
} from '@/lib/site-api';
import { describeFailure } from '@/lib/failure';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

const WEB = { path: '/dashboard/settings', title: 'Account settings' };

const loadSettings = () => Promise.all([getAccount(), getProfileSettings()]).then(([account, profile]) => ({ account, profile }));

/**
 * Account settings (simplytk.com/dashboard/settings): the username, the public profile and
 * its links, and deleting the account, which the App Store requires inside the app.
 */
export default function AccountScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { data, error, missing, refreshing, refresh, reload, setData } = useLoad(loadSettings);
  const [username, setUsername] = useState('');
  const [headline, setHeadline] = useState<string | null>(null);
  const [birth, setBirth] = useState<{ day: string; month: string; year: string } | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(useCallback(() => hideSplash(), []));

  async function run(key: string, title: string, work: () => Promise<void>) {
    setBusy(key);
    // Promise chains, not try/finally: the React Compiler skips any function with a finally.
    await (async () => work())()
      .catch((failure: unknown) => {
        alertFailure(title, failure, WEB);
      })
      .finally(() => setBusy(null));
  }

  const rename = () => {
    const problem = usernameProblem(username);
    if (problem) return Alert.alert('Pick another username', problem);
    void run('username', 'Couldn’t change your username', async () => {
      const account = await saveUsername(username.trim());
      setUsername('');
      setData((current) => (current ? { ...current, account, profile: { ...current.profile, username: account.username } } : current));
    });
  };

  const storeHeadline = () => {
    const text = headline ?? '';
    const problem = headlineProblem(text);
    if (problem) return Alert.alert('Shorten your headline', problem);
    void run('headline', 'Couldn’t save your headline', async () => {
      const saved = await saveHeadline(text.trim());
      setHeadline(null);
      setData((current) => (current ? { ...current, profile: { ...current.profile, headline: saved.headline } } : current));
    });
  };

  const visibility = (patch: Partial<ProfileVisibility>) => {
    if (!data) return;
    const { isPublic, showGames, showCv, showStreak } = data.profile;
    const next = { isPublic, showGames, showCv, showStreak, ...patch };
    if (next.isPublic && !data.profile.adultConfirmed) {
      setBirth({ day: '', month: '', year: '' });
      return;
    }
    void run('visibility', 'Couldn’t change your profile', async () => {
      const profile = await saveProfileVisibility(next);
      setData((current) => (current ? { ...current, profile } : current));
    });
  };

  const checkAge = () => {
    if (!birth || !data) return;
    const date = birthDateFrom(birth.day, birth.month, birth.year);
    if ('error' in date) return Alert.alert('Check the date', date.error);
    void run('age', 'Couldn’t publish your profile', async () => {
      await confirmAge(date);
      const { showGames, showCv, showStreak } = data.profile;
      const profile = await saveProfileVisibility({ isPublic: true, showGames, showCv, showStreak });
      setBirth(null);
      setData((current) => (current ? { ...current, profile } : current));
    });
  };

  const remove = () => {
    if (!deleteConfirmed(confirmText)) return;
    setBusy('delete');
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
      .finally(() => setBusy(null));
  };

  const profile = data?.profile;
  const account = data?.account;
  const wait = account ? renameWait(account.usernameChangedAt, new Date()) : null;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Account" title="Account settings" />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={WEB} />

      {account && profile ? (
        <>
          <Card style={styles.card}>
            <Kicker>Username</Kicker>
            <Text style={[styles.body, { color: palette.text }]}>
              {account.username ? `You are ${account.username} on the boards, in the community and to friends.` : 'You haven’t picked a username yet.'}
            </Text>
            {wait && account.username ? <Text style={[styles.note, { color: palette.textSecondary }]}>{wait}</Text> : null}
            <Field
              variant="bare"
              label={account.username ? 'New username' : 'Username'}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              maxLength={20}
            />
            <Button
              label={account.username ? 'Change username' : 'Save username'}
              busy={busy === 'username'}
              disabled={!username.trim() || (!!wait && !!account.username)}
              onPress={rename}
            />
          </Card>

          <SectionHeader title="Public profile" />
          <Card style={styles.card}>
            <ToggleRow
              title="Public profile"
              subtitle={account.username ? `simplytk.com/u/${account.username}` : 'Pick a username first'}
              value={profile.isPublic}
              disabled={!account.username || busy === 'visibility'}
              onChange={(isPublic) => visibility({ isPublic })}
            />
            {birth ? (
              <View style={styles.form}>
                <Text style={[styles.note, { color: palette.textSecondary }]}>
                  Public profiles are for people aged 18 or over. Enter your date of birth to check. It isn’t stored.
                </Text>
                <View style={styles.dateRow}>
                  {(['day', 'month', 'year'] as const).map((part) => (
                    <View key={part} style={part === 'year' ? styles.year : styles.datePart}>
                      <Field
                        variant="bare"
                        label={part === 'day' ? 'Day' : part === 'month' ? 'Month' : 'Year'}
                        value={birth[part]}
                        onChangeText={(text) => setBirth({ ...birth, [part]: text })}
                        keyboardType="number-pad"
                        maxLength={part === 'year' ? 4 : 2}
                        autoCapitalize="none"
                      />
                    </View>
                  ))}
                </View>
                <Button label="Confirm and publish" busy={busy === 'age'} onPress={checkAge} />
                <Button variant="secondary" label="Not now" onPress={() => setBirth(null)} />
              </View>
            ) : null}
            <ToggleRow title="Show drill ranks" value={profile.showGames} disabled={busy === 'visibility'} onChange={(showGames) => visibility({ showGames })} />
            <ToggleRow title="Show CV rating" value={profile.showCv} disabled={busy === 'visibility'} onChange={(showCv) => visibility({ showCv })} />
            <ToggleRow title="Show streak" value={profile.showStreak} disabled={busy === 'visibility'} onChange={(showStreak) => visibility({ showStreak })} />
            {profile.isPublic && account.username ? (
              <Button
                variant="secondary"
                label="View your profile"
                onPress={() => router.push({ pathname: '/profile/[username]', params: { username: account.username! } })}
              />
            ) : null}
          </Card>

          <Card style={styles.card}>
            <Kicker>Headline</Kicker>
            <Field
              variant="bare"
              label="Headline"
              placeholder="Economics at UCL, aiming for IB"
              value={headline ?? profile.headline ?? ''}
              onChangeText={setHeadline}
              maxLength={HEADLINE_MAX}
            />
            <Button variant="secondary" label="Save headline" busy={busy === 'headline'} disabled={headline === null} onPress={storeHeadline} />
          </Card>

          <Card style={styles.card}>
            <Kicker>Links</Kicker>
            {PROFILE_LINK_PLATFORMS.map((platform) => (
              <LinkField
                key={platform.key}
                platform={platform}
                saved={profile.links.find((link) => link.platform === platform.key) ?? null}
                onChanged={() => void reload()}
              />
            ))}
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              A GitHub link is marked verified once your account is linked to GitHub on simplytk.com.
            </Text>
          </Card>

          <Group>
            {[
              <Row
                key="web"
                icon={{ ios: 'gearshape', android: 'settings' }}
                title="More settings"
                subtitle="Everything else, on simplytk.com"
                chevron
                onPress={() => openWebPage('/dashboard/settings', 'Account settings')}
              />,
            ]}
          </Group>

          <SectionHeader title="Delete account" />
          <Card style={styles.card}>
            <Text style={[styles.body, { color: palette.text }]}>
              This deletes your account and everything stored against it, on the app and on simplytk.com. It can’t be
              undone.
            </Text>
            <Field
              variant="bare"
              label={`Type ${DELETE_WORD} to confirm`}
              value={confirmText}
              onChangeText={setConfirmText}
              autoCapitalize="characters"
            />
            <Button label="Delete my account" busy={busy === 'delete'} disabled={!deleteConfirmed(confirmText)} onPress={remove} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

/** One profile link: type or paste it, save it, or take it off. */
function LinkField({
  platform,
  saved,
  onChanged,
}: {
  platform: (typeof PROFILE_LINK_PLATFORMS)[number];
  saved: { url: string; verified: boolean } | null;
  onChanged: () => void;
}) {
  const palette = usePalette();
  const [value, setValue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const text = value ?? saved?.url ?? '';

  async function change(work: () => Promise<unknown>) {
    setBusy(true);
    await (async () => {
      await work();
      setValue(null);
      onChanged();
    })()
      .catch((failure: unknown) => {
        alertFailure(`Couldn’t save your ${platform.label} link`, failure, WEB);
      })
      .finally(() => setBusy(false));
  }

  return (
    <View style={styles.form}>
      <Text style={[styles.label, { color: palette.text }]}>
        {platform.label}
        {saved?.verified ? <Text style={{ color: palette.textSecondary }}> · verified</Text> : null}
      </Text>
      <Field
        variant="bare"
        label={`${platform.label} link`}
        placeholder={platform.placeholder}
        value={text}
        onChangeText={setValue}
        autoCapitalize="none"
        keyboardType="url"
      />
      {value !== null && value.trim() ? (
        <Button variant="secondary" label={`Save ${platform.label}`} busy={busy} onPress={() => void change(() => saveProfileLink(platform.key, value.trim()))} />
      ) : saved ? (
        <Button variant="secondary" label={`Remove ${platform.label}`} busy={busy} onPress={() => void change(() => deleteProfileLink(platform.key))} />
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
    lineHeight: 21,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  form: {
    gap: Spacing.two,
  },
  dateRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  datePart: {
    flex: 1,
  },
  year: {
    flex: 1.5,
  },
});
