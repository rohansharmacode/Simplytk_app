/**
 * Habit tracker maths, kept pure so the page and the tests agree on what a
 * kept habit is.
 *
 * The rules follow the evidence on how habits actually form rather than what is
 * easiest to render. Lally's 2010 study is the closest thing this has to a
 * source of truth: automaticity took a median of 66 days to build, the spread
 * ran from 18 to 254, and, crucially, missing a single opportunity did not
 * measurably change the curve. A tracker whose only number is a consecutive-day
 * streak contradicts that. It tells somebody who has done a thing 27 days out of
 * 30 that they are on day zero, which is both false and the documented moment
 * people delete the app.
 *
 * So the numbers produced for every habit lead with the honest one:
 *
 *  * Consistency over the last 30 days (or since the habit started, when that
 *    is sooner), which is what the research says predicts a habit sticking.
 *    This is the headline.
 *  * Days done this week against the habit's own target, which is either a
 *    count ("four times a week") or a rota ("Monday, Wednesday, Friday"), so a
 *    four-times-a-week gym habit is not scored as three failures a week.
 *  * The streak, kept because it motivates, but demoted to a supporting figure
 *    and never the thing that reads as the verdict.
 *
 * On top of the per-habit figures there is one weighted score for the week
 * across every habit, graded into bands. That is the number that answers "how
 * did the week go" without making somebody add up eight percentages.
 *
 * A day can be ticked, skipped or neither. Skipped is for the day somebody was
 * ill, travelling or resting on purpose: it is left out of both sides of every
 * ratio, so it neither counts as kept nor as missed, and it does not break a
 * streak. Without it, being ill scored exactly like forgetting.
 */

import { BACKFILL_DAYS } from "./day";

/** Longest a habit name can be, matched by the check constraint. */
export const MAX_HABIT_NAME = 60;

/**
 * How many live habits one account may hold.
 *
 * Deliberately low. The common failure of every tracker is a list of fifteen
 * habits that becomes a daily list of fifteen small failures, and the fix is a
 * cap rather than advice nobody reads. Archiving one frees a slot.
 */
export const MAX_HABITS = 8;

/**
 * What a habit is for. The order here is the order the page groups them in,
 * careers first because that is what the site is for.
 */
export const HABIT_CATEGORIES = [
  "applications",
  "oa_prep",
  "study",
  "health",
  "mind",
  "other",
] as const;
export type HabitCategory = (typeof HABIT_CATEGORIES)[number];

export const HABIT_CATEGORY_INFO: Record<HabitCategory, { label: string; blurb: string }> = {
  applications: { label: "Applications", blurb: "Sending them, following up, networking." },
  oa_prep: {
    label: "OA and interview prep",
    blurb: "Games, drills, practice questions, firm prep.",
  },
  study: { label: "Study", blurb: "Lectures, problem sheets, revision." },
  health: { label: "Health", blurb: "Training, sleep, food, getting outside." },
  mind: { label: "Mind", blurb: "Reading, writing, meditation, less phone." },
  other: { label: "Everything else", blurb: "Anything that does not fit above." },
};

export function isHabitCategory(value: unknown): value is HabitCategory {
  return typeof value === "string" && (HABIT_CATEGORIES as readonly string[]).includes(value);
}

/**
 * How much a habit counts in the weekly score. Three steps, because "rate this
 * from 1 to 10" is a question nobody can answer about their own habits and
 * "does this matter a bit, a lot, or completely" is.
 */
export const HABIT_WEIGHTS = [1, 2, 3] as const;
export const DEFAULT_WEIGHT = 2;
export const WEIGHT_LABELS: Record<number, string> = {
  1: "Nice to have",
  2: "Matters",
  3: "Non-negotiable",
};

export function normaliseWeight(weight: number): number {
  if (!Number.isFinite(weight)) return DEFAULT_WEIGHT;
  return Math.min(3, Math.max(1, Math.round(weight)));
}

/**
 * Things elsewhere on the site that can tick a habit for you.
 *
 * Each one is a record the server already holds, so a linked habit is never
 * asking the person to log the same thing twice. The page reconciles them on
 * load rather than on every game finishing, which keeps twenty score-writing
 * code paths out of this.
 */
export const LINKED_SOURCES = ["oa_prep", "applications", "diary"] as const;
export type LinkedSource = (typeof LINKED_SOURCES)[number];

