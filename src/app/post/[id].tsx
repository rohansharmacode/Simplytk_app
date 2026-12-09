import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, StyleSheet, View } from 'react-native';

import { Action, CommentItem, LikeAction, PostCard, ReportForm } from '@/components/community';
import { Field } from '@/components/field';
import { LoadState, REFRESH_ERROR_TEXT } from '@/components/load-state';
import { Text, TextInput } from '@/components/text';
import { Button, Card, Empty, Kicker, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing, Type } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { alertFailure } from '@/hooks/use-run';
import { afterSend, getCommentDraft, setCommentDraft } from '@/lib/community/drafts';
import { blockPrompt } from '@/lib/community/friends';
import { categoryName, commentProblem, communityGate, createLikeAnswers, reportProblem, sentMessage, threadComments, withPendingVote, withVote } from '@/lib/community/feed';
import {
  blockMember,
  createComment,
  getPost,
  removeOwn,
  report,
  vote,
  type CommunityAuthor,
  type CommunityTarget,
} from '@/lib/site-api';
import { useSession } from '@/lib/session';
import { hideSplash } from '@/lib/splash';

/** One community post with its comments: like, reply, report, block, and take down your own. */
export default function PostScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  const [answers] = useState(createLikeAnswers);
  const { data, error, missing, refreshing, refresh, reload, setData } = useLoad(() => {
    const since = answers.since();
    return getPost(id).then((loaded) => ({
      ...loaded,
      post: loaded.post ? answers.apply(`post:${loaded.post.id}`, loaded.post, since) : null,
      comments: loaded.comments.map((c) => answers.apply(`comment:${c.id}`, c, since)),
    }));
  }, id);
  const web = { path: `/community/${id}`, title: 'Community' };
  // A half-written comment outlives a back swipe in the drafts store and is back when the
  // post opens again; sending it clears it.
  const [draft, setDraftText] = useState(() => getCommentDraft(id));
  const setDraft = (text: string) => {
    setDraftText(text);
    setCommentDraft(id, text);
  };
  // Likes on their way, by "post:id" or "comment:id", so a double tap can't like then unlike.
  const liking = useRef(new Set<string>());
  // What each like on its way asked for, drawn over the loaded data, so a reload that lands
  // mid-like (after a comment is sent, or a pull to refresh) can't undo it on screen.
  const [pending, setPending] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  const box = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [replyTo, setReplyTo] = useState<{ id: string; username: string } | null>(null);
  const [sending, setSending] = useState(false);
  // Set at once on the first tap, before the busy button has drawn, so a quick second tap
  // can't send the same comment again.
  const sendingNow = useRef(false);
  const [reporting, setReporting] = useState<{ target: CommunityTarget; id: string } | null>(null);
  const [reason, setReason] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const now = new Date();

  useFocusEffect(useCallback(() => hideSplash(), []));

  const post = data?.post ? withPendingVote(data.post, pending.get(`post:${data.post.id}`)) : null;
  const viewer = data?.viewer ?? null;
  const gate = communityGate(error);
  const profile = (author: CommunityAuthor) =>
    router.push({ pathname: '/profile/[username]', params: { username: author.username } });

  function like(target: CommunityTarget, itemId: string, votedNow: boolean) {
    const key = `${target}:${itemId}`;
    if (liking.current.has(key)) return;
    liking.current.add(key);
    // Shown at once over whatever is loaded; the server's answer is then applied to the data
    // on screen by then, reloaded or not, and a failure just drops what was shown.
    const settle = (voted: boolean | null) => {
      liking.current.delete(key);
      setPending((current) => {
        const next = new Map(current);
        next.delete(key);
        return next;
      });
      if (voted === null) return;
      // Kept too for a reload already on its way, whose answer may predate this one.
      answers.record(key, voted);
      setData((current) => {
        if (!current?.post) return current;
        if (target === 'post') return { ...current, post: withVote(current.post, voted) };
        return { ...current, comments: current.comments.map((c) => (c.id === itemId ? withVote(c, voted) : c)) };
      });
    };
    setPending((current) => new Map(current).set(key, !votedNow));
    void vote(target, itemId).then(
      ({ voted }) => settle(voted),
      (failure: unknown) => {
        settle(null);
        alertFailure('Couldn’t like that', failure, web);
      },
    );
  }

  // The box remounts under the comment, so focus it once that render is on screen.
  useEffect(() => {
    if (replyTo) box.current?.focus();
  }, [replyTo]);

  function reply(to: { id: string; username: string }) {
    setReplyTo(to);
    AccessibilityInfo.announceForAccessibility(`Replying to ${to.username}. The reply box is under their comment.`);
  }

  async function send() {
    if (sendingNow.current) return;
    const problem = commentProblem(draft);
    if (problem) {
      Alert.alert('Can’t post that yet', problem);
      return;
    }
    sendingNow.current = true;
    setSending(true);
    // Promise chains, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const sent = draft;
      const { held } = await createComment(id, sent.trim(), replyTo?.id ?? null);
      // Keep anything typed while it was sending, but not the sent text: the store holds the
      // box's latest text.
      setDraft(afterSend(getCommentDraft(id), sent));
      setReplyTo(null);
      const note = sentMessage(held, 'comment');
      if (note) Alert.alert('Comment sent', note);
      await reload();
    })()
      .catch((failure: unknown) => {
        alertFailure('Couldn’t post your comment', failure, web);
      })
      .finally(() => {
        sendingNow.current = false;
        setSending(false);
      });
  }

  async function sendReport() {
    if (!reporting) return;
    const problem = reportProblem(reason);
    if (problem) {
      Alert.alert('Can’t send that yet', problem);
      return;
    }
    setReportBusy(true);
    await (async () => {
      await report(reporting.target, reporting.id, reason.trim());
      setReporting(null);
      setReason('');
      Alert.alert('Thanks for reporting it', 'The simplytk team will take a look.');
    })()
      .catch((failure: unknown) => {
        alertFailure('Couldn’t send the report', failure, web);
      })
      .finally(() => setReportBusy(false));
  }

  function remove(target: CommunityTarget, itemId: string) {
    Alert.alert(target === 'post' ? 'Delete your post?' : 'Delete your comment?', 'Nobody will see it after this.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeOwn(target, itemId);
            if (target === 'post') router.back();
            else await reload();
          } catch (failure) {
            alertFailure('Couldn’t delete it', failure, web);
          }
        },
      },
    ]);
  }

  /**
   * Blocks an author after a confirm. Their post closes (the site answers it as gone from now
   * on); a commenter's comments go on reload.
   */
  function block(author: CommunityAuthor) {
    const { title, message } = blockPrompt(author.username);
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          try {
            await blockMember(author.userId);
            // The feed reloads when it is back in focus, without their posts.
            if (author.userId === post?.author.userId) router.back();
            else await reload();
          } catch (failure) {
            alertFailure(`Couldn’t block ${author.username}`, failure, web);
          }
        },
      },
    ]);
  }

  const startReport = (target: CommunityTarget, itemId: string) => {
    setReason('');
    setReporting({ target, id: itemId });
  };
  const reportForm = (target: CommunityTarget, itemId: string) =>
    reporting?.target === target && reporting.id === itemId ? (
      <ReportForm reason={reason} onChange={setReason} onSend={() => void sendReport()} onCancel={() => setReporting(null)} busy={reportBusy} />
    ) : null;

  const comments = threadComments((data?.comments ?? []).map((c) => withPendingVote(c, pending.get(`comment:${c.id}`))));
  // The reply box sits under the comment being answered, where the Reply was tapped.
  const replyInline = !!replyTo && comments.some((c) => c.id === replyTo.id);
  const composerFields = (
    <>
      {replyTo ? (
        <View style={styles.replying}>
          <Kicker>{`Replying to ${replyTo.username}`}</Kicker>
          <Action label="Cancel" accessibilityLabel="Cancel the reply" onPress={() => setReplyTo(null)} />
        </View>
      ) : null}
      <Field
        ref={box}
        variant="bare"
        label={replyTo ? `Your reply to ${replyTo.username}` : 'Your comment'}
        placeholder={replyTo ? 'Write a reply' : 'Add a comment'}
        value={draft}
        onChangeText={setDraft}
        multiline
        minHeight={replyTo ? 88 : undefined}
        maxLength={2000}
      />
      <Button label={replyTo ? 'Send reply' : 'Comment'} busy={sending} disabled={!draft.trim()} onPress={() => void send()} />
    </>
  );

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Community" title={post ? categoryName(post.category) : 'Post'} />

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
        <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={web} />
      )}

      {data && error && !missing && !gate ? (
        <Text style={[styles.note, { color: palette.danger }]}>{REFRESH_ERROR_TEXT}</Text>
      ) : null}

      {data && !post ? <Empty title="That post is gone" body="It may have been deleted." /> : null}

      {post ? (
        <>
          <PostCard post={post} now={now} full onAuthor={() => profile(post.author)} onLike={() => like('post', post.id, post.voted)}>
            {viewer?.userId === post.author.userId ? (
              <Action label="Delete" onPress={() => remove('post', post.id)} accessibilityLabel="Delete your post" />
            ) : (
              <>
                <Action label="Report" onPress={() => startReport('post', post.id)} accessibilityLabel="Report this post" />
                <Action label="Block" onPress={() => block(post.author)} accessibilityLabel={`Block ${post.author.username}`} />
              </>
            )}
          </PostCard>
          {reportForm('post', post.id)}

          <SectionHeader title="Comments" count={comments.length} />
          {comments.length ? (
            <Card style={styles.comments}>
              {comments.map((comment) => (
                <View key={comment.id} style={styles.commentBlock}>
                  <CommentItem comment={comment} depth={comment.depth} now={now} onAuthor={() => profile(comment.author)}>
                    <LikeAction
                      voted={comment.voted}
                      votes={comment.votes}
                      accessibilityLabel={`${comment.voted ? 'Unlike' : 'Like'} ${comment.author.username}'s comment`}
                      onPress={() => like('comment', comment.id, comment.voted)}
                    />
                    <Action
                      label="Reply"
                      accessibilityLabel={`Reply to ${comment.author.username}`}
                      onPress={() => reply({ id: comment.id, username: comment.author.username })}
                    />
                    {viewer?.userId === comment.author.userId ? (
                      <Action label="Delete" accessibilityLabel="Delete your comment" onPress={() => remove('comment', comment.id)} />
                    ) : (
                      <>
                        <Action
                          label="Report"
                          accessibilityLabel={`Report ${comment.author.username}'s comment`}
                          onPress={() => startReport('comment', comment.id)}
                        />
                        <Action
                          label="Block"
                          accessibilityLabel={`Block ${comment.author.username}`}
                          onPress={() => block(comment.author)}
                        />
                      </>
                    )}
                  </CommentItem>
                  {reportForm('comment', comment.id)}
                  {replyInline && replyTo?.id === comment.id ? <View style={styles.inlineReply}>{composerFields}</View> : null}
                </View>
              ))}
            </Card>
          ) : (
            <Text style={[styles.note, { color: palette.textSecondary }]}>No comments yet. Be the first.</Text>
          )}

          {replyInline ? null : <Card style={styles.composer}>{composerFields}</Card>}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  comments: {
    gap: Spacing.four,
  },
  commentBlock: {
    gap: Spacing.two,
  },
  composer: {
    gap: Spacing.three,
  },
  inlineReply: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
  },
  replying: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  note: {
    ...Type.footnote,
  },
});
