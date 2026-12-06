import type { JourneySnapshot } from "./snapshot";
import { scalePoints } from "./points-scale";

/**
 * The quest: one road of made-up universities, from Oxbridge to Derbypool,
 * climbed with quest points. The code calls each stop a kingdom, its name
 * from the road's first theme. Pure data and arithmetic, tested without a
 * browser or a database.
 *
 * Public API, for any feature that wants to join the quest:
 *
 *   KINGDOMS                  the eight kingdoms in road order, each with its
 *                             threshold (`min`, in shown points), colour,
 *                             emblem and what reaching it gives.
 *   kingdomFor(points)        the kingdom a shown point total sits in.
 *   nextKingdomFor(points)    the next kingdom and the points still needed,
 *                             or null at Derbypool.
 *   progressInKingdom(points) how far through the current kingdom, 0 to 1.
 *   kingdomsUnlocked(a, b)    the kingdoms a move from total a to total b
 *                             unlocks, in road order (empty when none).
 *   questPointsFromSnapshot   shown points earned in the competitive games
 *                             the site already records (ranked drill runs,
 *                             Daily Challenges, 1v1s), read from the journey
 *                             snapshot, so every past game counts. Personal
 *                             work (CVs, applications, lessons) feeds the
 *                             stage coin instead, never the kingdoms.
 *   AWARDABLE_ACTIONS         actions with no table of their own yet, which
 *                             a feature awards as they happen. Add an entry
 *                             here (and to the check in the quest_awards
 *                             migration) to give a new action points.
 *   questAwardPoints(action)  shown points one award of an action is worth.
 *
 * Awards are written only on the server, by the feature itself as the
 * action happens (src/lib/kingdoms-award.server.ts, called from the
 * community functions through src/lib/community/kingdoms-hook.ts), so no
 * client can claim one for an action it never took.
 *
 * Point sizes: every value below is stored in the small raw units the league
 * uses (a ranked run is 10) and shown through scalePoints, so the road reads
 * in hundreds and thousands. Kingdom thresholds are in shown points.
 */

export type KingdomId =
  | "oxbridge"
  | "koxbridge"
  | "oxbrimp"
  | "woxbridge"
  | "mimperial"
  | "stanbridge"
  | "harvford"
  | "derbypool";

/** Which crest a university wears: a nod to what its island is built from. */
export type KingdomEmblem =
  | "spires"
  | "portico"
  | "glass-tower"
  | "arts-block"
  | "great-dome"
  | "palm-chapel"
  | "rotunda"
  | "trophy";

export interface Kingdom {
  id: KingdomId;
  name: string;
  /** The fewest shown quest points that reach it. */
  min: number;
  /** Its colour: the emblem, its stretch of road and its unlock moment. */
  colour: string;
  emblem: KingdomEmblem;
  /** The title the university gives you, shown on the road and on unlock. */
  title: string;
  /** One short line about the place. */
  tagline: string;
}

/**
 * The road: eight made-up universities, each a merger of real ones (and
 * none of them the real thing), climbing from a fresher's first punt to the
 * one place that tops every league table: Derbypool.
 */
export const KINGDOMS: readonly Kingdom[] = [
  {
    id: "oxbridge",
    name: "Oxbridge",
    min: 0,
    colour: "#5f93d8",
    emblem: "spires",
    title: "Fresher",
    tagline: "Dreaming spires, one punt and a reading list longer than the river.",
  },
  {
    id: "koxbridge",
    name: "Koxbridge",
    min: 1_500,
    colour: "#46a36c",
    emblem: "portico",
    title: "Undergrad",
    tagline: "Columns from the Strand, a spire from the fens and a very long commute.",
  },
  {
    id: "oxbrimp",
    name: "Oxbrimp",
    min: 4_000,
    colour: "#22a3b4",
    emblem: "glass-tower",
    title: "Scholar",
    tagline: "A spire for the essays, a glass tower for the lab reports.",
  },
  {
    id: "woxbridge",
    name: "Woxbridge",
    min: 8_000,
    colour: "#d0762f",
    emblem: "arts-block",
    title: "Fellow",
    tagline: "Concrete arts centre, ancient quad, same 9am lecture.",
  },
  {
    id: "mimperial",
    name: "Mimperial",
    min: 14_000,
    colour: "#c0559f",
    emblem: "great-dome",
    title: "Don",
    tagline: "A great dome, a tall bell tower and problem sets until sunrise.",
  },
  {
    id: "stanbridge",
    name: "Stanbridge",
    min: 22_000,
    colour: "#c8434f",
    emblem: "palm-chapel",
    title: "Dean",
    tagline: "Palm trees round the quad and a start-up in every punt.",
  },
  {
    id: "harvford",
    name: "Harvford",
    min: 32_000,
    colour: "#7b55d6",
    emblem: "rotunda",
    title: "Vice-Chancellor",
    tagline: "Two very old libraries, finally agreeing on something.",
  },
  {
    id: "derbypool",
    name: "Derbypool",
    min: 45_000,
    colour: "#d9a21f",
    emblem: "trophy",
    title: "Chancellor",
    tagline: "Number 1. Top of every league table, and nobody saw it coming.",
  },
];

/** A total as the road reads it: a whole number, never below zero. */
function clampPoints(points: number): number {
  if (!Number.isFinite(points)) return 0;
  return Math.max(0, Math.floor(points));
}

