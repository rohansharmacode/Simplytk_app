import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';


import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Hero, HeroStats, Kicker, onHero, Row, Screen, SectionHeader, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { clanNameProblem, clanPlaceLine, displayPoints, endsIn, inviteCodeFrom, inviteLink, tidyClanName } from '@/lib/community/clans';
import { shareLink } from '@/lib/open';
import { createClan, getClans, joinClan, leaveClan, previewClan } from '@/lib/site-api';
import { SITE_ORIGIN } from '@/lib/site';
import { hideSplash } from '@/lib/splash';

const message = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

/** The weekly clan tournament (simplytk.com/clans): your clan, the standings, start or join one. */
export default function ClansScreen() {
  const palette = usePalette();
  const router = useRouter();
  const params = useLocalSearchParams<{ join?: string }>();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getClans);
  const [board, setBoard] = useState<'week' | 'all'>('week');
  const [name, setName] = useState('');
  const [code, setCode] = useState(params.join ?? '');
  // An invite link opened the app: the clan is looked up straight away.
  const invited = inviteCodeFrom(params.join ?? '');
  const preview = useLoad(
    () => (invited ? previewClan(invited).then((clan) => ({ code: invited, ...clan })) : Promise.resolve(null)),
    invited ?? '',
  );
  // Undefined until the student looks a code up themselves.
  const [looked, setFound] = useState<{ code: string; name: string; members: number; full: boolean } | null>();
  const found = looked === undefined ? (preview.data ?? null) : looked;
  const [busy, setBusy] = useState<'create' | 'find' | 'join' | null>(null);
  const now = new Date();

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  async function find() {
    const parsed = inviteCodeFrom(code);
    if (!parsed) {
      Alert.alert('That isn’t an invite code', 'Paste the clan’s invite link, or its 8 character code.');
      return;
    }
    setBusy('find');
    // Promise chains, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      setFound({ code: parsed, ...(await previewClan(parsed)) });
    })()
      .catch((failure: unknown) => {
        setFound(null);
        Alert.alert('Couldn’t find that clan', message(failure));
      })
      .finally(() => setBusy(null));
  }

  async function join() {
    if (!found) return;
    setBusy('join');
    await (async () => {
      const joined = await joinClan(found.code);
      setFound(null);
      setCode('');
      Alert.alert(`You joined ${joined.name}`, 'Your ranked runs, daily challenges and 1v1 wins now score for it.');
      await reload();
    })()
      .catch((failure: unknown) => {
        Alert.alert('Couldn’t join the clan', message(failure));
      })
      .finally(() => setBusy(null));
  }

  async function create() {
    const problem = clanNameProblem(name);
    if (problem) {
      Alert.alert('Pick another name', problem);
      return;
    }
    setBusy('create');
    await (async () => {
      await createClan(tidyClanName(name));
      setName('');
      await reload();
    })()
      .catch((failure: unknown) => {
        Alert.alert('Couldn’t start the clan', message(failure));
      })
      .finally(() => setBusy(null));
  }

  function leave() {
    const clan = data?.clan;
    if (!clan) return;
    const last = clan.members.length <= 1;
    Alert.alert(
      `Leave ${clan.name}?`,
      last ? 'You are the last member, so the clan disbands.' : 'Points you scored this week stay with the clan.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveClan();
              await reload();
            } catch (failure) {
              Alert.alert('Couldn’t leave the clan', message(failure));
            }
          },
        },
      ],
    );
  }

  const clan = data?.clan ?? null;
  const yours = clan?.members.find((m) => m.isYou)?.points ?? 0;
  const rows = board === 'week' ? (data?.standings ?? []) : (data?.allTime ?? []);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Community" title="Clans" />

      <Hero>
        <Kicker color={onHero.secondary}>{data ? endsIn(data.endsAt, now) : 'The weekly tournament'}</Kicker>
        <Text style={styles.heroTitle}>{clan ? clan.name : 'Team up with up to twenty people'}</Text>
        <Text style={styles.heroBody}>
          {clan
            ? clanPlaceLine(clan.rank)
            : 'Ranked runs, daily challenges and 1v1 wins score for your clan. Each Monday the top three clans win quest points.'}
        </Text>
        {clan ? (
          <HeroStats
            stats={[
              { value: displayPoints(clan.points), label: 'Clan points' },
              { value: displayPoints(yours), label: 'Yours' },
              { value: String(clan.members.length), label: 'Members' },
            ]}
          />
        ) : null}
      </Hero>

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: '/clans', title: 'Clans' }} />

      {data && !data.available ? <Empty title="Clans aren’t open yet" body="Check back soon." /> : null}

      {data?.available && clan ? (
        <>
          <SectionHeader title="Members" count={clan.members.length} />
          <Group>
            {clan.members.map((member, index) => (
              <Row
                key={`${member.username ?? 'member'}-${index}`}
                icon={{ ios: 'person.fill', android: 'person' }}
                tone={member.isYou ? 'blue' : 'green'}
                title={`${member.username ?? 'A member'}${member.isYou ? ' (you)' : ''}`}
                subtitle={member.university ?? undefined}
                pill={{ label: `${displayPoints(member.points)} pts` }}
                onPress={
                  member.username
                    ? () => router.push({ pathname: '/profile/[username]', params: { username: member.username! } })
                    : undefined
                }
              />
            ))}
          </Group>
          <Card style={styles.card}>
            <Kicker>Invite code</Kicker>
            <Text style={[styles.code, Tabular, { color: palette.text }]}>{clan.inviteCode}</Text>
            <Button
              variant="secondary"
              label="Share the invite link"
              onPress={() =>
                void shareLink({ title: `Join ${clan.name} on simplytk`, url: inviteLink(SITE_ORIGIN, clan.inviteCode) })
              }
            />
            <Button variant="secondary" label="Leave the clan" onPress={leave} />
          </Card>
        </>
      ) : null}

      {data?.available && !clan ? (
        <>
          <Card style={styles.card}>
            <Kicker>Join with a code</Kicker>
            <Field
              variant="bare"
              label="Invite code or link"
              value={code}
              onChangeText={(text) => {
                setCode(text);
                setFound(null);
              }}
              autoCapitalize="none"
              onSubmitEditing={() => void find()}
            />
            {looked === undefined && invited && preview.error ? (
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                {`Couldn’t open that invite: ${preview.error}`}
              </Text>
            ) : null}
            {found ? (
              <>
                <Text style={[styles.body, { color: palette.text }]}>
                  {`${found.name} · ${found.members} ${found.members === 1 ? 'member' : 'members'}${found.full ? ' · full' : ''}`}
                </Text>
                <Button label={`Join ${found.name}`} busy={busy === 'join'} disabled={found.full} onPress={() => void join()} />
              </>
            ) : (
              <Button variant="secondary" label="Find clan" busy={busy === 'find'} disabled={!code.trim()} onPress={() => void find()} />
            )}
          </Card>
          <Card style={styles.card}>
            <Kicker>Start a clan</Kicker>
            <Field variant="bare" label="Clan name" value={name} onChangeText={setName} maxLength={24} autoCapitalize="words" />
            <Button label="Start clan" busy={busy === 'create'} disabled={!name.trim()} onPress={() => void create()} />
          </Card>
        </>
      ) : null}

      {data?.available ? (
        <View style={styles.standings}>
          <SectionHeader title="Standings" />
          <Segmented
            options={[
              ['week', 'This week'],
              ['all', 'All time'],
            ]}
            value={board}
            onChange={setBoard}
          />
          {rows.length ? (
            <Group>
              {rows.map((row) => (
                <Row
                  key={`${row.rank}-${row.name}`}
                  leading={<Text style={[styles.rank, Tabular, { color: palette.textSecondary }]}>{row.rank}</Text>}
                  title={`${row.name}${row.isYours ? ' (yours)' : ''}`}
                  subtitle={`${row.contributors} ${row.contributors === 1 ? 'scorer' : 'scorers'}`}
                  pill={{ label: `${displayPoints(row.points)} pts`, tone: row.isYours ? 'blue' : 'green' }}
                />
              ))}
            </Group>
          ) : (
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              {board === 'week' ? 'No clan has scored yet this week.' : 'No clan has scored yet.'}
            </Text>
          )}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroTitle: {
    color: onHero.text,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    gap: Spacing.three,
  },
  code: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 2,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  standings: {
    gap: Spacing.three,
  },
  rank: {
    width: 28,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
});
