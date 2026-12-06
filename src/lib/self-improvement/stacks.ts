/**
 * The stack tracker: types, limits and the maths behind "is it working", kept
 * pure so the page and the tests agree.
 *
 * A stack is a group of things somebody is trying at once. The product is the
 * verdict on each one, and the rules here follow what the N-of-1 trial
 * literature says about judging an intervention on a sample of one:
 *
 *  * Decide what you expect to notice BEFORE you can see the result. Written
 *    down at the start, it is the only defence against deciding afterwards
 *    that whatever happened was the point. So the expectation is captured when
 *    the item is added and shown back at review time.
 *  * Run it long enough. The honest timelines are weeks, not days: a retinoid
 *    needs eight to twelve, vitamin D eight or more to move a blood level,
 *    creatine three or four to saturate. The tool asks for a verdict only once
 *    the item's own trial length has passed, and says "too early" before that.
 *  * Change one thing at a time. Two items started in the same fortnight means
 *    that if something changes, nobody can say which one did it. The page
 *    points this out rather than forbidding it, because sometimes a new
 *    routine really does start all at once.
 *  * Rate coarsely and rarely. A five point "how is it going" once or twice a
 *    week beats a daily score that becomes a chore and gets abandoned.
 */

/** Longest a stack name can be, matched by the check constraint. */
export const MAX_STACK_NAME = 60;
export const MAX_ITEM_NAME = 80;
export const MAX_ITEM_DETAIL = 200;
export const MAX_ITEM_EXPECTATION = 400;
export const MAX_REVIEW_NOTE = 2000;
export const MAX_NOTE_BODY = 4000;

/**
 * How many stacks an account may hold, and how many live items each may carry.
 *
 * The same reasoning as the habit cap: a page of forty things you are "trying"
 * is a page of forty things you are not actually evaluating. The item cap is
 * generous because a real skincare routine with cleanser, actives, moisturiser
 * and sunscreen in both AM and PM is already ten lines.
 */
export const MAX_STACKS = 12;
export const MAX_ITEMS_PER_STACK = 40;

/** How far back a review or note may be filed. */
export const REVIEW_BACKFILL_DAYS = 30;

/**
 * How far back an item's start date may be. People add the tracker after they
 * have been taking creatine for a year, and the start date should be allowed
 * to say so.
 */
export const START_BACKFILL_DAYS = 730;

/**
 * What the server functions say when the session token is missing or expired.
 * The page matches on it to show
 * the sign-in prompt instead of an error, since it is an expected state.
 */
export const STACKS_SIGN_IN_MESSAGE = "Sign in to use your stacks.";

export const STACK_KINDS = [
  "supplements",
  "skincare",
  "sleep",
  "training",
  "study",
  "other",
] as const;
export type StackKind = (typeof STACK_KINDS)[number];

