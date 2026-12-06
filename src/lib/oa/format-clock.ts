/**
 * "12:00", "0:07": minutes and seconds for a drill clock, as the website writes them
 * (simplytk-mentor-hub src/lib/format-clock.ts).
 */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