export interface LinkedSourceInfo {
  label: string;
  unit: string;
  units: string;
  /** Where the record comes from, for the explanation under the habit. */
  where: string;
  /** Where to go to earn today's tick. */
  to: string;
  /** Whether the count makes sense. A diary has one entry a day. */
  countable: boolean;
}

export const LINKED_SOURCE_INFO: Record<LinkedSource, LinkedSourceInfo> = {
  oa_prep: {
    label: "OA prep sessions",
    unit: "session",
    units: "sessions",
    where: "any OA prep game or drill you finish, including the daily challenge",
    to: "/oa-prep",
    countable: true,
  },
  applications: {
    label: "Applications sent",
    unit: "application",
    units: "applications",
    where: "an application marked as applied in My tracker",
    to: "/dashboard/applications",
    countable: true,
  },
  diary: {
    label: "A diary entry",
    unit: "entry",
    units: "entries",
    where: "writing anything in the daily diary",
    to: "/diary",
    countable: false,
  },
};

export function isLinkedSource(value: unknown): value is LinkedSource {
  return typeof value === "string" && (LINKED_SOURCES as readonly string[]).includes(value);
}

export const MAX_LINKED_COUNT = 20;

export function normaliseLinkedCount(count: number, source: LinkedSource | null): number {
  if (source == null || !LINKED_SOURCE_INFO[source].countable) return 1;
  if (!Number.isFinite(count)) return 1;
  return Math.min(MAX_LINKED_COUNT, Math.max(1, Math.round(count)));
}

export interface Habit {
  id: string;
  name: string;
  /** Days a week that counts as keeping it, 1 to 7. Equals the rota length when one is set. */
  targetPerWeek: number;
  category: HabitCategory;
  weight: number;
  /** Seven bits, bit 0 Sunday through bit 6 Saturday. Zero means any days. */
  scheduleMask: number;
  linkedSource: LinkedSource | null;
  /** How many of the linked thing make a tick, e.g. three applications. */
  linkedCount: number;
  sortOrder: number;
  archivedAt: string | null;
  createdAt: string;
}

/** A habit plus the days it was ticked or skipped, which is all the maths needs. */
export interface HabitWithDays extends Habit {
  /** Local day keys ticked as done, any order. */
  days: string[];
  /** Local day keys marked skipped, any order. */
  skipped: string[];
  /** For a linked habit, how many of the linked thing the server counted today. */
  linkedToday: number | null;
}

export type DayStatus = "done" | "skipped" | "none";

export interface HabitDay {
  day: string;
  status: DayStatus;
  /** False on a rota habit's off days. Always true for a count habit. */
  planned: boolean;
  isToday: boolean;
  /** Inside the backfill window and not in the future. */
  editable: boolean;
  /** After today. Only the month grid produces these. */
  future: boolean;
}

export interface HabitSummary {
  doneToday: boolean;
  skippedToday: boolean;
  /** Percentage of the expected days hit over the window. The headline. */
  consistency: number;
  /** How many days the consistency figure covers: 30, or fewer for a new habit. */
  consistencyDays: number;
  /** Ticks in the last seven days including today. */
  doneThisWeek: number;
  /** Skipped days in the last seven. */
  skippedThisWeek: number;
  /** What counts as keeping it this week once skipped days are taken out. */
  targetThisWeek: number;
  /** True once this week's target is met, whatever happened earlier. */
  onTarget: boolean;
  /** Share of this week's target kept, 0 to 1. Feeds the weighted score. */
  weekRatio: number;
  /** Consecutive planned days done, passing over skipped and off days. Alive until the end of today. */
  currentStreak: number;
  bestStreak: number;
  /** Consecutive completed weeks that met the target, for weekly habits. */
  weeksOnTarget: number;
  /** The last seven days, oldest first, for the grid. */
  week: HabitDay[];
}

/** Window the consistency figure is measured over, at most. */
export const CONSISTENCY_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

function shift(day: string, offset: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * DAY_MS).toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** Clamp a weekly target to the range the table accepts. */
export function normaliseTarget(target: number): number {
  if (!Number.isFinite(target)) return 7;
  return Math.min(7, Math.max(1, Math.round(target)));
}

/** Trim and collapse whitespace in a habit name, without altering the words. */
export function cleanHabitName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

