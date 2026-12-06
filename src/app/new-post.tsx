import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';


import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Button, Card, Chip, Kicker, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { alertFailure } from '@/hooks/use-run';
import { BODY_MAX, postableCategories, postProblem, sentMessage, TITLE_MAX } from '@/lib/community/feed';
import { createPost } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';

/**
 * The unsent post. A back swipe unmounts the screen, so a half-written post (up to 5,000
 * characters) waits here and is back on the next "Write a post"; sending it clears it.
 */
let unsent: { title: string; body: string } = { title: '', body: '' };

/** Write a community post: a category, a title and the rest. */
export default function NewPostScreen() {
  const palette = usePalette();
  const router = useRouter();
  const params = useLocalSearchParams<{ staff?: string; category?: string }>();
  const categories = postableCategories(params.staff === '1');
  const [category, setCategory] = useState(
    categories.find((c) => c.slug === params.category)?.slug ?? categories.find((c) => c.slug === 'questions')?.slug ?? categories[0].slug,
  );
  const [title, setTitleText] = useState(unsent.title);
  const [body, setBodyText] = useState(unsent.body);
  const setTitle = (text: string) => {
    setTitleText(text);
    unsent = { ...unsent, title: text };
  };
  const setBody = (text: string) => {
    setBodyText(text);
    unsent = { ...unsent, body: text };
  };
  const [sending, setSending] = useState(false);

  useFocusEffect(useCallback(() => hideSplash(), []));

  async function send() {
    const problem = postProblem(title, body);
    if (problem) {
      Alert.alert('Can’t post that yet', problem);
      return;
    }
    setSending(true);
    // A promise chain, not try/finally: the React Compiler skips any function with a finally.
    await (async () => {
      const { id, held } = await createPost({ category, title: title.trim(), body: body.trim() });
      unsent = { title: '', body: '' };
      const note = sentMessage(held, 'post');
      if (note) {
        Alert.alert('Post sent', note);
        router.back();
      } else {
        router.replace({ pathname: '/post/[id]', params: { id } });
      }
    })()
      .catch((failure: unknown) => {
        alertFailure('Couldn’t post that', failure, { path: '/community', title: 'Community' });
      })
      .finally(() => setSending(false));
  }

  return (
    <Screen>
      <Title eyebrow="Community" title="New post" />
      <Card style={styles.card}>
        <Kicker>Category</Kicker>
        <View style={styles.chips}>
          {categories.map((c) => (
            <Chip key={c.slug} label={c.name} selected={category === c.slug} onPress={() => setCategory(c.slug)} />
          ))}
        </View>
        <Field variant="bare" label="Title" value={title} onChangeText={setTitle} maxLength={TITLE_MAX} />
        <Field variant="bare" label="Post" placeholder="Say more (optional)" value={body} onChangeText={setBody} multiline maxLength={BODY_MAX} />
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          Be kind and specific. Posts that break the community rules are taken down.
        </Text>
        <Button label="Post" busy={sending} disabled={!title.trim()} onPress={() => void send()} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
});
