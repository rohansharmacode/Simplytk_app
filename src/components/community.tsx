import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Field } from '@/components/field';
import { Pop } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { Text } from '@/components/text';
import { Button, Card, type Icon } from '@/components/ui';
import { Press, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { postByline, timeAgo } from '@/lib/community/feed';
import type { CommunityComment, CommunityPost } from '@/lib/site-api';

/** The community's own pieces: a post card, a comment, a small action, a field, a toggle. */

/** A tinted text action under a post or comment: Like, Reply, Report. Dims while held. */
export function Action({
  icon,
  label,
  count,
  active,
  onPress,
  accessibilityLabel,
}: {
  icon?: Icon;
  label: string;
  count?: number;
  /** On for a toggle that is set (a like): tint colour, and the icon pops as it turns on. */
  active?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  const color = active ? palette.tint : palette.textSecondary;
  const [pulse, setPulse] = useState(0);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={active == null ? undefined : { selected: active }}
      hitSlop={8}
      onPress={() => {
        if (active === false) setPulse((n) => n + 1);
        onPress();
      }}
      scaleTo={1}
      opacityTo={Press.dim}
      // A toggle ticks like a switch; Reply and Report don't.
      haptic={active != null}
      style={styles.action}>
      {icon ? (
        <Pop pulse={pulse}>
          <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={15} />
        </Pop>
      ) : null}
      <Text style={[styles.actionLabel, { color }]}>
        {count != null ? <Text style={Tabular}>{`${count} `}</Text> : null}
        {label}
      </Text>
    </PressableScale>
  );
}

/** Like on a post or a comment: the thumb, the count, and a pop and tick as it turns on. */
export function LikeAction({
  voted,
  votes,
  onPress,
  accessibilityLabel,
}: {
  voted: boolean;
  votes: number;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  return (
    <Action
      icon={voted ? LIKED : LIKE}
      label={votes === 1 ? 'like' : 'likes'}
      count={votes}
      active={voted}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
    />
  );
}

const LIKE: Icon = { ios: 'hand.thumbsup', android: 'thumb_up' };
const LIKED: Icon = { ios: 'hand.thumbsup.fill', android: 'thumb_up' };
const COMMENT: Icon = { ios: 'bubble.left', android: 'chat_bubble' };

/** A post: who and when, the title, the body (cut short in the feed), a photo, likes and comments. */
export function PostCard({
  post,
  now,
  full,
  onOpen,
  onAuthor,
  onLike,
  children,
}: {
  post: CommunityPost;
  now: Date;
  /** The whole body, on the post's own screen. */
  full?: boolean;
  onOpen?: () => void;
  onAuthor: () => void;
  onLike: () => void;
  /** More actions under the likes, on the post's own screen. */
  children?: React.ReactNode;
}) {
  const palette = usePalette();
  const ratio = post.image?.width && post.image?.height ? post.image.width / post.image.height : 4 / 3;
  return (
    <Card
      style={styles.post}
      onPress={onOpen}
      accessibilityLabel={onOpen ? `${post.title}, ${postByline(post, now)}` : undefined}
      actions={[
        { name: 'like', label: post.voted ? 'Unlike' : 'Like', onPress: onLike },
        { name: 'author', label: `${post.author.username}'s profile`, onPress: onAuthor },
      ]}>
      <Pressable accessibilityRole="link" accessibilityLabel={`${post.author.username}'s profile`} onPress={onAuthor} hitSlop={4}>
        <Text style={[styles.byline, { color: palette.textSecondary }]} numberOfLines={1}>
          {postByline(post, now)}
          {post.author.staff ? ' · simplytk team' : ''}
        </Text>
      </Pressable>
      <Text style={[styles.postTitle, { color: palette.text }]} numberOfLines={full ? undefined : 3}>
        {post.title}
      </Text>
      {post.body ? (
        <Text style={[styles.body, { color: palette.text }]} numberOfLines={full ? undefined : 4}>
          {post.body}
        </Text>
      ) : null}
      {post.image ? (
        <Image
          source={{ uri: post.image.url }}
          accessibilityIgnoresInvertColors
          style={[styles.image, { aspectRatio: ratio, backgroundColor: palette.raised }]}
        />
      ) : null}
      {post.status === 'held' ? (
        <Text style={[styles.note, { color: palette.textSecondary }]}>Waiting for the team to check it.</Text>
      ) : null}
      <View style={styles.actions}>
        <LikeAction
          voted={post.voted}
          votes={post.votes}
          accessibilityLabel={post.voted ? `Unlike ${post.title}` : `Like ${post.title}`}
          onPress={onLike}
        />
        <Action
          icon={COMMENT}
          label={post.comments === 1 ? 'comment' : 'comments'}
          count={post.comments}
          onPress={onOpen ?? (() => {})}
        />
        {children}
      </View>
    </Card>
  );
}

/** One comment, indented under what it replies to. */
export function CommentItem({
  comment,
  depth,
  now,
  onAuthor,
  children,
}: {
  comment: CommunityComment;
  depth: number;
  now: Date;
  onAuthor: () => void;
  /** Like, Reply, Report. */
  children: React.ReactNode;
}) {
  const palette = usePalette();
  return (
    <View style={[styles.comment, { marginLeft: depth * Spacing.three, borderLeftColor: depth ? palette.hair : 'transparent' }]}>
      <Pressable accessibilityRole="link" accessibilityLabel={`${comment.author.username}'s profile`} onPress={onAuthor} hitSlop={4}>
        <Text style={[styles.byline, { color: palette.textSecondary }]} numberOfLines={1}>
          <Text style={{ color: palette.text, fontWeight: '600' }}>{comment.author.username}</Text>
          {` · ${timeAgo(comment.createdAt, now)}`}
          {comment.author.staff ? ' · simplytk team' : ''}
        </Text>
      </Pressable>
      <Text style={[styles.body, { color: palette.text }]}>{comment.body}</Text>
      {comment.status === 'held' ? (
        <Text style={[styles.note, { color: palette.textSecondary }]}>Waiting for the team to check it.</Text>
      ) : null}
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

/** A settings switch with a title and a line under it. */
export function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
  disabled,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const palette = usePalette();
  return (
    <View style={styles.toggle}>
      <View style={styles.toggleText}>
        <Text style={[styles.toggleTitle, { color: palette.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.note, { color: palette.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: palette.tint, false: palette.raised }}
      />
    </View>
  );
}

/** A short form under an item: why it is being reported. */
export function ReportForm({
  reason,
  onChange,
  onSend,
  onCancel,
  busy,
}: {
  reason: string;
  onChange: (text: string) => void;
  onSend: () => void;
  onCancel: () => void;
  busy: boolean;
}) {
  return (
    <View style={styles.form}>
      <Field variant="bare" label="What is wrong with it" value={reason} onChangeText={onChange} multiline maxLength={300} />
      <View style={styles.formButtons}>
        <View style={styles.formButton}>
          <Button variant="secondary" label="Cancel" onPress={onCancel} />
        </View>
        <View style={styles.formButton}>
          <Button label="Send report" busy={busy} disabled={!reason.trim()} onPress={onSend} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  post: {
    gap: Spacing.two,
  },
  byline: {
    fontSize: 13,
  },
  postTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  image: {
    width: '100%',
    borderRadius: Radius.small,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.four,
    paddingTop: Spacing.one,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 28,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  comment: {
    gap: Spacing.one,
    borderLeftWidth: 2,
    paddingLeft: Spacing.three,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  toggleText: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  form: {
    gap: Spacing.two,
  },
  formButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  formButton: {
    flex: 1,
  },
});