export function isValidHabitName(name: string): boolean {
  const clean = cleanHabitName(name);
  return clean.length >= 1 && clean.length <= MAX_HABIT_NAME;
}

// ---------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------

/** One letter per weekday, indexed like getUTCDay (Sunday first). */
export const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];
export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Weekday picker order: Monday first, the way a UK week reads. */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function weekdayOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

export function maskFromDays(weekdays: number[]): number {
  let mask = 0;
  for (const weekday of weekdays) {
    if (Number.isInteger(weekday) && weekday >= 0 && weekday <= 6) mask |= 1 << weekday;
  }
  return mask;
}

export function daysFromMask(mask: number): number[] {
  return WEEKDAY_ORDER.filter((weekday) => (mask & (1 << weekday)) !== 0);
}

export function normaliseMask(mask: number): number {
  if (!Number.isFinite(mask)) return 0;
  return Math.min(127, Math.max(0, Math.round(mask)));
}

/** Planned days a week under a rota. Zero for a count habit. */
export function plannedDaysPerWeek(mask: number): number {
  let count = 0;
  for (let weekday = 0; weekday < 7; weekday += 1) if (mask & (1 << weekday)) count += 1;
  return count;
}

/** True when the habit is meant to happen on this day. Count habits plan every day. */
export function isPlannedDay(mask: number, day: string): boolean {
  if (mask === 0) return true;
  return (mask & (1 << weekdayOf(day))) !== 0;
}

/** "Mon, Wed, Fri", or "Every day" when all seven are picked. */
export function scheduleLabel(mask: number): string {
  const days = daysFromMask(mask);
  if (days.length === 7) return "Every day";
  if (days.length === 5 && days.every((weekday) => weekday >= 1 && weekday <= 5)) return "Weekdays";
  if (days.length === 2 && days.includes(6) && days.includes(0)) return "Weekends";
  return days.map((weekday) => WEEKDAY_SHORT[weekday]).join(", ");
}

/** How the target reads in the UI: the rota when there is one, else the count. */
export function targetLabel(targetPerWeek: number, scheduleMask = 0): string {
  if (scheduleMask > 0) return scheduleLabel(scheduleMask);
  const target = normaliseTarget(targetPerWeek);
  if (target === 7) return "Every day";
  if (target === 1) return "Once a week";
  return `${target} days a week`;
}

// ---------------------------------------------------------------------------
// Counting
// ---------------------------------------------------------------------------

/** Ticks inside the window ending at `today`, inclusive of both ends. */
export function countInWindow(days: Set<string>, today: string, windowDays: number): number {
  const earliest = shift(today, -(windowDays - 1));
  let count = 0;
  for (const day of days) {
    if (day >= earliest && day <= today) count += 1;
  }
  return count;
}

/** Planned days inside the window that were not skipped. */
function expectedInWindow(
  skipped: Set<string>,
  mask: number,
  today: string,
  windowDays: number,
): number {
  let count = 0;
  for (let offset = 0; offset < windowDays; offset += 1) {
    const day = shift(today, -offset);
    if (isPlannedDay(mask, day) && !skipped.has(day)) count += 1;
  }
  return count;
}

/**
 * What the habit owed over a window.
 *
 * A rota owes its planned days. A count habit owes target/7 of every day that
 * was not skipped, so a week with two sick days owes five sevenths of the
 * target rather than all of it.
 */
export function expectedDays(
  skipped: Set<string>,
  mask: number,
  targetPerWeek: number,
  today: string,
  windowDays: number,
): number {
  if (mask > 0) return expectedInWindow(skipped, mask, today, windowDays);
  const skippedInWindow = countInWindow(skipped, today, windowDays);
  return ((windowDays - skippedInWindow) * normaliseTarget(targetPerWeek)) / 7;
}

/** Kept share of what was owed, capped at 1 so doing extra reads as kept, not farmed. */
function ratio(done: number, expected: number): number {
  if (expected <= 0) return 1;
  return Math.min(1, done / expected);
}

/**
 * A day that neither counts nor breaks a streak: skipped on purpose, or an off
 * day on a rota.
 */
function passable(day: string, skipped: Set<string>, mask: number): boolean {
  return skipped.has(day) || !isPlannedDay(mask, day);
}

