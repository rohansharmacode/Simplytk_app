/**
 * Copied from simplytk.com (src/lib/decks.ts); keep the two in step.
 *
 * Your own flashcard decks: the shapes, the limits, the review schedule and
 * the import parser.
 *
 * Client-safe and pure, so the page, the server functions and the tests all
 * agree on when a card is due and what a pasted export turns into. The paid
 * past paper decks are a different thing and live in flashcards.ts.
 *
 * The schedule is the SM-2 family that Anki made familiar: every card carries
 * an ease and an interval, a good answer multiplies the interval by the ease,
 * a miss sends the card back to the start and makes it a little harder. Four
 * answers rather than two, because "I got it but only just" and "that was
 * instant" should not push a card the same distance.
 */

/** How many decks one account may hold. */
export const MAX_DECKS = 50;
/** How many cards one deck may hold. */
export const MAX_CARDS_PER_DECK = 500;
/** How many cards one request may add, so an import is one bounded write. */
export const MAX_CARDS_PER_ADD = 500;
export const MAX_DECK_NAME = 80;
export const MAX_DECK_SUBJECT = 40;
export const MAX_CARD_FRONT = 1000;
export const MAX_CARD_BACK = 2000;
/** How much pasted text the importer reads. */
export const MAX_IMPORT_CHARS = 200_000;
/** How much of somebody's notes goes to the model for card writing. */
export const MAX_NOTES_CHARS = 8000;
export const MIN_NOTES_CHARS = 80;
/** The most cards one run of the card writer returns. */
export const MAX_GENERATED_CARDS = 20;

export const GRADES = ["again", "hard", "good", "easy"] as const;
export type Grade = (typeof GRADES)[number];

export const GRADE_LABELS: Record<Grade, string> = {
  again: "Again",
  hard: "Hard",
  good: "Good",
  easy: "Easy",
};

export function isGrade(value: unknown): value is Grade {
  return typeof value === "string" && (GRADES as readonly string[]).includes(value);
}

/** What the schedule keeps for one card. */
export interface CardSchedule {
  /** The interval multiplier. Starts at 2.5, never below 1.3. */
  ease: number;
  /** Days until the card comes back after the last answer. 0 for a new card. */
  intervalDays: number;
  /** Answers in a row that were not "again". */
  reps: number;
  /** Times the card was answered "again" after having been learned. */
  lapses: number;
  /** When it is next due, as an ISO instant. */
  dueAt: string;
}

export interface DeckCard extends CardSchedule {
  id: string;
  front: string;
  back: string;
  lastReviewedAt: string | null;
}

export interface DeckSummary {
  id: string;
  name: string;
  subject: string;
  /** The token in the share link, or null while the deck is private. */
  shareId: string | null;
  cardCount: number;
  dueCount: number;
  updatedAt: string;
}

export interface CardDraft {
  front: string;
  back: string;
}

export const START_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3.2;
/** A year is long enough: past that a card is known, and exams come sooner. */
export const MAX_INTERVAL_DAYS = 365;
/** How soon a missed card comes back in the same sitting. */
export const RELEARN_MINUTES = 10;

const DAY_MS = 24 * 60 * 60 * 1000;

export function newSchedule(now: Date = new Date()): CardSchedule {
  return { ease: START_EASE, intervalDays: 0, reps: 0, lapses: 0, dueAt: now.toISOString() };
}

function clampEase(ease: number): number {
  if (!Number.isFinite(ease)) return START_EASE;
  return Math.min(MAX_EASE, Math.max(MIN_EASE, Math.round(ease * 100) / 100));
}

