import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Action, CommentItem, PostCard, ReportForm } from '@/components/community';
import { Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Text } from '@/components/text';
import { Button, Card, Empty, Kicker, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { categoryName, commentProblem, communityGate, reportProblem, sentMessage, threadComments, withVote } from '@/lib/community/feed';
import {
  createComment,
  getPost,
  removeOwn,
  report,
  vote,
  type CommunityAuthor,
  type CommunityTarget,
} from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

const message = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

/** One community post with its comments: like, reply, report, and take down your own. */
export default function PostScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, missing, refreshing, refresh, reload, setData } = useLoad(() => getPost(id), id);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; username: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [reporting, setReporting] = useState<{ target: CommunityTarget; id: string } | null>(null);
  const [reason, setReason] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const now = new Date();

  useFocusEffect(useCallback(() => hideSplash(), []));

  const post = data?.post ?? null;
  const viewer = data?.viewer ?? null;
  const gate = communityGate(error);
  const profile = (author: CommunityAuthor) =>
    router.push({ pathname: '/profile/[username]', params: { username: author.username } });

  async function like(target: CommunityTarget, itemId: string) {
    try {
      const { voted } = await vote(target, itemId);
      setData((current) => {
        if (!current?.post) return current;
        if (target === 'post') return { ...current, post: withVote(current.post, voted) };
        return { ...current, comments: current.comments.map((c) => (c.id === itemId ? withVote(c, voted) : c)) };
      });
    } catch (failure) {
      Alert.alert('Couldn’t like that', message(failure));
    }
  }

  async function send() {
    const problem = commentProblem(draft);
    if (problem) {
      Alert.alert('Can’t post that yet', problem);
      return;
    }
    setSending(true);
    // Promise chains, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const { held } = await createComment(id, draft.trim(), replyTo?.id ?? null);
      setDraft('');
      setReplyTo(null);
      const note = sentMessage(held, 'comment');
      if (note) Alert.alert('Comment sent', note);
      await reload();
    })()
      .catch((failure: unknown) => {
        Alert.alert('Couldn’t post your comment', message(failure));
      })
      .finally(() => setSending(false));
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
        Alert.alert('Couldn’t send the report', message(failure));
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
            Alert.alert('Couldn’t delete it', message(failure));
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

  const comments = threadComments(data?.comments ?? []);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="Community" title={post ? categoryName(post.category) : 'Post'} />

      {gate ? (
        <Empty title={gate === 'email' ? 'Confirm your email first' : 'Pick a username first'} body={error ?? undefined} />
      ) : (
        <LoadState loaded={!!data} error={error} missing={missing} retry={refresh} web={{ path: `/community/${id}`, title: 'Community' }} />
      )}

      {data && !post ? <Empty title="That post is gone" body="It may have been deleted." /> : null}

      {post ? (
        <>
          <PostCard post={post} now={now} full onAuthor={() => profile(post.author)} onLike={() => void like('post', post.id)}>
            {viewer?.userId === post.author.userId ? (
              <Action label="Delete" onPress={() => remove('post', post.id)} accessibilityLabel="Delete your post" />
            ) : (
              <Action label="Report" onPress={() => startReport('post', post.id)} accessibilityLabel="Report this post" />
            )}
          </PostCard>
          {reportForm('post', post.id)}

          <SectionHeader title="Comments" count={comments.length} />
          {comments.length ? (
            <Card style={styles.comments}>
              {comments.map((comment) => (
                <View key={comment.id} style={styles.commentBlock}>
                  <CommentItem comment={comment} depth={comment.depth} now={now} onAuthor={() => profile(comment.author)}>
                    <Action
                      label={comment.votes === 1 ? 'like' : 'likes'}
                      count={comment.votes}
                      active={comment.voted}
                      accessibilityLabel={`${comment.voted ? 'Unlike' : 'Like'} ${comment.author.username}'s comment`}
                      onPress={() => void like('comment', comment.id)}
                    />
                    <Action
                      label="Reply"
                      accessibilityLabel={`Reply to ${comment.author.username}`}
                      onPress={() => setReplyTo({ id: comment.id, username: comment.author.username })}
                    />
                    {viewer?.userId === comment.author.userId ? (
                      <Action label="Delete" accessibilityLabel="Delete your comment" onPress={() => remove('comment', comment.id)} />
                    ) : (
                      <Action
                        label="Report"
                        accessibilityLabel={`Report ${comment.author.username}'s comment`}
                        onPress={() => startReport('comment', comment.id)}
                      />
                    )}
                  </CommentItem>
                  {reportForm('comment', comment.id)}
                </View>
              ))}
            </Card>
          ) : (
            <Text style={[styles.note, { color: palette.textSecondary }]}>No comments yet. Be the first.</Text>
          )}

          <Card style={styles.composer}>
            {replyTo ? (
              <View style={styles.replying}>
                <Kicker>{`Replying to ${replyTo.username}`}</Kicker>
                <Action label="Cancel" accessibilityLabel="Cancel the reply" onPress={() => setReplyTo(null)} />
              </View>
            ) : null}
            <Field variant="bare" label="Your comment" placeholder="Add a comment" value={draft} onChangeText={setDraft} multiline maxLength={2000} />
            <Button label={replyTo ? 'Send reply' : 'Comment'} busy={sending} disabled={!draft.trim()} onPress={() => void send()} />
          </Card>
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
  replying: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  note: {
    fontSize: 14,
  },
});