/**
 * Consecutive planned days done, ending today, or ending yesterday when today
 * is not done yet.
 *
 * The same rule the daily challenge streak uses: a streak stays alive through
 * the day it needs, so somebody who did it yesterday and has not done it yet
 * today sees their streak and the fact that it is at risk, rather than seeing
 * zero at exactly the moment the reminder is worth the most. Skipped days and
 * a rota's off days are stepped over rather than counted either way.
 */
export function currentStreak(
  days: Set<string>,
  today: string,
  skipped: Set<string> = new Set(),
  mask = 0,
): number {
  let cursor = today;
  // Today has not happened yet as far as the streak is concerned, so step back
  // over it and over any passable days until the first day that had to count.
  if (!days.has(cursor)) {
    cursor = shift(cursor, -1);
    let guard = 0;
    while (passable(cursor, skipped, mask) && !days.has(cursor) && guard < 60) {
      cursor = shift(cursor, -1);
      guard += 1;
    }
  }
  if (!days.has(cursor)) return 0;
  let streak = 0;
  let guard = 0;
  while (guard < 400) {
    if (days.has(cursor)) streak += 1;
    else if (!passable(cursor, skipped, mask)) break;
    cursor = shift(cursor, -1);
    guard += 1;
  }
  return streak;
}

/** Longest run of consecutive planned days done, passing over skipped and off days. */
export function bestStreak(days: Set<string>, skipped: Set<string> = new Set(), mask = 0): number {
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of sorted) {
    if (previous == null) run = 1;
    else {
      let joined = true;
      let cursor = shift(previous, 1);
      while (cursor < day) {
        if (!passable(cursor, skipped, mask)) {
          joined = false;
          break;
        }
        cursor = shift(cursor, 1);
      }
      run = joined ? run + 1 : 1;
    }
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

/**
 * Consecutive seven day blocks, counting back from today, that met the target.
 *
 * The week in progress only counts once it is already on target, so this never
 * drops to zero on a Monday morning for somebody who has hit their target every
 * week for a month.
 */
export function weeksOnTarget(
  days: Set<string>,
  today: string,
  targetPerWeek: number,
  skipped: Set<string> = new Set(),
  mask = 0,
): number {
  const met = (end: string) =>
    ratio(countInWindow(days, end, 7), expectedDays(skipped, mask, targetPerWeek, end, 7)) >= 1;
  let weeks = 0;
  // The current block runs today back six days; it is a bonus, not a gate.
  if (met(today)) weeks += 1;
  let end = shift(today, -7);
  // Stop at a year. Nobody needs a longer number and it bounds the loop.
  for (let block = 0; block < 52; block += 1) {
    if (!met(end)) break;
    weeks += 1;
    end = shift(end, -7);
  }
  return weeks;
}

/**
 * How many days the consistency figure should cover.
 *
 * Thirty, unless the habit is newer than that. A habit added on Monday and
 * kept every day since used to show 10% on Thursday, because it was being
 * scored against 27 days that happened before it existed. The window opens on
 * whichever is earlier: the day the habit was created, or the earliest day
 * anybody ticked or skipped (backfill can reach before creation).
 */
export function consistencyWindow(
  habit: Pick<HabitWithDays, "createdAt" | "days" | "skipped">,
  today: string,
): number {
  let first = habit.createdAt.slice(0, 10);
  for (const day of habit.days) if (day < first) first = day;
  for (const day of habit.skipped) if (day < first) first = day;
  if (first > today) return 1;
  return Math.max(1, Math.min(CONSISTENCY_DAYS, daysBetween(first, today) + 1));
}

/**
 * Percentage of the days this habit was supposed to happen that it did.
 *
 * Expected days scale with the weekly target, so four-times-a-week done four
 * times a week is 100% rather than 57%. Capped at 100 so doing extra reads as
 * kept rather than as a score to farm.
 */
export function consistency(
  days: Set<string>,
  today: string,
  targetPerWeek: number,
  skipped: Set<string> = new Set(),
  mask = 0,
  windowDays = CONSISTENCY_DAYS,
): number {
  const expected = expectedDays(skipped, mask, targetPerWeek, today, windowDays);
  const done = countInWindow(days, today, windowDays);
  return Math.round(ratio(done, expected) * 100);
}

function statusOf(day: string, days: Set<string>, skipped: Set<string>): DayStatus {
  if (days.has(day)) return "done";
  if (skipped.has(day)) return "skipped";
  return "none";
}

function dayEntry(
  day: string,
  days: Set<string>,
  skipped: Set<string>,
  mask: number,
  today: string,
): HabitDay {
  const earliestEditable = shift(today, -BACKFILL_DAYS);
  return {
    day,
    status: statusOf(day, days, skipped),
    planned: isPlannedDay(mask, day),
    isToday: day === today,
    editable: day >= earliestEditable && day <= today,
    future: day > today,
  };
}

/** The last seven days, oldest first, for the grid on the page. */
export function weekStrip(
  days: Set<string>,
  today: string,
  skipped: Set<string> = new Set(),
  mask = 0,
): HabitDay[] {
  const strip: HabitDay[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    strip.push(dayEntry(shift(today, -offset), days, skipped, mask, today));
  }
  return strip;
}

/** Weeks shown by the month grid. Five covers the 30 day window with a margin. */
export const MONTH_GRID_WEEKS = 5;

/**
 * A calendar block of whole weeks ending with the current one, Monday first,
 * oldest week first. Days after today are included as placeholders so the
 * last row keeps its shape.
 */
export function monthGrid(
  days: Set<string>,
  today: string,
  skipped: Set<string> = new Set(),
  mask = 0,
): HabitDay[][] {
  // Back to the Monday of this week, then back the remaining weeks.
  const daysSinceMonday = (weekdayOf(today) + 6) % 7;
  const start = shift(today, -(daysSinceMonday + 7 * (MONTH_GRID_WEEKS - 1)));
  const weeks: HabitDay[][] = [];
  for (let week = 0; week < MONTH_GRID_WEEKS; week += 1) {
    const row: HabitDay[] = [];
    for (let weekday = 0; weekday < 7; weekday += 1) {
      row.push(dayEntry(shift(start, week * 7 + weekday), days, skipped, mask, today));
    }
    weeks.push(row);
  }
  return weeks;
}

/** What one tap does: nothing, done, skipped, nothing again. */
export function nextDayStatus(current: DayStatus): DayStatus {
  if (current === "none") return "done";
  if (current === "done") return "skipped";
  return "none";
}

export function summariseHabit(habit: HabitWithDays, today: string): HabitSummary {
  const days = new Set(habit.days);
  const skipped = new Set(habit.skipped);
  const target = normaliseTarget(habit.targetPerWeek);
  const mask = normaliseMask(habit.scheduleMask);
  const windowDays = consistencyWindow(habit, today);
  // A habit cannot owe days before it existed, so the week window clamps to
  // the habit's lifetime the same way the 30 day window does. Without this, a
  // habit added today and ticked today read "1 of 7 this week, 14%, Rough
  // week": a scolding on day one.
  const weekDays = Math.min(7, windowDays);
  const doneThisWeek = countInWindow(days, today, 7);
  const skippedThisWeek = countInWindow(skipped, today, 7);
  const expectedThisWeek = expectedDays(skipped, mask, target, today, weekDays);
  const weekRatio = ratio(countInWindow(days, today, weekDays), expectedThisWeek);
  return {
    doneToday: days.has(today),
    skippedToday: skipped.has(today),
    consistency: consistency(days, today, target, skipped, mask, windowDays),
    consistencyDays: windowDays,
    doneThisWeek,
    skippedThisWeek,
    // Shown as a whole number: "3 of 4". Rounded up so a part day owed still reads as owed.
    targetThisWeek: Math.ceil(expectedThisWeek - 1e-9),
    onTarget: weekRatio >= 1,
    weekRatio,
    currentStreak: currentStreak(days, today, skipped, mask),
    bestStreak: bestStreak(days, skipped, mask),
    weeksOnTarget: weeksOnTarget(days, today, target, skipped, mask),
    week: weekStrip(days, today, skipped, mask),
  };
}

// ---------------------------------------------------------------------------
// The weekly score across every habit
// ---------------------------------------------------------------------------

export type ScoreBand = "excellent" | "good" | "getting_there" | "rough";

export interface ScoreBandInfo {
  band: ScoreBand;
  /** Lowest score in the band. */
  min: number;
  label: string;
  blurb: string;
}

/**
 * Bands, best first. The names are chosen to be true on a bad week: "rough"
 * is a description, not a verdict, and the blurb says what to do about it.
 */
export const SCORE_BANDS: ScoreBandInfo[] = [
  {
    band: "excellent",
    min: 90,
    label: "Excellent",
    blurb: "You kept almost everything you meant to. This is the week to protect.",
  },
  {
    band: "good",
    min: 70,
    label: "Good",
    blurb: "Most of what mattered got done. A week like this, repeated, is how habits form.",
  },
  {
    band: "getting_there",
    min: 50,
    label: "Getting there",
    blurb: "About half. Look at which habit carries the most weight and start there tomorrow.",
  },
  {
    band: "rough",
    min: 0,
    label: "Rough week",
    blurb: "It happens. One kept habit tomorrow is worth more than a plan to fix all of them.",
  },
];

export function bandFor(score: number): ScoreBandInfo {
  return SCORE_BANDS.find((band) => score >= band.min) ?? SCORE_BANDS[SCORE_BANDS.length - 1];
}

/**
 * Weighted average of a per-habit figure, as a percentage, or null with no
 * habits. The weights are the "how much does this matter" picks, so a missed
 * non-negotiable costs three times a missed nice-to-have.
 */
export function weightedScore(parts: { weight: number; value: number }[]): number | null {
  let total = 0;
  let sum = 0;
  for (const part of parts) {
    const weight = normaliseWeight(part.weight);
    total += weight;
    sum += weight * part.value;
  }
  if (total === 0) return null;
  return Math.round((sum / total) * 100);
}

export interface OverallSummary {
  /** This week's weighted score, 0 to 100, or null with no habits. */
  week: number | null;
  /** The weighted 30 day consistency, 0 to 100, or null with no habits. */
  month: number | null;
  doneToday: number;
  /** Habits that still want a tick today: not done, not skipped, planned today. */
  openToday: number;
  total: number;
}

export function summariseAll(habits: HabitWithDays[], today: string): OverallSummary {
  const summaries = habits.map((habit) => ({ habit, summary: summariseHabit(habit, today) }));
  return {
    week: weightedScore(
      summaries.map(({ habit, summary }) => ({ weight: habit.weight, value: summary.weekRatio })),
    ),
    month: weightedScore(
      summaries.map(({ habit, summary }) => ({
        weight: habit.weight,
        value: summary.consistency / 100,
      })),
    ),
    doneToday: summaries.filter(({ summary }) => summary.doneToday).length,
    openToday: summaries.filter(
      ({ habit, summary }) =>
        !summary.doneToday && !summary.skippedToday && isPlannedDay(habit.scheduleMask, today),
    ).length,
    total: habits.length,
  };
}

/** Habits grouped by category in display order, empty categories left out. */
export function groupByCategory<T extends { category: HabitCategory }>(
  habits: T[],
): { category: HabitCategory; habits: T[] }[] {
  return HABIT_CATEGORIES.map((category) => ({
    category,
    habits: habits.filter((habit) => habit.category === category),
  })).filter((group) => group.habits.length > 0);
}

/**
 * Starter habits offered on an empty tracker.
 *
 * Chosen to be the smallest version of each thing rather than the impressive
 * version. "Read ten pages" gets done on a bad day; "read for an hour" is what
 * people put down after a week. The linked ones tick themselves.
 */
export interface HabitSuggestion {
  name: string;
  targetPerWeek: number;
  category: HabitCategory;
  linkedSource?: LinkedSource;
  linkedCount?: number;
}

export const HABIT_SUGGESTIONS: HabitSuggestion[] = [
  {
    name: "One OA prep session",
    targetPerWeek: 5,
    category: "oa_prep",
    linkedSource: "oa_prep",
    linkedCount: 1,
  },
  {
    name: "Send two applications",
    targetPerWeek: 3,
    category: "applications",
    linkedSource: "applications",
    linkedCount: 2,
  },
  { name: "Read ten pages", targetPerWeek: 7, category: "mind" },
  { name: "Gym or a proper walk", targetPerWeek: 4, category: "health" },
  { name: "Lights out before midnight", targetPerWeek: 5, category: "health" },
  { name: "Write in the diary", targetPerWeek: 7, category: "mind", linkedSource: "diary" },
  { name: "Ten minutes of mental maths", targetPerWeek: 5, category: "oa_prep" },
  { name: "No phone for the first hour", targetPerWeek: 7, category: "mind" },
];
