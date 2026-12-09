import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { PostCard } from '@/components/community';
import { LoadState, REFRESH_ERROR_TEXT } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Empty, GlassButton, Group, Row, Screen, SectionHeader, Segmented, Title } from '@/components/ui';
import { Spacing, Type } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { alertFailure } from '@/hooks/use-run';
import { communityGate, COMMUNITY_CATEGORIES, createLikeAnswers, withPendingVote, withVote } from '@/lib/community/feed';
import { openOutside, openRedirect } from '@/lib/open';
import { useSession } from '@/lib/session';
import { getCommunity, vote, type CommunityPost } from '@/lib/site-api';
import { DISCORD_INVITE_URL, SITE_ORIGIN } from '@/lib/site';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

type Sort = 'new' | 'top';

const WEB = { path: '/community', title: 'Community' };

/**
 * The website's Community destination: the feed of posts (simplytk.com/community), the way
 * into clans and friends, the weekly workshops, the Discord server and the WhatsApp group.
 * The Discord invite opens in the Discord app. The WhatsApp link goes through the site's
 * redirect, which keeps the invite out of the app, and opens outside; the site still lists it.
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
  // The server's answers to likes, for a load that started before a like finished.
  const [answers] = useState(createLikeAnswers);
  const { data: loaded, error, missing, refreshing, refresh, reload, setData } = useLoad(() => {
    const since = answers.since();
    return getCommunity(category, sort, 0).then((feed) => ({
      ...feed,
      posts: feed.posts.map((p) => answers.apply(p.id, p, since)),
      key,
    }));
  }, key);
  const data = loaded?.key === key ? loaded : undefined;
  const keyRef = useRef(key);
  useEffect(() => {
    keyRef.current = key;
  }, [key]);
  const now = new Date();
  // Posts whose like is on its way, so a double tap can't like and then unlike.
  const liking = useRef(new Set<string>());
  // What each like on its way asked for, drawn over the loaded posts, so a reload that lands
  // mid-like (a pull to refresh, or coming back to the tab) can't undo it on screen.
  const [pending, setPending] = useState<ReadonlyMap<string, boolean>>(() => new Map());

  // Tabs mount eagerly, so the splash waits for focus rather than mount.
  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const gate = communityGate(error);
  const posts = (data?.posts ?? []).map((p) => withPendingVote(p, pending.get(p.id)));

  async function loadMore() {
    if (!data) return;
    const started = data.key;
    const since = answers.since();
    setLoadingMore(true);
    // A promise chain, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const next = await getCommunity(category, sort, data.posts.length);
      setData((current) =>
        current && current.key === started
          ? {
              ...current,
              posts: [
                ...current.posts,
                ...next.posts.filter((p) => !current.posts.some((q) => q.id === p.id)).map((p) => answers.apply(p.id, p, since)),
              ],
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
    // Shown at once over whatever is loaded; the server's answer is then applied to the posts
    // on screen by then, reloaded or not, and a failure just drops what was shown.
    const settle = (voted: boolean | null) => {
      liking.current.delete(post.id);
      setPending((current) => {
        const next = new Map(current);
        next.delete(post.id);
        return next;
      });
      if (voted === null) return;
      // Kept too for a reload already on its way, whose answer may predate this one.
      answers.record(post.id, voted);
      setData((current) =>
        current ? { ...current, posts: current.posts.map((p) => (p.id === post.id ? withVote(p, voted) : p)) } : current,
      );
    };
    setPending((current) => new Map(current).set(post.id, !post.voted));
    void vote('post', post.id).then(
      ({ voted }) => settle(voted),
      (failure: unknown) => {
        settle(null);
        alertFailure('Couldn’t like that', failure, WEB);
      },
    );
  }

  const write = () =>
    router.push({ pathname: '/new-post', params: { staff: data?.viewer?.staff ? '1' : '0', category: category ?? '' } });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title
        title="Community"
        subtitle="Questions, wins and test notes from students applying for the same things."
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
            icon={{ ios: 'shield.fill', android: 'shield' }}
            tone="blue"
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
              tone="blue"
              title="Weekly workshops"
              subtitle="A live online workshop every week"
              chevron
              onPress={() => openWebPage('/workshops', 'Weekly workshops')}
            />
          ),
          <Row
            key="discord"
            icon={{ ios: 'bubble.left.and.bubble.right.fill', android: 'forum' }}
            tone="blue"
            title="Join our Discord"
            subtitle="Where the simplytk community talks"
            onPress={() => void openOutside(DISCORD_INVITE_URL, 'system')}
          />,
          <Row
            key="whatsapp"
            icon={{ ios: 'phone.bubble.fill', android: 'chat' }}
            tone="green"
            title="WhatsApp community"
            subtitle="The simplytk group chat"
            onPress={() => void openRedirect(`${SITE_ORIGIN}/api/public/whatsapp`)}
          />,
        ]}
      </Group>

      <View style={styles.filters}>
        <SectionHeader title="Posts" />
        {/* One category at a time: the site's text tabs, as its other single-choice filters. */}
        <Segmented
          options={[['all', 'All'] as const, ...COMMUNITY_CATEGORIES.map((c) => [c.slug, c.name] as const)]}
          value={category ?? 'all'}
          onChange={(slug) => setCategory(slug === 'all' ? null : slug)}
        />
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
    gap: Spacing.two,
  },
  posts: {
    gap: Spacing.three,
  },
  note: {
    ...Type.footnote,
  },
});
