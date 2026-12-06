import type { CardDraft } from './schedule';

/** "in 10 min", "in 3 days": when a card comes back. Copied from simplytk.com (src/lib/deck-ui.ts). */
export function whenLabel(iso: string | null, now: Date = new Date()): string {
  if (!iso) return '';
  const ms = Date.parse(iso) - now.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return 'now';
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `in ${Math.max(1, minutes)} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.round(hours / 24);
  return `in ${days} ${days === 1 ? 'day' : 'days'}`;
}

/** The site's first deck, so a new student has something to study (src/lib/deck-store.ts). */
export const STARTER_DECK: { name: string; cards: CardDraft[] } = {
  name: 'Starter: how to remember',
  cards: [
    {
      front: 'What is spaced repetition?',
      back: 'Reviewing a card just before you would forget it, so each gap can grow longer.',
    },
    {
      front: 'What is the testing effect?',
      back: 'Recalling an answer fixes it in memory better than reading it again.',
    },
    {
      front: 'What makes a good flashcard?',
      back: 'One fact per card, a question you can answer in a few seconds.',
    },
    {
      front: 'When should you press Again?',
      back: 'Whenever you could not recall the answer. The card returns in ten minutes.',
    },
    {
      front: 'What is the forgetting curve?',
      back: 'How memory of something new fades fast at first, then more slowly.',
    },
  ],
};

/** "1 card", "12 cards". */
export function cardCount(count: number): string {
  return `${count} ${count === 1 ? 'card' : 'cards'}`;
}
