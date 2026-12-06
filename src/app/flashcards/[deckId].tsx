import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';


import { Field } from '@/components/field';
import { DeckStudy } from '@/components/flashcards/deck-study';
import { Text } from '@/components/text';
import { Button, Card, Chip, Empty, Kicker, Screen, SectionHeader } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { copyText } from '@/lib/open';
import { pickTextFile, shareTextFile } from '@/lib/flashcards/files';
import {
  addCards,
  deleteCard,
  deleteDeck,
  findDeck,
  renameDeck,
  resetProgress,
  reviewCard,
  updateCard,
} from '@/lib/flashcards/library';
import { deckToMarkdown, looksLikeMarkdownDeck, markdownFileName, parseMarkdownDeck } from '@/lib/flashcards/markdown';
import {
  deckProgress,
  dueCards,
  exportDeck,
  IMPORT_SEPARATORS,
  MAX_CARD_BACK,
  MAX_CARD_FRONT,
  MAX_CARDS_PER_DECK,
  MAX_DECK_NAME,
  MAX_IMPORT_CHARS,
  nextDueAt,
  parseImport,
  type CardDraft,
  type DeckCard,
  type ImportSeparator,
} from '@/lib/flashcards/schedule';
import { updateLibrary, useLibrary } from '@/lib/flashcards/store';
import { cardCount, whenLabel } from '@/lib/flashcards/wording';

const SEPARATOR_CHIPS: Record<ImportSeparator | 'auto', string> = {
  auto: 'Work it out',
  tab: 'Tab',
  semicolon: 'Semicolon',
  comma: 'Comma',
  dash: 'Dash',
};

function attempt<T>(title: string, work: () => T): T | null {
  try {
    return work();
  } catch (error) {
    Alert.alert(title, error instanceof Error ? error.message : String(error));
    return null;
  }
}

/** One deck: study it, add to it, edit its cards, export or delete it. */
export default function DeckScreen() {
  const palette = usePalette();
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const library = useLibrary();
  const deck = findDeck(library, deckId ?? '');
  const [sitting, setSitting] = useState<DeckCard[] | null>(null);
  const [search, setSearch] = useState('');

  if (!deck) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <Empty
          title="Couldn’t open that deck"
          body="It may have been deleted."
          action={<Button label="All decks" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  if (sitting) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <DeckStudy
          cards={sitting}
          onGrade={(card, grade) => {
            attempt('Couldn’t save that answer', () => updateLibrary((current) => reviewCard(current, card.id, grade)));
          }}
          onDone={() => setSitting(null)}
        />
      </Screen>
    );
  }

  const total = deck.cards.length;
  const due = dueCards(deck.cards);
  const progress = deckProgress(deck.cards);
  const query = search.trim().toLowerCase();
  const shown = query
    ? deck.cards.filter((card) => card.front.toLowerCase().includes(query) || card.back.toLowerCase().includes(query))
    : deck.cards;

  const add = (cards: CardDraft[]) => {
    const result = attempt('Couldn’t add that', () => updateLibrary((current) => addCards(current, deck.id, cards)));
    if (!result) return false;
    if (result.overLimit > 0) {
      Alert.alert(`Added ${result.added.length}`, `${result.overLimit} did not fit: a deck holds ${MAX_CARDS_PER_DECK}.`);
    }
    return true;
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: '' }} />
      <DeckName
        name={deck.name}
        onSave={(name) => !!attempt('Couldn’t rename the deck', () => updateLibrary((current) => renameDeck(current, deck.id, name)))}
      />
      {total > 0 ? <ProgressStrip {...progress} total={total} /> : null}

      {total > 0 ? (
        <Card>
          {due.length > 0 ? (
            <View>
              <Text style={[styles.big, Tabular, { color: palette.text }]}>{due.length}</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{due.length === 1 ? 'card due' : 'cards due'}</Text>
            </View>
          ) : (
            <View>
              <Text style={[styles.caught, { color: palette.text }]}>All caught up</Text>
              <Text style={[styles.note, { color: palette.textSecondary }]}>{`Next card ${whenLabel(nextDueAt(deck.cards))}`}</Text>
            </View>
          )}
          <Button label={due.length > 0 ? 'Study now' : 'Study ahead'} onPress={() => setSitting(due.length > 0 ? due : deck.cards)} />
        </Card>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title={total === 0 ? 'Add your first card' : 'Add a card'} />
        <QuickAdd disabled={total >= MAX_CARDS_PER_DECK} onAdd={(draft) => add([draft])} />
      </View>

      <ImportCards room={Math.max(0, MAX_CARDS_PER_DECK - total)} onAdd={add} />

      {total > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Cards" count={total} />
          <Field variant="bare" label="Search this deck" placeholder="Search" value={search} onChangeText={setSearch} autoCapitalize="none" />
          {shown.length === 0 ? (
            <Text style={[styles.note, { color: palette.textSecondary }]}>{`No card matches "${search.trim()}".`}</Text>
          ) : (
            shown.map((card) => (
              <CardRow
                key={card.id}
                card={card}
                onSave={(draft) => !!attempt('Couldn’t save the card', () => updateLibrary((current) => updateCard(current, card.id, draft)))}
                onDelete={() => attempt('Couldn’t delete the card', () => updateLibrary((current) => deleteCard(current, card.id)))}
              />
            ))
          )}
        </View>
      ) : null}

      <View style={styles.actions}>
        <TextAction
          label="Export as Markdown"
          tint
          disabled={total === 0}
          onPress={() =>
            void shareTextFile(markdownFileName(deck.name), deckToMarkdown(deck.name, deck.cards)).catch(() =>
              Alert.alert('Couldn’t export the deck', 'Try again in a moment.'),
            )
          }
        />
        <TextAction
          label="Copy for Anki"
          disabled={total === 0}
          onPress={() => {
            void copyText(exportDeck(deck.cards));
            Alert.alert('Copied', 'Paste it into Anki or Quizlet.');
          }}
        />
        <TextAction
          label="Reset progress"
          disabled={total === 0}
          onPress={() =>
            Alert.alert('Put every card in this deck back to new?', undefined, [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Reset',
                style: 'destructive',
                onPress: () => attempt('Couldn’t reset the deck', () => updateLibrary((current) => resetProgress(current, deck.id))),
              },
            ])
          }
        />
        <TextAction
          label="Delete deck"
          danger
          onPress={() =>
            Alert.alert(`Delete "${deck.name}" and all its cards?`, 'This cannot be undone.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                  router.back();
                  updateLibrary((current) => deleteDeck(current, deck.id));
                },
              },
            ])
          }
        />
      </View>
    </Screen>
  );
}

