import { router, useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';


import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Kicker, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { pickTextFile } from '@/lib/flashcards/files';
import { addCards, createDeck, listDecks } from '@/lib/flashcards/library';
import { parseMarkdownDeck } from '@/lib/flashcards/markdown';
import { MAX_DECK_NAME, MAX_DECKS, parseImport, type CardDraft } from '@/lib/flashcards/schedule';
import { updateLibrary, useLibrary } from '@/lib/flashcards/store';
import { cardCount, STARTER_DECK } from '@/lib/flashcards/wording';
import { hideSplash } from '@/lib/splash';

function openDeck(deckId: string) {
  router.push({ pathname: '/flashcards/[deckId]', params: { deckId } });
}

/** Makes a deck with cards in it, saying plainly what went wrong if it can't. */
function createWithCards(name: string, cards: CardDraft[] = []): string | null {
  try {
    const { id } = updateLibrary((library) => createDeck(library, name));
    if (cards.length) updateLibrary((library) => addCards(library, id, cards));
    return id;
  } catch (error) {
    Alert.alert('Couldn’t make the deck', error instanceof Error ? error.message : String(error));
    return null;
  }
}

/**
 * Your flashcard decks, as simplytk.com/flashcards: make a deck, import one, see what is
 * due. Decks are kept on this phone (src/lib/flashcards/library.ts says why).
 */
export default function FlashcardsScreen() {
  const palette = usePalette();
  const library = useLibrary();
  const [name, setName] = useState('');
  useFocusEffect(hideSplash);

  const decks = listDecks(library);
  const full = decks.length >= MAX_DECKS;
  const dueTotal = decks.reduce((sum, deck) => sum + deck.dueCount, 0);

  const create = () => {
    if (!name.trim() || full) return;
    const id = createWithCards(name);
    if (id) {
      setName('');
      openDeck(id);
    }
  };

  const importFile = async () => {
    try {
      const file = await pickTextFile();
      if (!file) return;
      const markdown = parseMarkdownDeck(file.text);
      const cards = markdown.cards.length ? markdown.cards : parseImport(file.text).cards;
      if (cards.length === 0) {
        Alert.alert('No cards found', 'Each card needs a ## heading with its answer under it, or a front and back on one line.');
        return;
      }
      const fallback = file.name.replace(/\.(md|markdown|txt|tsv|csv)$/i, '').slice(0, MAX_DECK_NAME);
      const id = createWithCards(markdown.title || fallback || 'Imported deck', cards);
      if (id) openDeck(id);
    } catch (error) {
      Alert.alert('Couldn’t import that file', error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <Screen>
      <Title eyebrow="Academics" title="Flashcards" subtitle="Your decks, each card brought back just before you forget it." />

      <Card>
        <Kicker>New deck</Kicker>
        <Field
          variant="bare"
          label="Deck name"
          placeholder="Organic chemistry, Paper 2 definitions, LBO terms"
          value={name}
          onChangeText={setName}
          maxLength={MAX_DECK_NAME}
          onSubmitEditing={create}
        />
        <Button label="Create deck" disabled={!name.trim() || full} onPress={create} />
        {full ? (
          <Text style={[styles.note, { color: palette.textSecondary }]}>{`You have ${MAX_DECKS} decks, the most there can be. Delete one to make room.`}</Text>
        ) : null}
      </Card>

      {decks.length === 0 ? (
        <Empty
          title="No decks yet"
          body="Name one above, or start from the sample."
          action={<Button variant="secondary" label="Add the sample deck" onPress={() => {
            const id = createWithCards(STARTER_DECK.name, STARTER_DECK.cards);
            if (id) openDeck(id);
          }} />}
        />
      ) : (
        <View style={styles.section}>
          <SectionHeader title="Your decks" count={decks.length} />
          <Text style={[styles.note, { color: palette.textSecondary }]}>{dueTotal === 0 ? 'Nothing due' : `${dueTotal} due`}</Text>
          <Group>
            {decks.map((deck) => (
              <Row
                key={deck.id}
                icon={{ ios: 'rectangle.stack', android: 'style' }}
                title={deck.name}
                subtitle={cardCount(deck.cardCount)}
                pill={deck.dueCount > 0 ? { label: `${deck.dueCount} due` } : undefined}
                chevron
                onPress={() => openDeck(deck.id)}
              />
            ))}
          </Group>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: full }}
        disabled={full}
        onPress={() => void importFile()}
        style={({ pressed }) => [styles.link, (pressed || full) && { opacity: 0.5 }]}>
        <Text style={[styles.linkLabel, { color: palette.tint }]}>Import a Markdown deck</Text>
      </Pressable>

      <Card>
        <Kicker>How the schedule works</Kicker>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          After each answer you say how it went. Again brings the card back in ten minutes. Hard, Good and Easy push it
          further out: a new card you get right returns tomorrow, then in about three days, then a week, and the gap keeps
          growing while you keep getting it. Each button shows how far it sends the card.
        </Text>
      </Card>
      <Card>
        <Kicker>Where your decks are kept</Kicker>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          In the app, your decks are saved on this phone, for this account. Decks you made on simplytk.com stay there for
          now, and decks made here don’t show on the website. Export a deck as Markdown to move it across.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  note: { fontSize: 14, lineHeight: 20 },
  body: { fontSize: 14, lineHeight: 21 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkLabel: { fontSize: 15, fontWeight: '600' },
});
