import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ToggleRow } from '@/components/community';
import { PressableScale } from '@/components/pressable-scale';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Group, Kicker, Row, Screen, SectionHeader, Segmented, Title } from '@/components/ui';
import { AvatarGradients, Spacing, Type } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { alertFailure } from '@/hooks/use-run';
import {
  birthDateFrom,
  HEADLINE_MAX,
  headlineProblem,
  PROFILE_LINK_PLATFORMS,
  renameWait,
  sameUsername,
  USERNAME_MAX,
  usernameProblem,
} from '@/lib/community/account';
import { AVATAR_COLORS, AVATAR_GLYPHS, DISPLAY_NAME_MAX, cleanDisplayName, displayNameProblem, type AvatarChoice } from '@/lib/profile';
import { pickProfilePhoto } from '@/lib/profile-photo';
import { ProfileSaveError, refreshProfile, saveAvatar, saveDisplayName, savePhoto, useProfile } from '@/lib/profile-store';
import {
  confirmAge,
  deleteProfileLink,
  getAccount,
  getProfileSettings,
  saveHeadline,
  saveProfileLink,
  saveProfileVisibility,
  saveUsername,
  type ProfileVisibility,
} from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { APPEARANCE_OPTIONS, setAppearance, useAppearance } from '@/lib/appearance';
import { openWebPage } from '@/lib/web-pages';

const WEB = { path: '/dashboard/settings', title: 'Account settings' };

const loadSettings = () => Promise.all([getAccount(), getProfileSettings()]).then(([account, profile]) => ({ account, profile }));

/** A failed profile save, in its own words when it has some. */
function alertProfile(title: string, failure: unknown) {
  Alert.alert(title, failure instanceof ProfileSaveError ? failure.message : 'Something went wrong. Try again.');
}

/**
 * Account settings (simplytk.com/dashboard/settings): the picture and name, the username, the
 * public profile and its links, and deleting the account, which the App Store requires inside
 * the app. Every field writes where the site's account page does, so a change made in either
 * place shows in both.
 */
export default function AccountScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { data, error, missing, refreshing, refresh, reload, setData } = useLoad(loadSettings);
  const [username, setUsername] = useState('');
  const [headline, setHeadline] = useState<string | null>(null);
  const [birth, setBirth] = useState<{ day: string; month: string; year: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      // A picture or name changed on the website since this sign-in shows here too.
      void refreshProfile();
    }, []),
  );

  async function run(key: string, title: string, work: () => Promise<void>) {
    setBusy(key);
    // Promise chains, not try/finally: the React Compiler skips any function with a finally.
    await (async () => work())()
      .catch((failure: unknown) => {
        alertFailure(title, failure, WEB);
      })
      .finally(() => setBusy(null));
  }

  // The username and headline show as saved straight away; a refusal puts the old one back
  // and the typed text back in its field, with the site's reason.
  const rename = () => {
    const typed = username.trim();
    if (!data || sameUsername(data.account.username, typed)) return setUsername('');
    const problem = usernameProblem(typed);
    if (problem) return Alert.alert('Pick another username', problem);
    const before = data;
    setUsername('');
    setData({ ...before, account: { ...before.account, username: typed }, profile: { ...before.profile, username: typed } });
    void run('username', 'Couldn’t change your username', async () => {
      await (async () => {
        const account = await saveUsername(typed);
        setData((current) => (current ? { ...current, account, profile: { ...current.profile, username: account.username } } : current));
      })().catch((failure: unknown) => {
        setData((current) => (current ? { ...current, account: before.account, profile: { ...current.profile, username: before.profile.username } } : current));
        setUsername(typed);
        throw failure;
      });
    });
  };

  const storeHeadline = () => {
    const text = headline ?? '';
    const problem = headlineProblem(text);
    if (problem) return Alert.alert('Shorten your headline', problem);
    if (!data || text.trim() === (data.profile.headline ?? '')) return setHeadline(null);
    const before = data.profile.headline;
    setHeadline(null);
    setData((current) => (current ? { ...current, profile: { ...current.profile, headline: text.trim() || null } } : current));
    void run('headline', 'Couldn’t save your headline', async () => {
      await (async () => {
        const saved = await saveHeadline(text.trim());
        setData((current) => (current ? { ...current, profile: { ...current.profile, headline: saved.headline } } : current));
      })().catch((failure: unknown) => {
        setData((current) => (current ? { ...current, profile: { ...current.profile, headline: before } } : current));
        setHeadline(text);
        throw failure;
      });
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

  const profile = data?.profile;
  const account = data?.account;
  const wait = account ? renameWait(account.usernameChangedAt, new Date()) : null;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Account" title="Account settings" />

      <ProfileCard />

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
              maxLength={USERNAME_MAX}
            />
            <Button
              label={account.username ? 'Change username' : 'Save username'}
              busy={busy === 'username'}
              disabled={!username.trim() || sameUsername(account.username, username) || (!!wait && !!account.username)}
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

          <SectionHeader title="Appearance" />
          <AppearancePicker />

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
              <Row
                key="feedback"
                icon={{ ios: 'ladybug', android: 'bug_report' }}
                title="Report a bug or send feedback"
                chevron
                onPress={() => router.push({ pathname: '/feedback', params: { from: 'Account' } })}
              />,
            ]}
          </Group>

          <SectionHeader title="Delete account" />
          <Group>
            {[
              <Row
                key="delete"
                icon={{ ios: 'trash', android: 'delete' }}
                tone="red"
                title="Delete account…"
                subtitle="See what is deleted before you choose"
                chevron
                onPress={() => router.push('/delete-account')}
              />,
            ]}
          </Group>
        </>
      ) : null}
    </Screen>
  );
}

