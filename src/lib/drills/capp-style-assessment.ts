/**
 * The Capp-Style Assessment on the phone: what one item's controls add up to, the words
 * under them, the tallies per section and the recent runs the next draw avoids.
 *
 * The items, the key and the scoring come from the website, vendored in
 * `site/capp-style.ts`; this file never scores anything itself. It turns the screen's state
 * into the answer string the site's `scoreCappAnswer` reads, so a phone run scores exactly
 * as a run on the site does.
 */

import { RECENT_SESSIONS_READ, idsInSession } from './site/bank-rotation';
import {
  CAPP_SEPARATOR,
  CAPP_SLIDER_MAX,
  CAPP_SLIDER_START,
  ordinal,
  type CappItem,
  type CappMostLeastItem,
  type CappRankItem,
  type CappSection,
  type CappTypeItem,
} from './site/capp-style';

export const CAPP_SECTION_ORDER: readonly CappSection[] = ['situational', 'behavioural', 'numerical'];

/** Everything the player has set on the item on screen. Cleared for every item. */
export type CappDraft = {
  /** Ids (or row labels) in the order tapped, for a ranked scenario or a rank-the-rows item. */
  order: string[];
  most: string | null;
  least: string | null;
  slider: number;
  sliderMoved: boolean;
  pick: string | null;
  typed: string;
};

export const EMPTY_DRAFT: CappDraft = {
  order: [],
  most: null,
  least: null,
  slider: CAPP_SLIDER_START,
  sliderMoved: false,
  pick: null,
  typed: '',
};

/** Whether the draft holds anything the Clear button would take away. */
export function draftTouched(draft: CappDraft): boolean {
  return (
    draft.order.length > 0 ||
    draft.most !== null ||
    draft.least !== null ||
    draft.sliderMoved ||
    draft.pick !== null ||
    draft.typed !== ''
  );
}

/**
 * The answer string the draft amounts to, or null while it is incomplete: ids joined by
 * commas for a ranking, "most,least" for a pair, the slider position, an option's text,
 * the typed number, or row labels in order. The same strings the site submits.
 */
export function cappAnswer(item: CappItem, draft: CappDraft): string | null {
  switch (item.kind) {
    case 'rank':
      return draft.order.length === item.responses.length ? draft.order.join(CAPP_SEPARATOR) : null;
    case 'mostLeast':
      return draft.most && draft.least ? `${draft.most}${CAPP_SEPARATOR}${draft.least}` : null;
    case 'slider':
      return draft.sliderMoved ? String(draft.slider) : null;
    case 'pick':
      return draft.pick;
    case 'type': {
      const typed = draft.typed.trim();
      return typed && /\d/.test(typed) ? typed : null;
    }
    case 'rankRows':
      return draft.order.length === item.key.length ? draft.order.join(CAPP_SEPARATOR) : null;
    default:
      return null;
  }
}

/** The line under an item that says what to do next, as the site words it. */
export function cappStatus(item: CappItem, draft: CappDraft): string {
  const complete = cappAnswer(item, draft) !== null;
  switch (item.kind) {
    case 'rank':
      return complete
        ? 'All ranked. Confirm, or tap a card to change it.'
        : draft.order.length === 0
          ? 'Tap what you would most likely do.'
          : `Tap your number ${draft.order.length + 1} of ${item.responses.length}.`;
    case 'mostLeast':
      return complete
        ? 'Confirm, or change a pick.'
        : draft.most
          ? 'Now mark the least likely.'
          : 'Mark the most likely and the least likely.';
    case 'slider':
      return draft.sliderMoved ? 'Confirm, or move the slider again.' : 'Move the slider toward the one more like you.';
    case 'pick':
      return complete ? 'Confirm, or pick another option.' : 'Pick one option.';
    case 'type':
      return 'Type the number, then confirm.';
    case 'rankRows':
      return complete
        ? 'All ranked. Confirm, or tap a row to change it.'
        : draft.order.length === 0
          ? 'Tap the row that ranks highest.'
          : `Tap the row that ranks ${draft.order.length + 1}.`;
    default:
      return '';
  }
}

/** Tapping a card or row: an unranked one takes the next rank, a ranked one gives its rank up. */
export function toggleOrder(order: readonly string[], id: string, limit: number): string[] {
  if (order.includes(id)) return order.filter((other) => other !== id);
  return order.length < limit ? [...order, id] : [...order];
}

/**
 * Marking a response most or least likely. Tapping the same mark again takes it off, and a
 * response cannot be both, so marking one end clears the other on that response.
 */
export function markMostLeast(
  draft: Pick<CappDraft, 'most' | 'least'>,
  which: 'most' | 'least',
  id: string,
): Pick<CappDraft, 'most' | 'least'> {
  if (which === 'most') {
    return { most: draft.most === id ? null : id, least: draft.least === id ? null : draft.least };
  }
  return { least: draft.least === id ? null : id, most: draft.most === id ? null : draft.most };
}

