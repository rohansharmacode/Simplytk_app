import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet } from 'react-native';

import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Kicker, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { alertFailure } from '@/hooks/use-run';
import { gamesLine, isEmptyProfile, isNoProfile, joinedLine } from '@/lib/community/account';
import { blockPrompt, memberIdFor, requestSentMessage } from '@/lib/community/friends';
import { openOutside } from '@/lib/open';
import { addFriend, blockMember, getFriends, getPublicProfile, searchUsers } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

/** Someone's public profile (simplytk.com/u/<username>): drill ranks, CV band, streak, links, and Block. */
export default function ProfileScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { username } = useLocalSearchParams<{ username: string }>();
  const { data, error, missing, refreshing, refresh } = useLoad(() => getPublicProfile(username), username);
  // The profile says nothing about the viewer, so the friends list tells whether this is them
  // or someone they're already friends with (or have a request with).
  const friends = useLoad(getFriends);
  const [adding, setAdding] = useState(false);
  const [sent, setSent] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const same = (name: string | null | undefined) => !!name && name.toLowerCase() === username?.toLowerCase();
  const isMe = !!friends.data && same(friends.data.me.username);
  const known =
    !!friends.data &&
    (isMe ||
      [...friends.data.friends, ...friends.data.incoming, ...friends.data.outgoing].some((f) => same(f.username)));
  // Waits for the friends list, but a failed one still leaves the button.
  const canAdd = !sent && !known && (!!friends.data || !!friends.error);

  useFocusEffect(useCallback(() => hideSplash(), []));

  async function befriend() {
    if (adding) return;
    setAdding(true);
    // A promise chain, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const { status } = await addFriend(username);
      setSent(true);
      Alert.alert(requestSentMessage(username, status));
    })()
      .catch((failure: unknown) => {
        alertFailure('Couldn’t send the request', failure, { path: `/u/${username}`, title: username });
      })
      .finally(() => setAdding(false));
  }

  function block() {
    if (blocking) return;
    const { title, message } = blockPrompt(username);
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: () => {
          setBlocking(true);
          // The profile has no user id, so the exact username in a search finds it.
          void (async () => {
            const userId = memberIdFor((await searchUsers(username)).results, username);
            if (!userId) throw new Error(`Couldn’t find ${username}. Try again later.`);
            await blockMember(userId);
            router.back();
          })()
            .catch((failure: unknown) => {
              alertFailure(`Couldn’t block ${username}`, failure, { path: `/u/${username}`, title: username });
            })
            .finally(() => setBlocking(false));
        },
      },
    ]);
  }

  const joined = data ? joinedLine(data.joined) : null;
  const subtitle = data ? [data.headline, data.university, joined].filter(Boolean).join(' · ') : undefined;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Profile" title={username} subtitle={subtitle || undefined} />

      {isNoProfile(error) && !data ? (
        <Empty title="No public profile" body={`${username} hasn’t made their profile public.`} />
      ) : (
        <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: `/u/${username}`, title: username }} />
      )}

      {data ? (
        <>
          {canAdd ? <Button variant="secondary" label="Add friend" busy={adding} onPress={() => void befriend()} /> : null}
          {isMe ? null : (
            <Button variant="secondary" label="Block" busy={blocking} onPress={block} />
          )}

          {isEmptyProfile(data) ? (
            <Empty mascot={false} title="Nothing here yet" body={`${data.username} hasn’t played a ranked drill or added anything to show.`} />
          ) : null}

          {data.games ? (
            <>
              <SectionHeader title="Aptitude drills" />
              <Card style={styles.card}>
                <Text style={[styles.body, { color: palette.text }]}>{gamesLine(data.games)}</Text>
              </Card>
              {data.games.best.length ? (
                <Group>
                  {data.games.best.map((game) => (
                    <Row
                      key={game.key}
                      icon={{ ios: 'stopwatch', android: 'timer' }}
                      tone="green"
                      title={game.label}
                      subtitle={`${game.players.toLocaleString('en-GB')} players`}
                      pill={{ label: `${game.points}/1000` }}
                      chevron
                      onPress={() => openSitePath(game.path, game.label)}
                    />
                  ))}
                </Group>
              ) : null}
            </>
          ) : null}

          {data.cv || data.streak ? (
            <Card style={styles.card}>
              {data.cv ? (
                <>
                  <Kicker>CV rating</Kicker>
                  <Text style={[styles.big, { color: palette.text }]}>{data.cv.label}</Text>
                  <Text style={[styles.body, { color: palette.textSecondary }]}>{`Scored ${data.cv.range}`}</Text>
                </>
              ) : null}
              {data.streak ? (
                <>
                  <Kicker>Daily challenge</Kicker>
                  <Text style={[styles.big, { color: palette.text }]}>
                    {`${data.streak.current} day streak`}
                  </Text>
                  <Text style={[styles.body, { color: palette.textSecondary }]}>
                    {`${data.streak.activeDays} ${data.streak.activeDays === 1 ? 'day' : 'days'} played`}
                  </Text>
                </>
              ) : null}
            </Card>
          ) : null}

          {data.links.length ? (
            <>
              <SectionHeader title="Links" />
              <Group>
                {data.links.map((link) => (
                  <Row
                    key={link.platform}
                    icon={{ ios: 'link', android: 'link' }}
                    title={link.label}
                    subtitle={link.verified ? `${link.url} · verified` : link.url}
                    onPress={() => void openOutside(link.url, 'browser')}
                  />
                ))}
              </Group>
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  big: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
});