/** A stored schedule made safe to compute with, whatever the row held. */
export function normaliseSchedule(
  input: Partial<CardSchedule>,
  now: Date = new Date(),
): CardSchedule {
  const interval = Number(input.intervalDays);
  const reps = Number(input.reps);
  const lapses = Number(input.lapses);
  const due = typeof input.dueAt === "string" ? Date.parse(input.dueAt) : Number.NaN;
  return {
    ease: clampEase(Number(input.ease)),
    intervalDays: Number.isFinite(interval)
      ? Math.min(MAX_INTERVAL_DAYS, Math.max(0, Math.round(interval)))
      : 0,
    reps: Number.isFinite(reps) ? Math.max(0, Math.round(reps)) : 0,
    lapses: Number.isFinite(lapses) ? Math.max(0, Math.round(lapses)) : 0,
    dueAt: Number.isFinite(due) ? new Date(due).toISOString() : now.toISOString(),
  };
}

/**
 * The schedule after one answer.
 *
 * A card with no reps is being learned: good brings it back tomorrow, easy in
 * four days. After that the interval grows by the ease. Hard still moves the
 * card forward, slowly, and costs a little ease; again resets it and costs
 * more, and the card returns in ten minutes so the sitting ends with it right.
 */
export function schedule(
  current: CardSchedule,
  grade: Grade,
  now: Date = new Date(),
): CardSchedule {
  const card = normaliseSchedule(current, now);
  const learned = card.reps > 0 && card.intervalDays > 0;

  if (grade === "again") {
    return {
      ease: clampEase(card.ease - 0.2),
      intervalDays: 0,
      reps: 0,
      lapses: card.lapses + (learned ? 1 : 0),
      dueAt: new Date(now.getTime() + RELEARN_MINUTES * 60 * 1000).toISOString(),
    };
  }

  let interval: number;
  let ease = card.ease;
  if (grade === "hard") {
    interval = learned ? Math.max(card.intervalDays + 1, Math.round(card.intervalDays * 1.2)) : 1;
    ease -= 0.15;
  } else if (grade === "good") {
    interval = learned ? Math.max(card.intervalDays + 1, Math.round(card.intervalDays * ease)) : 1;
  } else {
    interval = learned
      ? Math.max(card.intervalDays + 2, Math.round(card.intervalDays * ease * 1.3))
      : 4;
    ease += 0.15;
  }
  interval = Math.min(MAX_INTERVAL_DAYS, Math.max(1, interval));

  return {
    ease: clampEase(ease),
    intervalDays: interval,
    reps: card.reps + 1,
    lapses: card.lapses,
    dueAt: new Date(now.getTime() + interval * DAY_MS).toISOString(),
  };
}

/** "10 min", "1 day", "3 weeks": what a button says the answer will do. */
export function intervalLabel(current: CardSchedule, grade: Grade, now: Date = new Date()): string {
  const next = schedule(current, grade, now);
  if (next.intervalDays === 0) return `${RELEARN_MINUTES} min`;
  const days = next.intervalDays;
  if (days === 1) return "1 day";
  if (days < 14) return `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / 30)} months`;
}

export function isDue(card: Pick<CardSchedule, "dueAt">, now: Date = new Date()): boolean {
  const due = Date.parse(card.dueAt);
  return !Number.isFinite(due) || due <= now.getTime();
}

/** The cards to study now, the longest overdue first, new cards last. */
export function dueCards<T extends DeckCard>(cards: T[], now: Date = new Date()): T[] {
  return cards
    .filter((card) => isDue(card, now))
    .sort((a, b) => {
      const aNew = a.lastReviewedAt == null ? 1 : 0;
      const bNew = b.lastReviewedAt == null ? 1 : 0;
      if (aNew !== bNew) return aNew - bNew;
      return Date.parse(a.dueAt) - Date.parse(b.dueAt);
    });
}

/** When the next card comes due, or null when the deck is empty. */
export function nextDueAt(cards: DeckCard[]): string | null {
  let soonest: number | null = null;
  for (const card of cards) {
    const due = Date.parse(card.dueAt);
    if (Number.isFinite(due) && (soonest == null || due < soonest)) soonest = due;
  }
  return soonest == null ? null : new Date(soonest).toISOString();
}

/** A card is "learned" once it has gone three weeks between two sightings. */
export const LEARNED_INTERVAL_DAYS = 21;

