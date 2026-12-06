// From the website (simplytk-mentor-hub src/lib/time-zone.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * Day boundaries in the player's own time zone.
 *
 * The daily challenge used to roll over at midnight UTC for everyone, which
 * is 1am in a British summer and mid-morning in Sydney or Singapore: a run
 * could end while someone was asleep, and the "ends tonight" reminder landed
 * at breakfast. Each browser now sends its IANA zone with the daily calls,
 * the server keys the day on it, and the reminder job reads the zone back
 * off the player's last result. UTC stays the fallback for a caller that
 * sends nothing, so the native app and old clients behave as before.
 *
 * Pure: Intl only, no Date arithmetic that depends on the host's zone, so the
 * server and the tests agree with the browser.
 */

export const UTC = "UTC";

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** True for an IANA zone this runtime can format in ("Europe/London", "UTC"). */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 64) return false;
  try {
    formatterFor(value);
    return true;
  } catch {
    return false;
  }
}

/** The zone itself when it is one, else UTC: what every server function keys the day on. */
export function normaliseTimeZone(value: unknown): string {
  return isTimeZone(value) ? value : UTC;
}

/** The browser's zone, or UTC on the server and in a runtime that cannot say. */
export function browserTimeZone(): string {
  try {
    return normaliseTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    return UTC;
  }
}

interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** The wall-clock reading in `timeZone` at the instant `now`. */
export function wallClock(now: number, timeZone: string): WallClock {
  const parts = formatterFor(timeZone).formatToParts(new Date(now));
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    // Some engines print midnight as "24" under h23; fold it back.
    hour: read("hour") % 24,
    minute: read("minute"),
    second: read("second"),
  };
}

/** The local calendar day in `timeZone` at `now`, as YYYY-MM-DD. */
export function dayKeyIn(now: number, timeZone: string): string {
  const clock = wallClock(now, timeZone);
  const mm = String(clock.month).padStart(2, "0");
  const dd = String(clock.day).padStart(2, "0");
  return `${clock.year}-${mm}-${dd}`;
}

/** The wall clock read as if it were UTC, which is how the zone's offset falls out. */
function asUtc(clock: WallClock): number {
  return Date.UTC(clock.year, clock.month - 1, clock.day, clock.hour, clock.minute, clock.second);
}

/**
 * Milliseconds from `now` to the next local midnight in `timeZone`.
 *
 * Worked out from the zone's offset at `now`, then checked at the answer
 * itself: a clock change between now and midnight moves the offset, and the
 * second pass lands on the real midnight rather than an hour either side.
 */
export function msUntilMidnightIn(now: number, timeZone: string): number {
  const clock = wallClock(now, timeZone);
  // The formatter drops milliseconds, so the offset is taken against the
  // whole second it describes.
  const nowSecond = Math.floor(now / 1000) * 1000;
  const offset = asUtc(clock) - nowSecond;
  const midnightAsUtc = Date.UTC(clock.year, clock.month - 1, clock.day + 1);
  let next = midnightAsUtc - offset;
  const check = wallClock(next, timeZone);
  if (asUtc(check) !== midnightAsUtc) {
    const offsetAtNext = asUtc(check) - next;
    next = midnightAsUtc - offsetAtNext;
  }
  return next - now;
}

/** Hours from `now` to the next local midnight in `timeZone`. */
export function hoursLeftInDay(now: number, timeZone: string): number {
  return msUntilMidnightIn(now, timeZone) / (60 * 60 * 1000);
}
