/**
 * The past paper decks' shapes and wording, copied from simplytk.com (src/lib/flashcards.ts).
 * Card faces are scans served from the site.
 */
import { SITE_ORIGIN } from '@/lib/site';

/** Where the OCR A Level Computer Science deck's scans are served from. */
export const A_LEVEL_CS_MEDIA = `${SITE_ORIGIN}/flashcard-media/a-level-computer-science/`;

/** One piece of a card face: a scan from the paper, typed text or a table. */
export type FlashcardBlock =
  | { t: 'img'; src: string; w: number; h: number }
  | { t: 'text'; text: string }
  | { t: 'table'; rows: string[][] };

export interface Flashcard {
  id: string;
  /** The specification topic it belongs to, for example "1.3.2". */
  topic: string;
  /** The paper it came from: a year, "specimen" or "AS2024". Null if unknown. */
  series: string | null;
  marks: number | null;
  front: FlashcardBlock[];
  back: FlashcardBlock[];
}

export interface FlashcardTopic {
  id: string;
  paper: string;
  section: string;
  name: string;
  count: number;
}

/** The topics under their section headings, in specification order. */
export function topicsBySection(topics: FlashcardTopic[]): { section: string; paper: string; topics: FlashcardTopic[] }[] {
  const groups: { section: string; paper: string; topics: FlashcardTopic[] }[] = [];
  for (const topic of topics) {
    const last = groups[groups.length - 1];
    if (last && last.section === topic.section) last.topics.push(topic);
    else groups.push({ section: topic.section, paper: topic.paper, topics: [topic] });
  }
  return groups;
}

/** "specimen" to "Specimen paper", "AS2024" to "AS 2024"; a year stays as it is. */
export function seriesLabel(series: string | null): string | null {
  if (!series) return null;
  if (series === 'specimen') return 'Specimen paper';
  const as = /^AS(\d{4})$/.exec(series);
  if (as) return `AS ${as[1]}`;
  return series;
}

/** The small line over a card: its paper and its marks. */
export function cardMeta(card: Flashcard): string {
  return [seriesLabel(card.series), card.marks ? `${card.marks} marks` : null].filter(Boolean).join(' · ');
}
