import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { PostCard } from '@/components/community';
import { LoadState, REFRESH_ERROR_TEXT } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Chip, Empty, GlassButton, Group, Row, Screen, SectionHeader, Segmented, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { alertFailure } from '@/hooks/use-run';
import { communityGate, COMMUNITY_CATEGORIES, withVote } from '@/lib/community/feed';
import { openOutside } from '@/lib/open';
import { useSession } from '@/lib/session';
import { getCommunity, vote, type CommunityPost } from '@/lib/site-api';
import { SITE_ORIGIN } from '@/lib/site';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

type Sort = 'new' | 'top';

const WEB = { path: '/community', title: 'Community' };

/**
 * The website's Community destination: the feed of posts (simplytk.com/community), the way
 * into clans and friends, the weekly workshops and the WhatsApp group. The WhatsApp link
 * goes through the site's redirect, which keeps the invite out of the app, and opens outside.
 * Workshops are part of simplytk+, and the iOS app sells nothing, so iOS leaves them out.
 */
export default function CommunityScreen() {
  const palette = usePalette();
  const session = useSession();
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('new');
  const [loadingMore, setLoadingMore] = useState(false);
  const key = `${category ?? ''}|${sort}`;
  // Each page carries the filter it was loaded for, so a page for an old filter is never shown
  // or added to under a new one.
  const { data: loaded, error, missing, refreshing, refresh, reload, setData } = useLoad(
    () => getCommunity(category, sort, 0).then((feed) => ({ ...feed, key })),
    key,
  );
  const data = loaded?.key === key ? loaded : undefined;
  const keyRef = useRef(key);
  useEffect(() => {
    keyRef.current = key;
  }, [key]);
  const now = new Date();
  // Posts whose like is on its way, so a double tap can't like and then unlike.
  const liking = useRef(new Set<string>());

  // Tabs mount eagerly, so the splash waits for focus rather than mount.
  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const gate = communityGate(error);
  const posts = data?.posts ?? [];

  async function loadMore() {
    if (!data) return;
    const started = data.key;
    setLoadingMore(true);
    // A promise chain, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const next = await getCommunity(category, sort, data.posts.length);
      setData((current) =>
        current && current.key === started
          ? {
              ...current,
              posts: [...current.posts, ...next.posts.filter((p) => !current.posts.some((q) => q.id === p.id))],
              hasMore: next.hasMore,
            }
          : current,
      );
    })()
      .catch((failure: unknown) => {
        if (keyRef.current !== started) return;
        alertFailure('Couldn’t load more posts', failure, WEB);
      })
      .finally(() => setLoadingMore(false));
  }

  function like(post: CommunityPost) {
    if (liking.current.has(post.id)) return;
    liking.current.add(post.id);
    const show = (voted: boolean) =>
      setData((current) =>
        current ? { ...current, posts: current.posts.map((p) => (p.id === post.id ? withVote(p, voted) : p)) } : current,
      );
    // Shown at once; the server's answer settles it, and a failure puts it back.
    const wanted = !post.voted;
    show(wanted);
    void vote('post', post.id)
      .then(
        ({ voted }) => show(voted),
        (failure: unknown) => {
          show(!wanted);
          alertFailure('Couldn’t like that', failure, WEB);
        },
      )
      .finally(() => liking.current.delete(post.id));
  }

  const write = () =>
    router.push({ pathname: '/new-post', params: { staff: data?.viewer?.staff ? '1' : '0', category: category ?? '' } });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title
        eyebrow="simplytk"
        title="Community"
        actions={
          data?.available ? (
            <GlassButton icon={{ ios: 'square.and.pencil', android: 'edit_square' }} label="Write a post" onPress={write} />
          ) : undefined
        }
      />
      <Group>
        {[
          <Row
            key="clans"
            icon={{ ios: 'shield.lefthalf.filled', android: 'shield' }}
            tone="amber"
            title="Clans"
            subtitle="Team up and win the weekly tournament"
            chevron
            onPress={() => router.push('/clans')}
          />,
          <Row
            key="friends"
            icon={{ ios: 'person.2.fill', android: 'group' }}
            tone="blue"
            title="Friends"
            subtitle="See how your friends’ applications are going"
            chevron
            onPress={() => router.push('/friends')}
          />,
          Platform.OS === 'ios' ? null : (
            <Row
              key="workshops"
              icon={{ ios: 'calendar', android: 'event' }}
              tone="green"
              title="Weekly workshops"
              subtitle="A live online workshop every week"
              chevron
              onPress={() => openWebPage('/workshops', 'Weekly workshops')}
            />
          ),
          <Row
            key="whatsapp"
            icon={{ ios: 'phone.bubble.fill', android: 'chat' }}
            tone="green"
            title="WhatsApp community"
            subtitle="The simplytk group chat"
            onPress={() => void openOutside(`${SITE_ORIGIN}/api/public/whatsapp`, 'browser')}
          />,
        ]}
      </Group>

      <View style={styles.filters}>
        <SectionHeader title="Posts" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipRow}>
        <Chip label="All" selected={category === null} onPress={() => setCategory(null)} />
        {COMMUNITY_CATEGORIES.map((c) => (
          <Chip key={c.slug} label={c.name} selected={category === c.slug} onPress={() => setCategory(c.slug)} />
        ))}
      </ScrollView>
      <Segmented
        options={[
          ['new', 'Newest'],
          ['top', 'Top'],
        ]}
        value={sort}
        onChange={setSort}
      />
      </View>

      {gate === 'email' ? (
        session && !session.user.email ? (
          <Empty
            title="Posting needs an email address"
            body="You signed in with your phone number, and the community needs an account with a confirmed email. Sign in with your email instead, or ask the simplytk team to add one to your account."
            action={<Button label="Contact the simplytk team" onPress={() => router.push('/contact')} />}
          />
        ) : (
          <Empty
            title="Confirm your email first"
            body="Check your inbox for the confirmation email, then try again."
            action={<Button variant="secondary" label="Try again" onPress={refresh} />}
          />
        )
      ) : gate === 'username' ? (
        <Empty
          title="Pick a username first"
          body="Your username is what other students see on your posts and comments."
          action={<Button label="Pick a username" onPress={() => router.push('/account')} />}
        />
      ) : (
        <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={WEB} />
      )}

      {data && error && !missing && !gate ? (
        <Text style={[styles.note, { color: palette.danger }]}>{REFRESH_ERROR_TEXT}</Text>
      ) : null}

      {data && !gate ? (
        !data.available ? (
          <Empty title="The community isn’t open yet" body="Check back soon." />
        ) : posts.length === 0 ? (
          <Empty
            title="No posts here yet"
            body="Start the conversation."
            action={<Button label="Write a post" onPress={write} />}
          />
        ) : (
          <View style={styles.posts}>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                now={now}
                onOpen={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}
                onAuthor={() => router.push({ pathname: '/profile/[username]', params: { username: post.author.username } })}
                onLike={() => like(post)}
              />
            ))}
            {data.hasMore ? (
              <Button variant="secondary" label="Load more posts" busy={loadingMore} onPress={() => void loadMore()} />
            ) : null}
          </View>
        )
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    gap: Spacing.three,
  },
  chipRow: {
    marginHorizontal: -Spacing.four,
    flexGrow: 0,
  },
  chips: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  posts: {
    gap: Spacing.three,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
});
