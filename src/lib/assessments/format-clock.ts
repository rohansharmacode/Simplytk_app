// From the website (simplytk-mentor-hub src/lib/format-clock.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * "12:00", "0:07": minutes and seconds for a drill clock, since a run that
 * lasts a quarter of an hour is unreadable in seconds. Shared by every timed
 * drill so the clocks all read the same way.
 */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
