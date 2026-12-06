/**
 * The tracks a student can pick on the first visit: "what are you working on
 * right now?" The ids are stable and stored; the labels are copy and can
 * change without touching anybody's saved answer.
 *
 * Seven, and no more. Every track is a rules table that has to be kept
 * right, and the research behind docs/journey-ui-research.md found that teams
 * with many segments stopped being able to maintain them.
 */

export type IntentId =
  | "cv"
  | "applications"
  | "tests"
  | "interviews"
  | "openings"
  | "personal_statement"
  | "exploring";

/** How close the deadline is. The only question that changes the plan more than the interest does. */
export type Urgency = "applying_now" | "preparing" | "unsure";

export interface IntentDef {
  id: IntentId;
  /** The card, in the student's words rather than the feature's name. */
  label: string;
  /** One line under the label. */
  blurb: string;
  /** Short form for chips and the track switcher. */
  short: string;
  /** Lucide icon key, resolved in the picker. */
  icon: "file" | "mail" | "timer" | "mic" | "calendar" | "pen" | "compass";
}

export const INTENTS: IntentDef[] = [
  {
    id: "cv",
    label: "My CV",
    blurb: "Get a score, fix the weak lines, tailor it to an opening.",
    short: "CV",
    icon: "file",
  },
  {
    id: "applications",
    label: "Cover letters and applications",
    blurb: "Draft a letter for a tracked opening and move applications forward.",
    short: "Applications",
    icon: "mail",
  },
  {
    id: "tests",
    label: "Online tests",
    blurb: "Find which test your firm sends and drill the format.",
    short: "Online tests",
    icon: "timer",
  },
  {
    id: "interviews",
    label: "Interviews",
    blurb: "Firm-specific questions, the course, and a recorded mock round.",
    short: "Interviews",
    icon: "mic",
  },
  {
    id: "openings",
    label: "Finding openings and deadlines",
    blurb: "Every live programme on one board, with alerts when new ones land.",
    short: "Openings",
    icon: "calendar",
  },
  {
    id: "personal_statement",
    label: "Personal statement (UCAS)",
    blurb: "Build and review your statement, then plan the revision around it.",
    short: "Personal statement",
    icon: "pen",
  },
  {
    id: "exploring",
    label: "Just looking around",
    blurb: "No track yet. Browse everything and pick one later.",
    short: "Exploring",
    icon: "compass",
  },
];

export const INTENT_IDS = INTENTS.map((intent) => intent.id);

export function isIntentId(value: unknown): value is IntentId {
  return typeof value === "string" && (INTENT_IDS as string[]).includes(value);
}

export function isUrgency(value: unknown): value is Urgency {
  return value === "applying_now" || value === "preparing" || value === "unsure";
}

export function intentDef(id: IntentId): IntentDef {
  const found = INTENTS.find((intent) => intent.id === id);
  if (!found) throw new Error(`Unknown intent ${id}`);
  return found;
}

export const URGENCIES: { id: Urgency; label: string; blurb: string }[] = [
  {
    id: "applying_now",
    label: "Applying now",
    blurb: "A deadline this month, or a test or interview already booked.",
  },
  {
    id: "preparing",
    label: "Getting ready for the season",
    blurb: "Nothing due yet. Build the pieces before the portals open.",
  },
  {
    id: "unsure",
    label: "Not sure yet",
    blurb: "Still working out what to apply for.",
  },
];

/**
 * Bumped whenever the mapping from an intent to its first step or its track
 * steps changes, so a stored answer can be read against the rules that were
 * live when it was given.
 */
export const INTENT_RULES_VERSION = 2;