/** Where a kingdom sits on the road, 0 for Oxbridge. */
export function kingdomIndex(id: KingdomId): number {
  return KINGDOMS.findIndex((kingdom) => kingdom.id === id);
}

/** The index of the kingdom a shown point total sits in. */
export function kingdomIndexFor(points: number): number {
  const value = clampPoints(points);
  for (let i = KINGDOMS.length - 1; i >= 0; i--) {
    if (value >= KINGDOMS[i].min) return i;
  }
  return 0;
}

/** The kingdom a shown point total sits in. */
export function kingdomFor(points: number): Kingdom {
  return KINGDOMS[kingdomIndexFor(points)];
}

export interface NextKingdom {
  kingdom: Kingdom;
  /** Shown points still needed. Always at least 1. */
  points: number;
}

/** The next kingdom up and the points it takes, or null at the top. */
export function nextKingdomFor(points: number): NextKingdom | null {
  const next = KINGDOMS[kingdomIndexFor(points) + 1];
  if (!next) return null;
  return { kingdom: next, points: next.min - clampPoints(points) };
}

/** How far through its kingdom a total is, 0 to 1 (1 at Derbypool). */
export function progressInKingdom(points: number): number {
  const value = clampPoints(points);
  const index = kingdomIndexFor(value);
  const next = KINGDOMS[index + 1];
  if (!next) return 1;
  const from = KINGDOMS[index].min;
  return Math.min(1, Math.max(0, (value - from) / (next.min - from)));
}

/** The kingdoms reached by moving from one total to another, lowest first. */
export function kingdomsUnlocked(before: number, after: number): Kingdom[] {
  const from = kingdomIndexFor(before);
  const to = kingdomIndexFor(after);
  return to > from ? KINGDOMS.slice(from + 1, to + 1) : [];
}

/* ---------- what earns points ---------- */

export interface QuestAction {
  label: string;
  /** Raw points per action, in the league's units (shown times POINT_SCALE). */
  raw: number;
}

/**
 * The competitive games the site already records, worth points on the
 * quest: kingdoms are climbed by playing against other people. Personal
 * progress (CVs, applications, lessons, mocks) moves the stage coin, not
 * the road. Counts come from the journey snapshot, so past games count.
 */
export const RECORDED_ACTIONS = {
  drill: { label: "A ranked drill run", raw: 10 },
  daily: { label: "A Daily Challenge", raw: 25 },
  duel: { label: "A 1v1 played", raw: 20 },
} as const satisfies Record<string, QuestAction>;

export type RecordedActionId = keyof typeof RECORDED_ACTIONS;

/** How many of each recorded game a snapshot holds. */
export function recordedCounts(snapshot: JourneySnapshot): Record<RecordedActionId, number> {
  return {
    drill: snapshot.tests.sessions,
    daily: snapshot.tests.dailyPlays,
    duel: snapshot.tests.duels,
  };
}

function safeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** Shown quest points from the games a snapshot records. */
export function questPointsFromSnapshot(snapshot: JourneySnapshot): number {
  const counts = recordedCounts(snapshot);
  let raw = 0;
  for (const id of Object.keys(RECORDED_ACTIONS) as RecordedActionId[]) {
    raw += safeCount(counts[id]) * RECORDED_ACTIONS[id].raw;
  }
  return scalePoints(raw);
}

/**
 * Actions a feature awards as they happen, stored one row each in
 * quest_awards. `perDay` caps how many count in a day, so nothing can be
 * farmed. The server reads this table, so the client never names an amount.
 */
export const AWARDABLE_ACTIONS = {
  community_post: { label: "A community post", raw: 15, perDay: 5 },
  community_reply: { label: "A comment", raw: 8, perDay: 10 },
  community_upvoted: { label: "A like on your post or comment", raw: 10, perDay: 10 },
} as const satisfies Record<string, QuestAction & { perDay: number }>;

export type AwardableActionId = keyof typeof AWARDABLE_ACTIONS;

export function isAwardableAction(value: unknown): value is AwardableActionId {
  return (
    typeof value === "string" && Object.prototype.hasOwnProperty.call(AWARDABLE_ACTIONS, value)
  );
}

/** Shown points one award of an action is worth. */
export function questAwardPoints(action: AwardableActionId): number {
  return scalePoints(AWARDABLE_ACTIONS[action].raw);
}

/**
 * Awards counted by action, plus `clanRaw`: the raw quest points won in
 * weekly clan tournaments (clan_awards, src/lib/clans.ts), which vary by
 * place and so are summed rather than counted.
 */
export type AwardCounts = Partial<Record<AwardableActionId, number>> & { clanRaw?: number };

/** Shown quest points from counted awards. Unknown actions are ignored. */
export function questPointsFromAwards(counts: AwardCounts | null | undefined): number {
  if (!counts) return 0;
  let shown = 0;
  for (const [action, count] of Object.entries(counts)) {
    if (isAwardableAction(action)) shown += safeCount(count) * questAwardPoints(action);
  }
  return shown + scalePoints(safeCount(counts.clanRaw));
}

/* ---------- the preview ---------- */

/**
 * Where the preview's stand-in account stands: in Woxbridge, most of the way
 * to Mimperial, so the road shows lit universities behind and dim ones
 * ahead.
 */
export const QUEST_SAMPLE_POINTS = 12_650;
