/**
 * The website's firm-by-firm board order, copied verbatim from simplytk.com
 * (github.com/txnujk09/simplytk-mentor-hub at 1d7f9df): src/lib/firm-groups.ts up to
 * arrangeByCompany, and daysUntil from src/lib/closing.ts. Copy a change over rather
 * than editing here.
 */

/** src/lib/closing.ts */
const DAY_MS = 24 * 60 * 60 * 1000;

function utcDay(ms: number): number {
  const date = new Date(ms);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * Calendar days from today to the deadline's day, negative once past, null
 * without one. Calendar days rather than 24-hour spans, because a deadline
 * stored as midnight on the 6th is "tomorrow" on the 5th however late in
 * the day it is read.
 */
export function daysUntil(deadline: string | null | undefined, now: number): number | null {
  if (!deadline) return null;
  const at = Date.parse(deadline);
  if (Number.isNaN(at)) return null;
  return Math.round((utcDay(at) - utcDay(now)) / DAY_MS);
}

/** src/lib/firm-groups.ts */
/** Firms per page of the board. A page holds every role of each of its firms. */
export const COMPANIES_PER_PAGE = 25;

/** How the board orders its firms (and the roles inside each). */
export type BoardSort = "newest" | "deadline" | "az";

/** The few columns of a matching row that place its firm on the board. */
export interface BoardKey {
  company_id?: unknown;
  first_seen_at?: unknown;
  deadline?: unknown;
  companies?: { name?: unknown } | null;
}

/** A firm's place on the board, from every matching row it has. */
export interface CompanyPlace {
  companyId: string;
  name: string;
  roles: number;
  /** When its most recent role was first seen. */
  newest: string | null;
  /**
   * Its earliest deadline still to come (today counts); null when no role
   * has one. A deadline already past ranks a firm nowhere: on this board
   * those rows read "Closed", and they do not belong at the top of
   * "Closing soonest".
   */
  soonest: string | null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

function companyIdOf(row: { company_id?: unknown }): string {
  return typeof row.company_id === "string" ? row.company_id : String(row.company_id ?? "");
}

/** Later of two instants as ISO strings, a missing one losing. */
function later(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(b) > Date.parse(a) ? b : a;
}

/** The deadline, or null once its day has gone: what "closing soonest" ranks by. */
export function upcomingDeadline(deadline: unknown, now: number): string | null {
  const day = text(deadline);
  if (!day) return null;
  const days = daysUntil(day, now);
  return days !== null && days >= 0 ? day : null;
}

/** Earlier of two instants as ISO strings, a missing one losing. */
function earlier(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(b) < Date.parse(a) ? b : a;
}

/** Every firm with a matching row, with its role count, newest opening and soonest deadline. */
export function placeCompanies(rows: readonly BoardKey[], now: number): CompanyPlace[] {
  const places = new Map<string, CompanyPlace>();
  for (const row of rows) {
    const companyId = companyIdOf(row);
    if (!companyId) continue;
    const place = places.get(companyId) ?? {
      companyId,
      name: text(row.companies?.name) ?? "",
      roles: 0,
      newest: null,
      soonest: null,
    };
    place.roles += 1;
    place.newest = later(place.newest, text(row.first_seen_at));
    place.soonest = earlier(place.soonest, upcomingDeadline(row.deadline, now));
    places.set(companyId, place);
  }
  return [...places.values()];
}

/** Newest first, a missing date last. */
function byNewest(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return Date.parse(b) - Date.parse(a);
}

/** Soonest first, a missing date last: "no deadline yet" is the one thing a deadline sort cannot rank. */
function bySoonest(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return Date.parse(a) - Date.parse(b);
}

function byName(a: string, b: string): number {
  return a.localeCompare(b, "en", { sensitivity: "base" });
}

/**
 * The firms in board order. Newest: the firm whose latest role opened most
 * recently first. Closing soonest: the firm with the earliest deadline first,
 * firms with no deadline after. A to Z: by name. Ties fall back to newest,
 * then to the name, so the order never shuffles between refreshes.
 */
export function orderCompanies(places: readonly CompanyPlace[], sort: BoardSort): CompanyPlace[] {
  return [...places].sort((a, b) => {
    const primary =
      sort === "deadline"
        ? bySoonest(a.soonest, b.soonest)
        : sort === "az"
          ? byName(a.name, b.name)
          : byNewest(a.newest, b.newest);
    if (primary !== 0) return primary;
    const newest = byNewest(a.newest, b.newest);
    if (newest !== 0) return newest;
    const name = byName(a.name, b.name);
    return name !== 0 ? name : a.companyId.localeCompare(b.companyId);
  });
}

/** The page's slice, the last page when asked for one past the end. */
export function pageSlice<T>(items: readonly T[], page: number, size: number): T[] {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const at = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  return items.slice((at - 1) * size, at * size);
}

/**
 * The roles of one firm in board order: newest first, or soonest deadline
 * still to come first (a passed or missing one after, newest first).
 */
export function compareRoles(sort: BoardSort, now: number): (a: BoardKey, b: BoardKey) => number {
  return (a, b) => {
    if (sort === "deadline") {
      const soonest = bySoonest(
        upcomingDeadline(a.deadline, now),
        upcomingDeadline(b.deadline, now),
      );
      if (soonest !== 0) return soonest;
    }
    return byNewest(text(a.first_seen_at), text(b.first_seen_at));
  };
}

/**
 * A page's rows laid out firm by firm: the firms in the order given, each
 * firm's roles together in board order. Rows of a firm not in the order
 * come after, so nothing fetched is ever dropped.
 */
export function arrangeByCompany<T extends BoardKey>(
  rows: readonly T[],
  companyOrder: readonly string[],
  sort: BoardSort,
  now: number,
): T[] {
  const rank = new Map(companyOrder.map((id, index) => [id, index]));
  const compare = compareRoles(sort, now);
  return [...rows].sort((a, b) => {
    const rankA = rank.get(companyIdOf(a)) ?? Number.MAX_SAFE_INTEGER;
    const rankB = rank.get(companyIdOf(b)) ?? Number.MAX_SAFE_INTEGER;
    if (rankA !== rankB) return rankA - rankB;
    return compare(a, b);
  });
}