const COLOR_NAMES: Record<AvatarChoice['color'], string> = {
  blue: 'Blue',
  violet: 'Violet',
  rose: 'Rose',
  amber: 'Amber',
  emerald: 'Emerald',
  sky: 'Sky',
  slate: 'Slate',
  lime: 'Lime',
};

/**
 * The picture and the name, as the top of the site's account page: a photo from the phone,
 * or a colour with the initials or an emoji, and the name the site greets you by. Saved on the
 * account, so they follow the student to the website and to any phone.
 */
function ProfileCard() {
  const palette = usePalette();
  const profile = useProfile();
  const { avatar } = profile;
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const typedName = name ?? profile.displayName ?? '';
  const nameChanged = name !== null && cleanDisplayName(name) !== (profile.displayName ?? '');

  const choose = (next: AvatarChoice) => {
    void saveAvatar(next).catch((failure: unknown) => alertProfile('Couldn’t save your picture', failure));
  };

  async function uploadPhoto() {
    setUploading(true);
    await (async () => {
      const bytes = await pickProfilePhoto();
      if (bytes) await savePhoto(bytes);
    })()
      .catch((failure: unknown) => alertProfile('Couldn’t change your photo', failure))
      .finally(() => setUploading(false));
  }

  const storeName = () => {
    if (name === null) return;
    const problem = displayNameProblem(name);
    if (problem) return Alert.alert('Check your name', problem);
    const typed = name;
    setName(null);
    void saveDisplayName(typed).catch((failure: unknown) => {
      setName(typed);
      alertProfile('Couldn’t save your name', failure);
    });
  };

  return (
    <Card style={styles.card}>
      <Kicker>Picture</Kicker>
      <View style={styles.pictureRow}>
        <Avatar choice={avatar} initials={profile.initials} size={72} />
        <View style={styles.pictureActions}>
          <Button variant="secondary" label={avatar.image ? 'Change photo' : 'Choose a photo'} busy={uploading} onPress={() => void uploadPhoto()} />
          {avatar.image ? (
            <Button variant="secondary" label="Remove photo" disabled={uploading} onPress={() => choose({ ...avatar, image: null })} />
          ) : null}
        </View>
      </View>
      <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel="Colour">
        {AVATAR_COLORS.map((color) => {
          const on = !avatar.image && avatar.color === color;
          return (
            <PressableScale
              key={color}
              accessibilityRole="radio"
              accessibilityLabel={COLOR_NAMES[color]}
              accessibilityState={{ selected: on, disabled: uploading }}
              disabled={uploading}
              haptic
              hitSlop={4}
              onPress={() => choose({ ...avatar, color, image: null })}
              style={[styles.swatch, on && { borderColor: palette.tint }, uploading && styles.swatchBusy]}>
              <View style={[styles.swatchFill, { backgroundColor: AvatarGradients[color][0] }]} />
            </PressableScale>
          );
        })}
      </View>
      <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel="Picture">
        {[null, ...AVATAR_GLYPHS].map((glyph) => {
          const on = !avatar.image && avatar.glyph === glyph;
          return (
            <PressableScale
              key={glyph ?? 'initials'}
              accessibilityRole="radio"
              accessibilityLabel={glyph ?? 'Your initials'}
              accessibilityState={{ selected: on, disabled: uploading }}
              disabled={uploading}
              haptic
              hitSlop={4}
              onPress={() => choose({ ...avatar, glyph, image: null })}
              style={[styles.swatch, { backgroundColor: on ? palette.tintSoft : palette.raised }, uploading && styles.swatchBusy]}>
              <Text style={[glyph ? styles.glyph : styles.initials, { color: palette.text }]}>{glyph ?? profile.initials}</Text>
            </PressableScale>
          );
        })}
      </View>

      <Field
        label="Name"
        placeholder="Your name"
        hint="Only you see your name. The boards and the community show your username."
        value={typedName}
        onChangeText={setName}
        autoCapitalize="words"
        maxLength={DISPLAY_NAME_MAX}
        onSubmitEditing={storeName}
      />
      <Button variant="secondary" label="Save name" disabled={!nameChanged} onPress={storeName} />
    </Card>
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
    ...Type.subhead,
  },
  note: {
    ...Type.footnote,
  },
  label: {
    ...Type.subhead,
    fontWeight: '600',
  },
  pictureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  pictureActions: {
    flex: 1,
    gap: Spacing.two,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchBusy: { opacity: 0.5 },
  swatchFill: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  glyph: {
    ...Type.title3,
  },
  initials: {
    ...Type.footnote,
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

/** Light, Dark or Auto (the phone's setting). Saved on this phone. */
function AppearancePicker() {
  const appearance = useAppearance();
  return <Segmented options={APPEARANCE_OPTIONS} value={appearance} onChange={setAppearance} />;
}
