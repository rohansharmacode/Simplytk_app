/**
 * The student's focus: what they said they are working on, kept in one
 * shape whether it came from the server or from the browser.
 *
 * The browser copy exists for two reasons. A visitor can answer the picker
 * on the landing page before they have an account, and the answer has to
 * survive sign-up (the same trip src/lib/referrals.ts makes). And the table
 * behind the server copy is applied by hand from Lovable Cloud, so until it
 * exists the Journey renders from the browser copy rather than from nothing.
 */
import {
  INTENT_RULES_VERSION,
  isIntentId,
  isUrgency,
  type IntentId,
  type Urgency,
} from "./intents";

export type FocusSource = "landing" | "dashboard" | "term_checkin" | "journey";

export interface UserFocus {
  /** In the order they were picked; the first is the primary track. */
  intents: IntentId[];
  primary: IntentId;
  urgency: Urgency;
  weeklyTarget: number | null;
  /** The cycle the answer belongs to, e.g. "2026-27". */
  season: string;
  source: FocusSource;
  rulesVersion: number;
  /** ISO timestamp of the answer. */
  setAt: string;
}

/** Weekly target options. No default is preselected: choosing is the point. */
export const WEEKLY_TARGET_OPTIONS = [1, 2, 3, 5] as const;

/**
 * The application cycle a date falls in, named by the academic year it
 * recruits for: September 2026 to August 2027 is "2026-27". Rolls in June,
 * matching the tracker's cycle (scraper/identity.ts), so a student who
 * answers in July is already in the coming season.
 */
export function seasonFor(now: Date = new Date()): string {
  const year = now.getUTCMonth() >= 5 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return `${year}-${String(year + 1).slice(2)}`;
}

/** The primary is the first pick; "just looking around" never wins over a real track. */
export function primaryOf(intents: IntentId[]): IntentId {
  const real = intents.filter((intent) => intent !== "exploring");
  return real[0] ?? intents[0] ?? "exploring";
}

/** A focus from loosely typed input (a stored row, a parsed JSON blob), or null. */
export function parseFocus(raw: unknown): UserFocus | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const intents = Array.isArray(value.intents) ? value.intents.filter(isIntentId) : [];
  if (intents.length === 0) return null;
  const unique = [...new Set(intents)];
  const primary =
    isIntentId(value.primary) && unique.includes(value.primary) ? value.primary : primaryOf(unique);
  const target = Number(value.weeklyTarget);
  return {
    intents: unique,
    primary,
    urgency: isUrgency(value.urgency) ? value.urgency : "unsure",
    weeklyTarget: Number.isInteger(target) && target >= 1 && target <= 20 ? target : null,
    season: typeof value.season === "string" ? value.season.slice(0, 12) : seasonFor(),
    source: isFocusSource(value.source) ? value.source : "dashboard",
    rulesVersion: Number.isInteger(value.rulesVersion)
      ? (value.rulesVersion as number)
      : INTENT_RULES_VERSION,
    setAt: typeof value.setAt === "string" ? value.setAt : new Date().toISOString(),
  };
}

export function isFocusSource(value: unknown): value is FocusSource {
  return (
    value === "landing" || value === "dashboard" || value === "term_checkin" || value === "journey"
  );
}

/** Build a focus from a picker answer. */
export function makeFocus(input: {
  intents: IntentId[];
  urgency?: Urgency;
  weeklyTarget?: number | null;
  source: FocusSource;
  now?: Date;
}): UserFocus {
  const intents = [...new Set(input.intents)];
  const now = input.now ?? new Date();
  return {
    intents,
    primary: primaryOf(intents),
    urgency: input.urgency ?? "unsure",
    weeklyTarget: input.weeklyTarget ?? null,
    season: seasonFor(now),
    source: input.source,
    rulesVersion: INTENT_RULES_VERSION,
    setAt: now.toISOString(),
  };
}

