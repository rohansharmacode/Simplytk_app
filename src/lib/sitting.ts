/**
 * The clock behind every timed sitting in the app: the Wonderlic-style test, the Capp-style
 * and EY-style assessments, the SIG-style papers and the Maven-style assessment
 * (src/components/sitting/runner.tsx draws it).
 *
 * A sitting is one or more sections, each on its own clock. A section can open with a brief
 * that counts down before it starts (Maven's 30 seconds), and ends when its clock runs out or
 * when the player finishes it early. The sitting is over after its last section.
 *
 * Deadlines are wall-clock times, so a phone that sleeps mid-section comes back to the time
 * that is really left. Pure: `now` is passed in.
 */

export type SittingSection = {
  /** For the board: which part of the paper this is. */
  key: string;
  /** Shown over the clock when a sitting has more than one section. */
  label: string;
  /** The section's own clock. */
  seconds: number;
};

export type SittingPlan = {
  sections: readonly SittingSection[];
  /** A countdown before each section, with its brief on screen. None when 0 or absent. */
  briefSeconds?: number;
};

export type SittingClock =
  | { phase: 'ready' }
  | { phase: 'brief'; section: number; endsAt: number }
  | { phase: 'running'; section: number; endsAt: number }
  | { phase: 'done' };

/** The clock before the first section, or the sitting straight in when there is no brief. */
function open(plan: SittingPlan, section: number, now: number): SittingClock {
  if (section >= plan.sections.length) return { phase: 'done' };
  const brief = plan.briefSeconds ?? 0;
  if (brief > 0) return { phase: 'brief', section, endsAt: now + brief * 1000 };
  return { phase: 'running', section, endsAt: now + plan.sections[section].seconds * 1000 };
}

export function startSitting(plan: SittingPlan, now: number): SittingClock {
  return open(plan, 0, now);
}

/** Starts the section whose brief is showing, before its countdown ends if the player wants. */
export function startSection(clock: SittingClock, plan: SittingPlan, now: number): SittingClock {
  if (clock.phase !== 'brief') return clock;
  return { phase: 'running', section: clock.section, endsAt: now + plan.sections[clock.section].seconds * 1000 };
}

/** Ends the running section: on to the next one's brief, or the end of the sitting. */
export function endSection(clock: SittingClock, plan: SittingPlan, now: number): SittingClock {
  if (clock.phase !== 'running') return clock;
  return open(plan, clock.section + 1, now);
}

/** Ends the whole sitting at once, as handing a paper in does. */
export function endSitting(): SittingClock {
  return { phase: 'done' };
}

/**
 * Moves the clock on to `now`: a brief that has run out starts its section, and a section
 * that has run out ends. `ended` is the section the clock closed, so the board can record
 * what it never reached. One step per call: a sleep through two deadlines takes two ticks.
 */
export function tickSitting(
  clock: SittingClock,
  plan: SittingPlan,
  now: number,
): { clock: SittingClock; ended: number | null } {
  if (clock.phase === 'brief' && now >= clock.endsAt) {
    return { clock: startSection(clock, plan, clock.endsAt), ended: null };
  }
  if (clock.phase === 'running' && now >= clock.endsAt) {
    return { clock: endSection(clock, plan, now), ended: clock.section };
  }
  return { clock, ended: null };
}

/** Whole seconds left on the clock showing, rounded up so 0 only shows once it has run out. */
export function secondsLeft(clock: SittingClock, now: number): number {
  if (clock.phase !== 'brief' && clock.phase !== 'running') return 0;
  return Math.max(0, Math.ceil((clock.endsAt - now) / 1000));
}

/** Every section's clock plus the briefs: the most a sitting can take. */
export function sittingSeconds(plan: SittingPlan): number {
  const brief = plan.briefSeconds ?? 0;
  return plan.sections.reduce((total, section) => total + section.seconds + brief, 0);
}

/** "12:00", "0:07", "1:00:00" for an hour-long paper. */
export function clockText(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = String(whole % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** "12 minutes", "1 hour", "40 seconds": a clock in words, for the intro and screen readers. */
export function durationWords(seconds: number): string {
  if (seconds % 3600 === 0 && seconds >= 3600) {
    const h = seconds / 3600;
    return `${h} ${h === 1 ? 'hour' : 'hours'}`;
  }
  if (seconds % 60 === 0 && seconds >= 60) {
    const m = seconds / 60;
    return `${m} ${m === 1 ? 'minute' : 'minutes'}`;
  }
  return `${seconds} ${seconds === 1 ? 'second' : 'seconds'}`;
}
