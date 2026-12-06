import {
  cleanDeckName,
  cleanDraft,
  dueCards,
  MAX_CARDS_PER_DECK,
  MAX_DECKS,
  newSchedule,
  schedule,
  type CardDraft,
  type DeckCard,
  type DeckSummary,
  type Grade,
} from './schedule';

/**
 * Your own flashcard decks, kept on the phone. The site keeps them in card_decks and
 * card_deck_cards, which only its server can read or write (no client policies, every
 * privilege revoked), and it has no /api/app route for them yet. So the app runs the same
 * rules (limits, cleaning, the SM-2 schedule in schedule.ts) on a library stored on the
 * device. Every function here is pure: it takes a library and returns the next one.
 */

export type StoredDeck = {
  id: string;
  name: string;
  subject: string;
  createdAt: string;
  updatedAt: string;
  cards: DeckCard[];
};

export type Library = { decks: StoredDeck[] };

export const EMPTY_LIBRARY: Library = { decks: [] };

let counter = 0;
/** A local id: unique on this phone, and never a share token. */
export function localId(now: Date = new Date()): string {
  counter = (counter + 1) % 1_000_000;
  return `${now.getTime().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function parseLibrary(raw: string | null): Library {
  if (!raw) return EMPTY_LIBRARY;
  try {
    const parsed = JSON.parse(raw) as Partial<Library>;
    if (!Array.isArray(parsed.decks)) return EMPTY_LIBRARY;
    const decks = parsed.decks
      .filter((deck): deck is StoredDeck => !!deck && typeof deck.id === 'string' && typeof deck.name === 'string')
      .map((deck) => ({
        ...deck,
        subject: typeof deck.subject === 'string' ? deck.subject : '',
        cards: Array.isArray(deck.cards)
          ? deck.cards.filter((card) => !!card && typeof card.front === 'string' && typeof card.back === 'string')
          : [],
      }));
    return { decks };
  } catch {
    return EMPTY_LIBRARY;
  }
}

export function summarise(deck: StoredDeck, now: Date = new Date()): DeckSummary {
  return {
    id: deck.id,
    name: deck.name,
    subject: deck.subject,
    shareId: null,
    cardCount: deck.cards.length,
    dueCount: dueCards(deck.cards, now).length,
    updatedAt: deck.updatedAt,
  };
}

/** Most recently changed first, as the site lists them. */
export function listDecks(library: Library, now: Date = new Date()): DeckSummary[] {
  return [...library.decks].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((deck) => summarise(deck, now));
}

export function findDeck(library: Library, deckId: string): StoredDeck | null {
  return library.decks.find((deck) => deck.id === deckId) ?? null;
}

function replaceDeck(library: Library, deckId: string, update: (deck: StoredDeck) => StoredDeck): Library {
  if (!findDeck(library, deckId)) throw new Error('That deck no longer exists.');
  return { decks: library.decks.map((deck) => (deck.id === deckId ? update(deck) : deck)) };
}

export function createDeck(library: Library, rawName: string, now: Date = new Date()): { library: Library; id: string } {
  const name = cleanDeckName(rawName);
  if (!name) throw new Error('Give the deck a name.');
  if (library.decks.length >= MAX_DECKS) throw new Error(`You can keep up to ${MAX_DECKS} decks. Delete one to make room.`);
  const at = now.toISOString();
  const id = localId(now);
  return { library: { decks: [...library.decks, { id, name, subject: '', createdAt: at, updatedAt: at, cards: [] }] }, id };
}

export function renameDeck(library: Library, deckId: string, rawName: string, now: Date = new Date()): Library {
  const name = cleanDeckName(rawName);
  if (!name) throw new Error('Give the deck a name.');
  return replaceDeck(library, deckId, (deck) => ({ ...deck, name, updatedAt: now.toISOString() }));
}

export function deleteDeck(library: Library, deckId: string): Library {
  return { decks: library.decks.filter((deck) => deck.id !== deckId) };
}

/** Adds cleaned cards up to the deck's room. `overLimit` counts the ones that did not fit. */
export function addCards(
  library: Library,
  deckId: string,
  drafts: CardDraft[],
  now: Date = new Date(),
): { library: Library; added: DeckCard[]; overLimit: number } {
  const deck = findDeck(library, deckId);
  if (!deck) throw new Error('That deck no longer exists.');
  const clean = drafts.map((draft) => cleanDraft(draft)).filter((draft): draft is CardDraft => !!draft);
  if (clean.length === 0) throw new Error('Each card needs a front and a back.');
  const room = Math.max(0, MAX_CARDS_PER_DECK - deck.cards.length);
  if (room === 0) throw new Error(`A deck holds ${MAX_CARDS_PER_DECK} cards. Start another deck for the rest.`);
  const added: DeckCard[] = clean.slice(0, room).map((draft) => ({
    ...newSchedule(now),
    id: localId(now),
    front: draft.front,
    back: draft.back,
    lastReviewedAt: null,
  }));
  return {
    library: replaceDeck(library, deckId, (current) => ({
      ...current,
      cards: [...current.cards, ...added],
      updatedAt: now.toISOString(),
    })),
    added,
    overLimit: clean.length - added.length,
  };
}

function replaceCard(library: Library, cardId: string, update: (card: DeckCard) => DeckCard | null, now: Date): Library {
  const deck = library.decks.find((item) => item.cards.some((card) => card.id === cardId));
  if (!deck) throw new Error('That card no longer exists.');
  return replaceDeck(library, deck.id, (current) => ({
    ...current,
    cards: current.cards.flatMap((card) => {
      if (card.id !== cardId) return [card];
      const next = update(card);
      return next ? [next] : [];
    }),
    updatedAt: now.toISOString(),
  }));
}

export function updateCard(library: Library, cardId: string, draft: CardDraft, now: Date = new Date()): Library {
  const clean = cleanDraft(draft);
  if (!clean) throw new Error('A card needs a front and a back.');
  return replaceCard(library, cardId, (card) => ({ ...card, ...clean }), now);
}

export function deleteCard(library: Library, cardId: string, now: Date = new Date()): Library {
  return replaceCard(library, cardId, () => null, now);
}

export function reviewCard(library: Library, cardId: string, grade: Grade, now: Date = new Date()): Library {
  return replaceCard(
    library,
    cardId,
    (card) => ({ ...card, ...schedule(card, grade, now), lastReviewedAt: now.toISOString() }),
    now,
  );
}

export function resetProgress(library: Library, deckId: string, now: Date = new Date()): Library {
  return replaceDeck(library, deckId, (deck) => ({
    ...deck,
    cards: deck.cards.map((card) => ({ ...card, ...newSchedule(now), lastReviewedAt: null })),
    updatedAt: now.toISOString(),
  }));
}
