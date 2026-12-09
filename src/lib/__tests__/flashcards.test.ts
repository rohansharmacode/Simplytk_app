import { A_LEVEL_CS_SAMPLES, A_LEVEL_CS_TOPICS, A_LEVEL_CS_TOTAL } from '../flashcards/a-level-cs';
import {
  addCards,
  createDeck,
  deleteCard,
  deleteDeck,
  EMPTY_LIBRARY,
  findDeck,
  listDecks,
  parseLibrary,
  renameDeck,
  resetProgress,
  reviewCard,
  updateCard,
} from '../flashcards/library';
import { deckToMarkdown, parseMarkdownDeck } from '../flashcards/markdown';
import { cardMeta, seriesLabel, topicsBySection } from '../flashcards/past-papers';
import { dueCards, MAX_DECKS, parseImport } from '../flashcards/schedule';
import { cardCount, STARTER_DECK, whenLabel } from '../flashcards/wording';

const NOW = new Date('2026-11-10T12:00:00Z');

function deckWithCards() {
  const { library, id } = createDeck(EMPTY_LIBRARY, '  Accounting  ', NOW);
  const added = addCards(library, id, [{ front: 'EBITDA', back: 'Earnings before...' }, { front: ' ', back: 'x' }, { front: 'WACC', back: 'Cost of capital' }], NOW);
  return { ...added, id };
}

describe('the deck library', () => {
  it('creates a deck and adds clean cards', () => {
    const { library, id, added } = deckWithCards();
    const deck = findDeck(library, id)!;
    expect(deck.name).toBe('Accounting');
    expect(added).toHaveLength(2);
    expect(dueCards(deck.cards, NOW)).toHaveLength(2);
    expect(listDecks(library, NOW)[0]).toMatchObject({ id, name: 'Accounting', cardCount: 2 });
  });

  it('refuses a blank name and too many decks', () => {
    expect(() => createDeck(EMPTY_LIBRARY, '   ', NOW)).toThrow('Give the deck a name.');
    let library = EMPTY_LIBRARY;
    for (let i = 0; i < MAX_DECKS; i += 1) library = createDeck(library, `Deck ${i}`, NOW).library;
    expect(() => createDeck(library, 'One more', NOW)).toThrow(/up to 50 decks/);
  });

  it('reviews a card, then resets the deck', () => {
    const { library, id, added } = deckWithCards();
    const reviewed = reviewCard(library, added[0].id, 'good', NOW);
    const card = findDeck(reviewed, id)!.cards[0];
    expect(card.lastReviewedAt).toBe(NOW.toISOString());
    expect(dueCards(findDeck(reviewed, id)!.cards, NOW)).toHaveLength(1);
    const reset = resetProgress(reviewed, id, NOW);
    expect(dueCards(findDeck(reset, id)!.cards, NOW)).toHaveLength(2);
  });

  it('edits, deletes and renames', () => {
    const { library, id, added } = deckWithCards();
    const edited = updateCard(library, added[0].id, { front: 'EBIT', back: 'Operating profit' }, NOW);
    expect(findDeck(edited, id)!.cards[0].front).toBe('EBIT');
    expect(() => updateCard(library, added[0].id, { front: '', back: 'x' }, NOW)).toThrow();
    expect(findDeck(deleteCard(edited, added[0].id, NOW), id)!.cards).toHaveLength(1);
    expect(findDeck(renameDeck(edited, id, 'Acc', NOW), id)!.name).toBe('Acc');
    expect(deleteDeck(edited, id).decks).toHaveLength(0);
    expect(() => renameDeck(EMPTY_LIBRARY, id, 'x', NOW)).toThrow('That deck no longer exists.');
  });

  it('reads back only well-formed decks', () => {
    const { library } = deckWithCards();
    expect(parseLibrary(JSON.stringify(library))).toEqual(library);
    expect(parseLibrary('nope')).toEqual(EMPTY_LIBRARY);
    expect(parseLibrary(null)).toEqual(EMPTY_LIBRARY);
  });
});

describe('importing and exporting', () => {
  it('round-trips a deck through Markdown', () => {
    const markdown = deckToMarkdown('Accounting', STARTER_DECK.cards);
    const parsed = parseMarkdownDeck(markdown);
    expect(parsed.title).toBe('Accounting');
    expect(parsed.cards).toEqual(STARTER_DECK.cards);
  });

  it('reads pasted cards', () => {
    const result = parseImport('Front\tBack\nOne\tTwo');
    expect(result.cards.length).toBeGreaterThan(0);
  });
});

describe('flashcard wording', () => {
  it('says when a card comes back', () => {
    expect(whenLabel(null, NOW)).toBe('');
    expect(whenLabel('2026-11-10T11:00:00Z', NOW)).toBe('now');
    expect(whenLabel('2026-11-10T12:10:00Z', NOW)).toBe('in 10 min');
    expect(whenLabel('2026-11-10T13:00:00Z', NOW)).toBe('in 1 hour');
    expect(whenLabel('2026-11-13T12:00:00Z', NOW)).toBe('in 3 days');
    expect(cardCount(1)).toBe('1 card');
    expect(cardCount(2)).toBe('2 cards');
  });
});

describe('A Level Computer Science deck', () => {
  it('lists its topics by paper and shows only the free samples', () => {
    const sections = topicsBySection(A_LEVEL_CS_TOPICS);
    expect(sections.length).toBeGreaterThan(1);
    expect(sections.flatMap((section) => section.topics)).toHaveLength(A_LEVEL_CS_TOPICS.length);
    expect(A_LEVEL_CS_TOTAL).toBeGreaterThan(A_LEVEL_CS_SAMPLES.length);
    expect(A_LEVEL_CS_SAMPLES).toHaveLength(3);
    expect(cardMeta(A_LEVEL_CS_SAMPLES[0])).toBeTruthy();
    expect(seriesLabel(null)).toBeNull();
  });
});