export function deckProgress(cards: DeckCard[]): {
  fresh: number;
  learning: number;
  learned: number;
} {
  const out = { fresh: 0, learning: 0, learned: 0 };
  for (const card of cards) {
    if (card.lastReviewedAt == null) out.fresh += 1;
    else if (card.intervalDays >= LEARNED_INTERVAL_DAYS) out.learned += 1;
    else out.learning += 1;
  }
  return out;
}

/** Collapses runs of spaces and trims, keeping the line breaks a card needs. */
export function cleanCardText(input: unknown, max: number): string {
  if (typeof input !== "string") return "";
  return (
    input
      .replace(/\r\n?/g, "\n")
      // Control characters other than tab and newline.
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
      .split("\n")
      .map((line) => line.replace(/[ \t]+/g, " ").trim())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, max)
  );
}

export function cleanDraft(draft: { front?: unknown; back?: unknown }): CardDraft | null {
  const front = cleanCardText(draft.front, MAX_CARD_FRONT);
  const back = cleanCardText(draft.back, MAX_CARD_BACK);
  if (!front || !back) return null;
  return { front, back };
}

export function cleanDeckName(input: unknown): string {
  return cleanCardText(input, MAX_DECK_NAME).replace(/\n+/g, " ");
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** An Anki field as plain text: line break tags kept as breaks, the rest dropped. */
export function stripHtml(input: string): string {
  return input
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\/\s*(div|p|li)\s*>/gi, "\n")
    .replace(/<[^>]{0,2000}>/g, "")
    .replace(/&(#x?[0-9a-f]{1,6}|[a-z]{2,6});/gi, (whole, code: string) => {
      const lower = code.toLowerCase();
      if (lower.startsWith("#")) {
        const point = lower.startsWith("#x")
          ? Number.parseInt(lower.slice(2), 16)
          : Number.parseInt(lower.slice(1), 10);
        return Number.isFinite(point) && point > 0 && point <= 0x10ffff
          ? String.fromCodePoint(point)
          : whole;
      }
      return ENTITIES[lower] ?? whole;
    });
}

export const IMPORT_SEPARATORS = ["tab", "semicolon", "comma", "dash"] as const;
export type ImportSeparator = (typeof IMPORT_SEPARATORS)[number];

export const SEPARATOR_LABELS: Record<ImportSeparator, string> = {
  tab: "Tab (Anki and Quizlet exports)",
  semicolon: "Semicolon",
  comma: "Comma",
  dash: "Dash with spaces ( - )",
};

const SEPARATOR_TEXT: Record<ImportSeparator, string> = {
  tab: "\t",
  semicolon: ";",
  comma: ",",
  dash: " - ",
};

function isSeparator(value: string): value is ImportSeparator {
  return (IMPORT_SEPARATORS as readonly string[]).includes(value);
}

/**
 * Which separator a paste uses. Anki says so in a header line; otherwise the
 * first one, in order of how unlikely it is to turn up inside a card, that
 * splits most of the lines.
 */
export function detectSeparator(text: string): ImportSeparator {
  const header = /^#separator:(.+)$/im.exec(text);
  if (header) {
    const named = header[1].trim().toLowerCase();
    if (named === "tab" || named === "\\t") return "tab";
    if (named === "semicolon" || named === ";") return "semicolon";
    if (named === "comma" || named === ",") return "comma";
  }
  const lines = text
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.startsWith("#"))
    .slice(0, 200);
  if (lines.length === 0) return "tab";
  for (const candidate of IMPORT_SEPARATORS) {
    const hits = lines.filter((line) => line.includes(SEPARATOR_TEXT[candidate])).length;
    if (hits >= Math.ceil(lines.length * 0.6)) return candidate;
  }
  return "tab";
}

/**
 * Splits pasted text into rows of fields. A field in double quotes may hold
 * the separator and line breaks, with a quote inside it written twice, which
 * is how Anki and every spreadsheet export a card with a new line in it.
 */
