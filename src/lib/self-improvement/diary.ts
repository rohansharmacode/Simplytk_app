/**
 * The daily diary: prompts, limits and the small amount of maths the page
 * needs, kept pure and testable.
 *
 * The prompt bank is not decoration. The expressive writing literature that
 * started with Pennebaker in 1986 is reasonably clear on two things. Writing
 * about what happened and how you feel about it has real benefits, and the
 * version that does not work is unstructured venting that circles how bad
 * things are, which reinforces rumination rather than processing it. The
 * replications that got the strongest effects were the ones that asked people
 * to accept and explore a feeling, and to look for what it meant, rather than
 * simply to describe it.
 *
 * So the blank page always comes with a prompt, the prompts ask what happened
 * and what it meant rather than how bad it was, and the page never scores or
 * grades what somebody wrote.
 */

/** Matches the check constraint. Long enough that nobody ever hits it. */
export const MAX_DIARY_CHARS = 20000;

export interface DiaryEntry {
  id: string;
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  body: string;
  /** 1 (rough) to 5 (good), or null when they would rather not say. */
  mood: number | null;
  updatedAt: string;
}

/**
 * A row in the "earlier" list.
 *
 * The list deliberately does not carry full bodies. A year of daily entries at
 * the length people actually write is megabytes, and shipping all of it to
 * render twelve two-line previews would make the page slow for exactly the
 * people who have used it most. The body for the day being read is fetched on
 * its own.
 */
export interface DiarySummary {
  id: string;
  day: string;
  /** First line or so, for the list. */
  preview: string;
  mood: number | null;
  updatedAt: string;
}

/** How much of an entry the list shows. */
export const PREVIEW_CHARS = 160;

/** A short preview, cut on a word boundary rather than mid-word. */
export function previewOf(body: string): string {
  const flat = body.replace(/\s+/g, " ").trim();
  if (flat.length <= PREVIEW_CHARS) return flat;
  const cut = flat.slice(0, PREVIEW_CHARS);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trimEnd()}...`;
}

export const MOOD_LABELS: Record<number, string> = {
  1: "Rough",
  2: "Low",
  3: "Fine",
  4: "Good",
  5: "Great",
};

export function moodLabel(mood: number | null): string {
  if (mood == null) return "Not said";
  return MOOD_LABELS[mood] ?? "Not said";
}

export function isValidMood(mood: unknown): mood is number {
  return typeof mood === "number" && Number.isInteger(mood) && mood >= 1 && mood <= 5;
}

/** Words, counted the way a person would count them. */
export function wordCount(body: string): number {
  const trimmed = body.trim();
  if (trimmed === "") return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Prompts, one shown per day.
 *
 * Written to be answerable in three sentences on a bad day. A prompt that
 * assumes something good happened is the fastest way to make somebody close
 * the page on the day they most needed to write, so several of these work just
 * as well when the day was bad.
 */
export const DIARY_PROMPTS: string[] = [
  "What actually happened today, in the order it happened?",
  "What took the most out of you today, and what did it cost you?",
  "Something went better than you expected. What was it, and why did it go well?",
  "What were you avoiding today? What would the first two minutes of it look like?",
  "Who did you speak to today, and what stayed with you afterwards?",
  "If today repeated tomorrow, what one thing would you change?",
  "What did you learn today that you did not know yesterday?",
  "What are you worried about right now? Write it out in full rather than in shorthand.",
  "What went wrong today, and how much of it was actually in your hands?",
  "What did you do today that the version of you from a year ago would be surprised by?",
  "Where did your time actually go today, as opposed to where you planned it to go?",
  "What is one thing you are looking forward to, and what has to happen first?",
  "What did you say no to today, and was it the right call?",
  "Describe today to somebody who knows you well. What would you tell them first?",
];

/**
 * The prompt for a given day.
 *
 * Deterministic from the date, so it does not change when the page reloads,
 * and it walks the bank rather than picking at random so the same prompt does
 * not turn up twice in a week.
 */
export function promptForDay(day: string): string {
  const days = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  const index = ((days % DIARY_PROMPTS.length) + DIARY_PROMPTS.length) % DIARY_PROMPTS.length;
  return DIARY_PROMPTS[index];
}

/**
 * Validate what is about to be saved.
 *
 * Throws messages meant to be shown as-is, matching the rest of the server
 * functions in this section.
 */
export function assertValidBody(body: string): string {
  if (typeof body !== "string") throw new Error("Write something first.");
  // Trailing whitespace is trimmed, but the inside of an entry is left exactly
  // as written. Somebody's line breaks are part of what they wrote.
  const clean = body.replace(/\s+$/, "");
  if (clean.trim().length === 0) throw new Error("Write something first.");
  if (clean.length > MAX_DIARY_CHARS) {
    throw new Error("That entry is too long to save. Try splitting it across two days.");
  }
  return clean;
}

/** Days written, out of the last `windowDays`, ending at `today`. */
export function daysWritten(days: string[], today: string, windowDays: number): number {
  const earliest = new Date(Date.parse(`${today}T00:00:00Z`) - (windowDays - 1) * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return days.filter((day) => day >= earliest && day <= today).length;
}

/**
 * UK support lines, shown on the diary permanently rather than behind a link.
 *
 * A page that invites somebody to write down how their day went will, sooner or
 * later, be open in front of somebody having the worst day of their life. The
 * cost of the signpost always being there is a few lines of page. The cost of
 * it not being there does not need spelling out.
 */
export const SUPPORT_LINES = [
  {
    name: "Samaritans",
    detail: "free, 24 hours a day, every day",
    contact: "116 123",
    url: "https://www.samaritans.org/",
  },
  {
    name: "Shout",
    detail: "free 24/7 text support",
    contact: "text SHOUT to 85258",
    url: "https://giveusashout.org/",
  },
] as const;
