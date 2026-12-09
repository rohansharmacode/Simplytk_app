import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, Platform, StyleSheet, View, type AlertButton } from 'react-native';


import { Field } from '@/components/field';
import { LoadState, REFRESH_ERROR_TEXT } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Kicker, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { alertFailure } from '@/hooks/use-run';
import { countsLine, MAX_PINS, pinnedCount, requestSentMessage, searchTerm, sortFriends } from '@/lib/community/friends';
import {
  addFriend,
  getFriends,
  pinFriend,
  removeFriend,
  respondFriend,
  searchUsers,
  type FriendSummary,
} from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

const PERSON = { ios: 'person.fill', android: 'person' } as const;
const WEB = { path: '/dashboard/friends', title: 'Friends' };

/**
 * A choice of up to three actions. Android shows three buttons at most and drops the rest,
 * so with three it has no Cancel button and closes on a tap outside or Back instead.
 */
function choose(title: string, body: string | undefined, options: AlertButton[]) {
  if (Platform.OS === 'android' && options.length >= 3) {
    Alert.alert(title, body, options.slice(0, 3), { cancelable: true });
  } else {
    Alert.alert(title, body, [...options, { text: 'Cancel', style: 'cancel' }], { cancelable: true });
  }
}

/** Friends (simplytk.com/dashboard/friends): requests, search by username, pin and remove. */
export default function FriendsScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { data, error, missing, refreshing, refresh, reload } = useLoad(getFriends);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ userId: string; username: string }[] | null>(null);
  const [searching, setSearching] = useState(false);
  // The username whose request is on its way, so a double tap sends one request.
  const [adding, setAdding] = useState<string | null>(null);
  const addingRef = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const profile = (username: string) => router.push({ pathname: '/profile/[username]', params: { username } });

  /** Runs a change, then reloads; failures say why. */
  async function act(title: string, run: () => Promise<unknown>) {
    try {
      await run();
      await reload();
    } catch (failure) {
      alertFailure(title, failure, WEB);
    }
  }

  async function search() {
    const term = searchTerm(query);
    if (!term) {
      Alert.alert('Type a bit more', 'Search with at least two letters of their username.');
      return;
    }
    setSearching(true);
    // Promise chains, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      setResults((await searchUsers(term)).results);
    })()
      .catch((failure: unknown) => {
        alertFailure('Couldn’t search', failure, WEB);
      })
      .finally(() => setSearching(false));
  }

  async function add(username: string) {
    if (addingRef.current) return;
    addingRef.current = username;
    setAdding(username);
    await (async () => {
      const { status } = await addFriend(username);
      Alert.alert(requestSentMessage(username, status));
      setResults(null);
      setQuery('');
      await reload();
    })()
      .catch((failure: unknown) => {
        alertFailure('Couldn’t send the request', failure, WEB);
      })
      .finally(() => {
        addingRef.current = null;
        setAdding(null);
      });
  }

  function manage(friend: FriendSummary, pins: number) {
    const canPin = friend.pinned || pins < MAX_PINS;
    choose(friend.username, undefined, [
      { text: 'View profile', onPress: () => profile(friend.username) },
      ...(canPin
        ? [
            {
              text: friend.pinned ? 'Unpin' : 'Pin to the top',
              onPress: () => void act('Couldn’t change the pin', () => pinFriend(friend.userId, !friend.pinned)),
            },
          ]
        : []),
      {
        text: 'Remove friend',
        style: 'destructive' as const,
        onPress: () => void act('Couldn’t remove them', () => removeFriend(friend.userId)),
      },
    ]);
  }

  const friends = sortFriends(data?.friends ?? []);
  const pins = pinnedCount(friends);
  const known = new Set([
    ...(data?.friends ?? []).map((f) => f.userId),
    ...(data?.incoming ?? []).map((r) => r.userId),
    ...(data?.outgoing ?? []).map((r) => r.userId),
  ]);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Community" title="Friends" />

      <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={WEB} />

      {data && error && !missing ? <Text style={[styles.note, { color: palette.danger }]}>{REFRESH_ERROR_TEXT}</Text> : null}

      {data && !data.me.username ? (
        <Empty
          title="Pick a username first"
          body="Friends find you by your username."
          action={<Button label="Pick a username" onPress={() => router.push('/account')} />}
        />
      ) : null}

      {data?.me.username ? (
        <>
          <Card style={styles.card}>
            <Kicker>Add a friend</Kicker>
            <Field variant="bare" label="Search usernames" value={query} onChangeText={setQuery} autoCapitalize="none" onSubmitEditing={() => void search()} />
            <Button variant="secondary" label="Search" busy={searching} disabled={!query.trim()} onPress={() => void search()} />
            {results ? (
              results.length ? (
                <View style={styles.results}>
                  {results.map((result) => (
                    <Row
                      key={result.userId}
                      icon={PERSON}
                      title={result.username}
                      pill={
                        known.has(result.userId)
                          ? undefined
                          : adding === result.username
                            ? { label: 'Sending', onPress: () => {} }
                            : { label: 'Add', onPress: () => void add(result.username) }
                      }
                      // "Sending" does nothing, so it isn't offered as an action.
                      actions={adding === result.username ? [] : undefined}
                      onPress={() => profile(result.username)}
                    />
                  ))}
                </View>
              ) : (
                <Text style={[styles.note, { color: palette.textSecondary }]}>Nobody has a username starting with that.</Text>
              )
            ) : null}
          </Card>

          {data.incoming.length ? (
            <>
              <SectionHeader title="Requests" count={data.incoming.length} />
              <Group>
                {data.incoming.map((request) => (
                  <Row
                    key={request.userId}
                    icon={PERSON}
                    tone="amber"
                    title={request.username}
                    subtitle="Wants to be friends"
                    pill={{
                      label: 'Accept',
                      tone: 'green',
                      onPress: () => void act('Couldn’t accept', () => respondFriend(request.userId, true)),
                    }}
                    onPress={() =>
                      choose(request.username, 'Wants to be friends.', [
                        { text: 'Accept', onPress: () => void act('Couldn’t accept', () => respondFriend(request.userId, true)) },
                        {
                          text: 'Decline',
                          style: 'destructive',
                          onPress: () => void act('Couldn’t decline', () => respondFriend(request.userId, false)),
                        },
                        { text: 'View profile', onPress: () => profile(request.username) },
                      ])
                    }
                  />
                ))}
              </Group>
            </>
          ) : null}

          <SectionHeader title="Your friends" count={friends.length} />
          {friends.length ? (
            <Group>
              {friends.map((friend) => (
                <Row
                  key={friend.userId}
                  icon={PERSON}
                  tone={friend.pinned ? 'blue' : 'green'}
                  title={friend.username}
                  subtitle={countsLine(friend.counts)}
                  pill={friend.pinned ? { label: 'Pinned' } : undefined}
                  chevron
                  onPress={() => manage(friend, pins)}
                />
              ))}
            </Group>
          ) : (
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              No friends yet. Search for someone’s username to send a request.
            </Text>
          )}

          {data.outgoing.length ? (
            <>
              <SectionHeader title="Sent" count={data.outgoing.length} />
              <Group>
                {data.outgoing.map((request) => (
                  <Row
                    key={request.userId}
                    icon={PERSON}
                    title={request.username}
                    subtitle="Waiting for them to accept"
                    pill={{
                      label: 'Withdraw',
                      tone: 'red',
                      onPress: () =>
                        Alert.alert(`Withdraw your request to ${request.username}?`, undefined, [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Withdraw',
                            style: 'destructive',
                            onPress: () => void act('Couldn’t withdraw it', () => removeFriend(request.userId)),
                          },
                        ]),
                    }}
                    onPress={() => profile(request.username)}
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
    gap: Spacing.three,
  },
  results: {
    marginHorizontal: -Spacing.four,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
});