function splitRows(text: string, separator: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let fieldStart = true;
  let i = 0;
  const pushRow = () => {
    row.push(field);
    rows.push(row);
    row = [];
    field = "";
    fieldStart = true;
  };
  while (i < text.length) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i += 1;
        continue;
      }
      field += char;
      i += 1;
      continue;
    }
    if (char === '"' && fieldStart) {
      quoted = true;
      fieldStart = false;
      i += 1;
      continue;
    }
    if (text.startsWith(separator, i)) {
      row.push(field);
      field = "";
      fieldStart = true;
      i += separator.length;
      continue;
    }
    if (char === "\n") {
      pushRow();
      i += 1;
      continue;
    }
    field += char;
    fieldStart = false;
    i += 1;
  }
  if (field.length > 0 || row.length > 0) pushRow();
  return rows;
}

export interface ImportResult {
  cards: CardDraft[];
  /** Lines that had no second side, or were empty once cleaned. */
  skipped: number;
  /** Cards dropped because the same front and back appeared earlier. */
  duplicates: number;
  /** Cards left out because the paste held more than one deck may. */
  overLimit: number;
  separator: ImportSeparator;
}

/**
 * Cards from pasted text: an Anki "Notes in plain text" export, a Quizlet
 * export, or a list somebody typed with one card a line. The first field is
 * the front, the second the back, and anything after that (Anki tags, extra
 * fields) is left out.
 */
export function parseImport(
  raw: string,
  options: { separator?: ImportSeparator | "auto"; limit?: number } = {},
): ImportResult {
  const text = raw.slice(0, MAX_IMPORT_CHARS).replace(/\r\n?/g, "\n");
  const separator =
    options.separator && options.separator !== "auto" && isSeparator(options.separator)
      ? options.separator
      : detectSeparator(text);
  const limit = Math.max(0, Math.min(MAX_CARDS_PER_ADD, options.limit ?? MAX_CARDS_PER_ADD));
  const isHtml = /^#html:true\s*$/im.test(text);
  const body = text
    .split("\n")
    .filter((line) => !/^#[a-z ]+:/i.test(line))
    .join("\n");

  const result: ImportResult = { cards: [], skipped: 0, duplicates: 0, overLimit: 0, separator };
  const seen = new Set<string>();
  for (const fields of splitRows(body, SEPARATOR_TEXT[separator])) {
    if (fields.every((value) => !value.trim())) continue;
    const plain = (value: string | undefined) => {
      const text = value ?? "";
      return isHtml || /<[a-z/][^>]*>/i.test(text) ? stripHtml(text) : text;
    };
    // A dash or comma list keeps everything after the first separator as the
    // back, since a definition is where the extra commas are.
    const backRaw =
      separator === "tab" || separator === "semicolon"
        ? fields[1]
        : fields.slice(1).join(SEPARATOR_TEXT[separator]);
    const draft = cleanDraft({ front: plain(fields[0]), back: plain(backRaw) });
    if (!draft) {
      result.skipped += 1;
      continue;
    }
    const key = `${draft.front.toLowerCase()}\u0000${draft.back.toLowerCase()}`;
    if (seen.has(key)) {
      result.duplicates += 1;
      continue;
    }
    seen.add(key);
    if (result.cards.length >= limit) {
      result.overLimit += 1;
      continue;
    }
    result.cards.push(draft);
  }
  return result;
}

/** A deck as tab separated text, the format the importer and Anki both read. */
export function exportDeck(cards: CardDraft[]): string {
  const cell = (value: string) =>
    /["\t\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  return cards.map((card) => `${cell(card.front)}\t${cell(card.back)}`).join("\n");
}

/** The share token: long enough to be unguessable, safe in a path. */
export const SHARE_ID_PATTERN = /^[A-Za-z0-9_-]{16,40}$/;

export function sharePath(shareId: string): string {
  return `/flashcards/shared/${shareId}`;
}