function TextAction({
  label,
  onPress,
  disabled,
  tint,
  danger,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tint?: boolean;
  danger?: boolean;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.textAction, (pressed || disabled) && { opacity: 0.5 }]}>
      <Text style={[styles.textActionLabel, { color: danger ? palette.danger : tint ? palette.tint : palette.textSecondary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function DeckName({ name, onSave }: { name: string; onSave: (name: string) => boolean }) {
  const palette = usePalette();
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null) {
    return (
      <View style={styles.nameRow}>
        <Text accessibilityRole="header" style={[styles.name, { color: palette.text }]}>
          {name}
        </Text>
        <TextAction label="Rename" tint onPress={() => setDraft(name)} />
      </View>
    );
  }
  return (
    <Card>
      <Kicker>Deck name</Kicker>
      <Field variant="bare" label="Deck name" value={draft} onChangeText={setDraft} maxLength={MAX_DECK_NAME} />
      <View style={styles.buttons}>
        <View style={styles.flex}>
          <Button variant="secondary" label="Cancel" onPress={() => setDraft(null)} />
        </View>
        <View style={styles.flex}>
          <Button label="Save" disabled={!draft.trim()} onPress={() => onSave(draft) && setDraft(null)} />
        </View>
      </View>
    </Card>
  );
}

/** New, learning and learned as one bar. */
function ProgressStrip({ fresh, learning, learned, total }: { fresh: number; learning: number; learned: number; total: number }) {
  const palette = usePalette();
  const parts = [
    { label: 'New', value: fresh, opacity: 0.25 },
    { label: 'Learning', value: learning, opacity: 0.6 },
    { label: 'Learned', value: learned, opacity: 1 },
  ];
  return (
    <View style={styles.strip} accessible accessibilityLabel={parts.map((part) => `${part.label} ${part.value}`).join(', ')}>
      <View style={styles.stripBar}>
        {parts.map((part) =>
          part.value > 0 ? (
            <View key={part.label} style={{ flex: part.value / total, backgroundColor: palette.tint, opacity: part.opacity }} />
          ) : null,
        )}
      </View>
      <View style={styles.legend}>
        {parts.map((part) => (
          <Text key={part.label} style={[styles.note, { color: palette.textSecondary }]}>
            {`${part.label} `}
            <Text style={[Tabular, { color: palette.text }]}>{part.value}</Text>
          </Text>
        ))}
      </View>
    </View>
  );
}

function QuickAdd({ disabled, onAdd }: { disabled: boolean; onAdd: (draft: CardDraft) => boolean }) {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const ready = front.trim().length > 0 && back.trim().length > 0;
  const submit = () => {
    if (!ready || disabled) return;
    if (onAdd({ front, back })) {
      setFront('');
      setBack('');
    }
  };
  return (
    <Card>
      <Field variant="bare" label="Front" value={front} onChangeText={setFront} maxLength={MAX_CARD_FRONT} multiline />
      <Field variant="bare" label="Back" value={back} onChangeText={setBack} maxLength={MAX_CARD_BACK} multiline />
      <Button label="Add" disabled={!ready || disabled} onPress={submit} />
    </Card>
  );
}

/** Paste an Anki or Quizlet export, or a Markdown deck, and see what it finds first. */
function ImportCards({ room, onAdd }: { room: number; onAdd: (cards: CardDraft[]) => boolean }) {
  const palette = usePalette();
  const [text, setText] = useState('');
  const [separator, setSeparator] = useState<ImportSeparator | 'auto'>('auto');
  const markdown = looksLikeMarkdownDeck(text);
  const parsed = useMemo(() => {
    if (!text.trim()) return null;
    if (markdown) {
      const deck = parseMarkdownDeck(text.slice(0, MAX_IMPORT_CHARS), room);
      return { cards: deck.cards, skipped: deck.skipped, duplicates: 0, overLimit: 0 };
    }
    return parseImport(text, { separator, limit: room });
  }, [text, separator, room, markdown]);

  const openFile = async () => {
    try {
      const file = await pickTextFile();
      if (file) setText(file.text);
    } catch (error) {
      Alert.alert('Couldn’t open that file', error instanceof Error ? error.message : String(error));
    }
  };

  const count = parsed?.cards.length ?? 0;
  return (
    <Card>
      <Kicker>Import cards</Kicker>
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Paste an Anki or Quizlet export, or a Markdown deck with each card as a ## heading.
      </Text>
      <Field variant="bare" label="Cards to import" placeholder={'mitochondria\tWhere aerobic respiration happens'} value={text} onChangeText={setText} multiline autoCapitalize="none" />
      {!markdown ? (
        <View style={styles.chips} accessibilityLabel="Separated by">
          {(['auto', ...IMPORT_SEPARATORS] as const).map((value) => (
            <Chip key={value} label={SEPARATOR_CHIPS[value]} selected={separator === value} onPress={() => setSeparator(value)} />
          ))}
        </View>
      ) : null}
      {parsed ? (
        <View style={[styles.found, { backgroundColor: palette.raised }]} accessibilityLiveRegion="polite">
          <Text style={[styles.note, { color: palette.text }]}>
            {`Found ${cardCount(count)}`}
            {parsed.skipped > 0 ? `, skipped ${parsed.skipped} with one side missing` : ''}
            {parsed.duplicates > 0 ? `, dropped ${parsed.duplicates} repeated` : ''}
            {parsed.overLimit > 0 ? `, left out ${parsed.overLimit} the deck has no room for` : ''}.
          </Text>
          {parsed.cards.slice(0, 3).map((card, index) => (
            <Text key={index} style={[styles.note, { color: palette.textSecondary }]} numberOfLines={2}>
              <Text style={{ color: palette.text }}>{card.front.slice(0, 120)}</Text>
              {` : ${card.back.slice(0, 160)}`}
            </Text>
          ))}
        </View>
      ) : null}
      <Button
        label={count > 0 ? `Add ${cardCount(count)}` : 'Add cards'}
        disabled={count === 0}
        onPress={() => {
          if (parsed && onAdd(parsed.cards)) setText('');
        }}
      />
      <TextAction label="Open a file" tint onPress={() => void openFile()} />
    </Card>
  );
}

function CardRow({ card, onSave, onDelete }: { card: DeckCard; onSave: (draft: CardDraft) => boolean; onDelete: () => void }) {
  const palette = usePalette();
  const [editing, setEditing] = useState(false);
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);

  if (editing) {
    return (
      <Card>
        <Field variant="bare" label="Front" value={front} onChangeText={setFront} maxLength={MAX_CARD_FRONT} multiline />
        <Field variant="bare" label="Back" value={back} onChangeText={setBack} maxLength={MAX_CARD_BACK} multiline />
        <View style={styles.buttons}>
          <View style={styles.flex}>
            <Button variant="secondary" label="Cancel" onPress={() => setEditing(false)} />
          </View>
          <View style={styles.flex}>
            <Button label="Save" disabled={!front.trim() || !back.trim()} onPress={() => onSave({ front, back }) && setEditing(false)} />
          </View>
        </View>
        <TextAction
          label="Delete card"
          danger
          onPress={() =>
            Alert.alert('Delete this card?', undefined, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: onDelete },
            ])
          }
        />
      </Card>
    );
  }
  return (
    <Card
      accessibilityLabel={`Edit card: ${card.front}`}
      onPress={() => {
        setFront(card.front);
        setBack(card.back);
        setEditing(true);
      }}
      style={styles.cardRow}>
      <Text style={[styles.front, { color: palette.text }]} numberOfLines={3}>
        {card.front}
      </Text>
      <Text style={[styles.note, { color: palette.textSecondary }]} numberOfLines={3}>
        {card.back}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { gap: Spacing.three },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  name: { flex: 1, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 },
  big: { fontSize: 44, fontWeight: '700', letterSpacing: -1 },
  caught: { fontSize: 24, fontWeight: '700' },
  note: { fontSize: 14, lineHeight: 20 },
  strip: { gap: Spacing.two },
  stripBar: { flexDirection: 'row', height: 6, gap: 2, borderRadius: 3, overflow: 'hidden' },
  legend: { flexDirection: 'row', gap: Spacing.four },
  buttons: { flexDirection: 'row', gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  found: { borderRadius: Radius.small, padding: Spacing.three, gap: Spacing.one },
  cardRow: { gap: Spacing.one },
  front: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.five },
  textAction: { minHeight: 44, justifyContent: 'center' },
  textActionLabel: { fontSize: 15, fontWeight: '600' },
});