/** The keys of the in-app number pad that a typed answer uses. */
export type TypedKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | '-' | 'back';

/** The longest typed answer kept. The site refuses anything over forty characters. */
export const TYPED_MAX_LENGTH = 12;

/**
 * A typed answer after one key: digits append, one decimal point at most, the minus sign
 * toggles at the front (a percentage change can be a fall), and back deletes.
 */
export function typeKey(typed: string, key: TypedKey): string {
  if (key === 'back') return typed.slice(0, -1);
  if (key === '-') return typed.startsWith('-') ? typed.slice(1) : `-${typed}`;
  if (typed.replace('-', '').length >= TYPED_MAX_LENGTH) return typed;
  if (key === '.') {
    if (typed.includes('.')) return typed;
    return /\d$/.test(typed) ? `${typed}.` : `${typed}0.`;
  }
  return `${typed}${key}`;
}

/** "Answer in £", "Answer in percent", "Answer as a number": the hint by the box. */
export function typedHint(item: CappTypeItem): string {
  if (!item.prefix && !item.suffix) return 'Answer as a number';
  const suffix = item.suffix === '%' ? 'percent' : item.suffix === 'm' ? 'millions' : item.suffix;
  return `Answer in ${item.prefix}${suffix ? ` ${suffix}` : ''}`.replace('in  ', 'in ').trim();
}

/** The slider position under a finger at `x` along a track `width` wide, 0 to the maximum. */
export function sliderValueAt(x: number, width: number): number {
  if (!(width > 0)) return CAPP_SLIDER_START;
  const value = Math.round((x / width) * CAPP_SLIDER_MAX);
  return Math.max(0, Math.min(CAPP_SLIDER_MAX, value));
}

/** What a screen reader hears for the slider. */
export function sliderValueText(value: number): string {
  const side =
    value < CAPP_SLIDER_START
      ? 'toward the first statement'
      : value > CAPP_SLIDER_START
        ? 'toward the second statement'
        : 'in the middle';
  return `${value} of ${CAPP_SLIDER_MAX}, ${side}`;
}

/* -------------------------------------------------------------------------
 * The run's tallies.
 * ---------------------------------------------------------------------- */

export type SectionTally = { points: number; max: number; seconds: number; answered: number };
export type CappTallies = Record<CappSection, SectionTally>;

export function emptyTallies(): CappTallies {
  const empty = () => ({ points: 0, max: 0, seconds: 0, answered: 0 });
  return { situational: empty(), behavioural: empty(), numerical: empty() };
}

export function addTally(
  tallies: CappTallies,
  section: CappSection,
  points: number,
  max: number,
  seconds: number,
): CappTallies {
  const current = tallies[section];
  return {
    ...tallies,
    [section]: {
      points: current.points + points,
      max: current.max + max,
      seconds: current.seconds + seconds,
      answered: current.answered + 1,
    },
  };
}

/** Which part of the sitting an item is in: "1 of 3", counting only the parts the run has. */
export function partOf(item: CappItem, items: readonly CappItem[]): { part: number; total: number } {
  const present = CAPP_SECTION_ORDER.filter((section) => items.some((other) => other.section === section));
  return { part: present.indexOf(item.section) + 1, total: present.length };
}

/** For each step of the key in the review, what the player did differently, or null. */
export function situationalNotes(item: CappRankItem | CappMostLeastItem, answer: string | null): (string | null)[] {
  const yours = answer ? answer.split(CAPP_SEPARATOR) : null;
  const count = item.key.length;
  return item.key.map((id, rank) => {
    if (!yours) return null;
    if (item.kind === 'rank') {
      const position = yours.indexOf(id) + 1;
      return position > 0 && position !== rank + 1 ? `you had it ${ordinal(position)}` : null;
    }
    if (yours[0] === id && rank !== 0) return 'you picked it as most likely';
    if (yours[1] === id && rank !== count - 1) return 'you picked it as least likely';
    return null;
  });
}

/* -------------------------------------------------------------------------
 * Recent runs, so the next run draws the scenarios met longest ago first.
 * ---------------------------------------------------------------------- */

/** Stored runs read back: lists of string ids, most recent first, at most the window's worth. */
export function parseRecentRuns(raw: string | null): string[][] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((run): run is unknown[] => Array.isArray(run))
      .map((run) => run.filter((id): id is string => typeof id === 'string'))
      .slice(0, RECENT_SESSIONS_READ);
  } catch {
    return [];
  }
}

/** The runs to store after a run of `items`: that run first, then the older ones. */
export function withRecentRun(items: unknown, previous: readonly string[][]): string[][] {
  const ids = idsInSession(items);
  if (ids.length === 0) return previous.slice(0, RECENT_SESSIONS_READ);
  return [ids, ...previous].slice(0, RECENT_SESSIONS_READ);
}