export const ITEM_STATUSES = ["trying", "keeping", "paused", "dropped"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

/** Statuses under which the item is currently being taken or done. */
export function isOn(status: ItemStatus): boolean {
  return status === "trying" || status === "keeping";
}

export type NoteKind = "note" | "started" | ItemStatus;

export interface Stack {
  id: string;
  name: string;
  kind: StackKind;
  sortOrder: number;
  createdAt: string;
}

export interface StackItem {
  id: string;
  stackId: string;
  name: string;
  /** Dose, timing, brand or form, as one line. */
  detail: string;
  /** What the person expected to notice, written before they could tell. */
  expectation: string;
  /** Local calendar day, YYYY-MM-DD. */
  startedOn: string;
  stoppedOn: string | null;
  status: ItemStatus;
  /** Days to run before the tool asks for a verdict. */
  judgeAfterDays: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface StackReview {
  itemId: string;
  day: string;
  /** 1 worse, 2 nothing yet, 3 hard to say, 4 some benefit, 5 clearly helping. */
  rating: number;
  note: string;
  createdAt: string;
}

export interface StackNote {
  id: string;
  stackId: string;
  /** Null for a note about the stack as a whole. */
  itemId: string | null;
  day: string;
  kind: NoteKind;
  body: string;
  createdAt: string;
}

/** Everything the page needs, in one payload. */
export interface StackData {
  stacks: Stack[];
  items: StackItem[];
  reviews: StackReview[];
  notes: StackNote[];
}

export interface StackKindInfo {
  label: string;
  /** Default trial length for a new item, in days. */
  judgeAfterDays: number;
  /** What a review of something in this stack should be looking at. */
  reviewHint: string;
  /** Starter items offered on an empty stack. */
  suggestions: string[];
}

/**
 * Per kind defaults. The trial lengths are the point: they come from how long
 * each sort of thing takes to show an effect, not from how long people are
 * willing to wait.
 *
 * Supplements: creatine saturates in about four weeks on a maintenance dose,
 * magnesium shows in four to six, vitamin D serum levels plateau at week eight,
 * omega-3 takes four to six months to reach equilibrium in tissue. Most people
 * give up on a supplement at three to four weeks, which is before most of them
 * can have done anything, so eight weeks is the default and the quick ones can
 * be shortened. Skincare: the AAD says six to eight weeks to see improvement
 * from an acne product and the British Association of Dermatologists says two
 * to four months for the full effect, with retinoids getting worse for a few
 * weeks first. Sleep and study: the effect of a routine change shows in a
 * fortnight or it is not showing.
 */
export const STACK_KIND_INFO: Record<StackKind, StackKindInfo> = {
  supplements: {
    label: "Supplements",
    judgeAfterDays: 56,
    reviewHint:
      "Against what you wrote you expected. Energy, sleep, recovery and mood all move with exams and weather too, so be slow to credit the capsule.",
    suggestions: ["Creatine", "Vitamin D", "Magnesium", "Omega-3", "Multivitamin", "Protein"],
  },
  skincare: {
    label: "Skincare",
    judgeAfterDays: 56,
    reviewHint:
      "Texture, breakouts, redness and dryness. A new active can make things worse for the first few weeks before it helps; stinging, swelling or a rash is not that, and means stop.",
    suggestions: ["Cleanser", "Moisturiser", "SPF", "Retinoid", "Vitamin C", "Niacinamide"],
  },
  sleep: {
    label: "Sleep",
    judgeAfterDays: 14,
    reviewHint:
      "How quickly you fell asleep, how often you woke, and how you felt at 10am. Not how many hours a watch says.",
    suggestions: [
      "Phone out of the room",
      "Same wake time",
      "No caffeine after 2pm",
      "Magnesium",
      "Blackout blind",
    ],
  },
  training: {
    label: "Training",
    judgeAfterDays: 28,
    reviewHint:
      "The numbers in your log, how recovered you feel, and whether you actually turned up. Four weeks is one block; judge the block.",
    suggestions: ["New programme", "Extra rest day", "Pre-workout", "Morning sessions"],
  },
  study: {
    label: "Study",
    judgeAfterDays: 14,
    reviewHint:
      "Did you do the work, and did it stick? Marks lag by weeks, so judge the sitting down rather than the grade for now.",
    suggestions: ["Pomodoro blocks", "Phone in a drawer", "Library mornings", "Active recall"],
  },
  other: {
    label: "Other",
    judgeAfterDays: 28,
    reviewHint: "Against what you wrote you expected, and nothing else.",
    suggestions: [],
  },
};

/** Trial lengths offered when adding an item, in days. */
export const JUDGE_AFTER_OPTIONS: number[] = [7, 14, 21, 28, 42, 56, 84, 112, 168];

export function judgeAfterLabel(days: number): string {
  if (days === 7) return "A week";
  if (days % 7 === 0) return `${days / 7} weeks`;
  return `${days} days`;
}

export const RATING_LABELS: Record<number, string> = {
  1: "Worse",
  2: "Nothing yet",
  3: "Hard to say",
  4: "Some benefit",
  5: "Clearly helping",
};

export function ratingLabel(rating: number | null): string {
  if (rating == null) return "Not rated";
  return RATING_LABELS[rating] ?? "Not rated";
}

export const STATUS_LABELS: Record<ItemStatus, string> = {
  trying: "Trying",
  keeping: "Keeping",
  paused: "Paused",
  dropped: "Dropped",
};

export function isStackKind(value: unknown): value is StackKind {
  return typeof value === "string" && (STACK_KINDS as readonly string[]).includes(value);
}

export function isItemStatus(value: unknown): value is ItemStatus {
  return typeof value === "string" && (ITEM_STATUSES as readonly string[]).includes(value);
}

export function isValidRating(rating: unknown): rating is number {
  return typeof rating === "number" && Number.isInteger(rating) && rating >= 1 && rating <= 5;
}

/** Collapse whitespace in a one line field without altering the words. */
export function cleanLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Trim trailing whitespace only, keeping the line breaks somebody wrote. */
export function cleanBlock(value: string): string {
  return value.replace(/\s+$/, "");
}

export function isValidStackName(name: string): boolean {
  const clean = cleanLine(name);
  return clean.length >= 1 && clean.length <= MAX_STACK_NAME;
}

export function isValidItemName(name: string): boolean {
  const clean = cleanLine(name);
  return clean.length >= 1 && clean.length <= MAX_ITEM_NAME;
}

/** Clamp a trial length to something the table accepts. */
export function normaliseJudgeAfter(days: number, fallback: number): number {
  if (!Number.isFinite(days)) return fallback;
  return Math.min(182, Math.max(7, Math.round(days)));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from `from` to `to`, negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/**
 * Days the item has been on, ending today or on the day it was stopped.
 *
 * Inclusive of the start day, so something started today reads as day 1
 * rather than day 0. Never negative: a start date of tomorrow (which the
 * server allows, for somebody setting up tonight what they begin in the
 * morning) reads as zero days.
 */
export function daysOn(item: Pick<StackItem, "startedOn" | "stoppedOn">, today: string): number {
  const end = item.stoppedOn && item.stoppedOn < today ? item.stoppedOn : today;
  return Math.max(0, daysBetween(item.startedOn, end) + 1);
}

/** "3 days", "6 weeks", "4 months", for the item card. */
export function durationLabel(days: number): string {
  if (days < 14) return `${days} ${days === 1 ? "day" : "days"}`;
  if (days < 90) {
    const weeks = Math.floor(days / 7);
    return `${weeks} ${weeks === 1 ? "week" : "weeks"}`;
  }
  const months = Math.floor(days / 30);
  return `${months} ${months === 1 ? "month" : "months"}`;
}

export type Trend = "up" | "down" | "flat" | null;

export interface ItemSummary {
  daysOn: number;
  /** True once the trial length has passed and the item is still "trying". */
  dueVerdict: boolean;
  /** Days until the trial length is reached, zero once it has been. */
  daysUntilDue: number;
  reviewCount: number;
  lastRating: number | null;
  lastReviewDay: string | null;
  /** The last few ratings, oldest first, for the strip on the card. */
  recentRatings: number[];
  /** Direction of the last three ratings against the three before them. */
  trend: Trend;
  /** Days since the last review, or since the start if never reviewed. */
  daysSinceReview: number;
}

/** Reviews for one item, oldest first. */
export function reviewsFor(reviews: StackReview[], itemId: string): StackReview[] {
  return reviews
    .filter((review) => review.itemId === itemId)
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Direction of travel, from the last three ratings against the three before.
 *
 * Needs at least four reviews to say anything, and only reports a move of
 * half a point or more. Three ratings of "hard to say" followed by one "some
 * benefit" is not a trend, and a tool that calls it one is teaching people to
 * over-read noise.
 */
export function trendOf(ratings: number[]): Trend {
  if (ratings.length < 4) return null;
  const recent = ratings.slice(-3);
  const earlier = ratings.slice(Math.max(0, ratings.length - 6), ratings.length - 3);
  const delta = mean(recent) - mean(earlier);
  if (delta >= 0.5) return "up";
  if (delta <= -0.5) return "down";
  return "flat";
}

export function summariseItem(item: StackItem, reviews: StackReview[], today: string): ItemSummary {
  const own = reviewsFor(reviews, item.id);
  const ratings = own.map((review) => review.rating);
  const on = daysOn(item, today);
  const last = own.length > 0 ? own[own.length - 1] : null;
  const daysUntilDue = Math.max(0, item.judgeAfterDays - on);
  return {
    daysOn: on,
    dueVerdict: item.status === "trying" && daysUntilDue === 0,
    daysUntilDue,
    reviewCount: own.length,
    lastRating: last ? last.rating : null,
    lastReviewDay: last ? last.day : null,
    recentRatings: ratings.slice(-8),
    trend: trendOf(ratings),
    daysSinceReview: last ? Math.max(0, daysBetween(last.day, today)) : on - 1,
  };
}

/**
 * Items in one stack that started within a fortnight of each other and are
 * both still on.
 *
 * The one-variable-at-a-time rule is the oldest one in self-experimentation,
 * and the most ignored. This does not stop anyone; it names the pairs so the
 * person knows that if the skin clears up next month they will not know
 * whether to thank the retinoid or the new moisturiser.
 */
export const OVERLAP_DAYS = 14;

export function startedTogether(items: StackItem[]): [StackItem, StackItem][] {
  const live = items
    .filter((item) => isOn(item.status))
    .sort((a, b) => (a.startedOn < b.startedOn ? -1 : a.startedOn > b.startedOn ? 1 : 0));
  const pairs: [StackItem, StackItem][] = [];
  for (let i = 0; i < live.length; i += 1) {
    for (let j = i + 1; j < live.length; j += 1) {
      if (daysBetween(live[i].startedOn, live[j].startedOn) <= OVERLAP_DAYS) {
        pairs.push([live[i], live[j]]);
      }
    }
  }
  return pairs;
}

/** The order the page lists statuses in: what is on first, what is off last. */
export const STATUS_ORDER: ItemStatus[] = ["trying", "keeping", "paused", "dropped"];

/** One line under each status heading, so the four words mean the same thing to everyone. */
export const STATUS_GROUP_INTRO: Record<ItemStatus, string> = {
  trying: "On, and not yet judged.",
  keeping: "On, and judged worth it.",
  paused: "Off for now, with the history kept.",
  dropped: "Off, and judged not worth it or not tolerated.",
};

export function itemsByStatus(items: StackItem[]): Record<ItemStatus, StackItem[]> {
  const groups: Record<ItemStatus, StackItem[]> = {
    trying: [],
    keeping: [],
    paused: [],
    dropped: [],
  };
  const sorted = [...items].sort(
    (a, b) => a.sortOrder - b.sortOrder || (a.createdAt < b.createdAt ? -1 : 1),
  );
  for (const item of sorted) groups[item.status].push(item);
  return groups;
}

/** A row in the stack's log, whichever table it came from. */
export interface TimelineEntry {
  key: string;
  day: string;
  createdAt: string;
  itemId: string | null;
  kind: NoteKind | "review";
  rating: number | null;
  body: string;
}

/**
 * Reviews and notes for one stack, merged and newest first.
 *
 * This is the "what was I doing in March" view, so it includes the status
 * changes as well as what was written, and it is bounded by the caller.
 */
export function timelineFor(
  stackId: string,
  items: StackItem[],
  reviews: StackReview[],
  notes: StackNote[],
  limit = 50,
): TimelineEntry[] {
  const itemIds = new Set(items.filter((item) => item.stackId === stackId).map((item) => item.id));
  const entries: TimelineEntry[] = [];
  for (const review of reviews) {
    if (!itemIds.has(review.itemId)) continue;
    entries.push({
      key: `review-${review.itemId}-${review.day}`,
      day: review.day,
      createdAt: review.createdAt,
      itemId: review.itemId,
      kind: "review",
      rating: review.rating,
      body: review.note,
    });
  }
  for (const note of notes) {
    if (note.stackId !== stackId) continue;
    entries.push({
      key: `note-${note.id}`,
      day: note.day,
      createdAt: note.createdAt,
      itemId: note.itemId,
      kind: note.kind,
      rating: null,
      body: note.body,
    });
  }
  entries.sort((a, b) => {
    if (a.day !== b.day) return a.day < b.day ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
  });
  return entries.slice(0, limit);
}

/** What a status change reads as in the log. */
export function statusEventLabel(kind: NoteKind | "review"): string {
  switch (kind) {
    case "started":
      return "Started";
    case "trying":
      return "Back to trying";
    case "keeping":
      return "Marked as keeping";
    case "paused":
      return "Paused";
    case "dropped":
      return "Dropped";
    case "review":
      return "Review";
    default:
      return "Note";
  }
}

/**
 * Validate a note body. Throws messages meant to be shown as-is, matching the
 * rest of the server functions in this section.
 */
export function assertValidNote(body: string, max = MAX_NOTE_BODY): string {
  const clean = cleanBlock(String(body ?? ""));
  if (clean.trim().length === 0) throw new Error("Write something first.");
  if (clean.length > max) throw new Error("That note is too long to save.");
  return clean;
}

/**
 * Starter stacks offered when the account has none, in the order the kinds
 * are most often wanted.
 */
export const STACK_SUGGESTIONS: { name: string; kind: StackKind }[] = [
  { name: "Supplements", kind: "supplements" },
  { name: "Skincare", kind: "skincare" },
  { name: "Sleep", kind: "sleep" },
  { name: "Training", kind: "training" },
  { name: "Study", kind: "study" },
];

/**
 * Where an item's bar sits on a window of days, as percentages of the width.
 *
 * The bar view is borrowed from medication timelines in clinical software,
 * where a horizontal bar per drug from start to stop beat a table on every
 * task tested. It answers "what was I on in March" at a glance, which is the
 * question a list of statuses cannot. Returns null when the item was never on
 * inside the window.
 */
export const TIMELINE_DAYS = 84;

export interface BarSpan {
  /** Left edge, 0 to 100. */
  start: number;
  /** Width, 0 to 100. */
  width: number;
  /** True when the bar runs into the right edge, meaning it is still on. */
  open: boolean;
}

export function barSpan(
  item: Pick<StackItem, "startedOn" | "stoppedOn" | "status">,
  today: string,
  windowDays = TIMELINE_DAYS,
): BarSpan | null {
  // Offsets are days relative to today, so the window runs from -(n-1) to 0.
  const windowStart = -(windowDays - 1);
  const startOffset = Math.max(windowStart, daysBetween(today, item.startedOn));
  const stoppedOffset = item.stoppedOn ? daysBetween(today, item.stoppedOn) : 0;
  const endOffset = isOn(item.status) ? 0 : Math.min(0, stoppedOffset);
  if (startOffset > 0) return null;
  if (endOffset < windowStart) return null;
  const start = ((startOffset - windowStart) / windowDays) * 100;
  const width = ((endOffset - startOffset + 1) / windowDays) * 100;
  return {
    start: Math.max(0, Math.min(100, start)),
    width: Math.max(0, Math.min(100 - start, width)),
    open: isOn(item.status),
  };
}
