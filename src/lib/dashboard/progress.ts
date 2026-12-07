import { parseFocus } from './focus';
import { londonDay } from '../learn/record';
import {
  kingdomFor,
  nextKingdomFor,
  progressInKingdom,
  questLedger,
  questPointsFromAwards,
  questPointsFromSnapshot,
  type QuestDay,
} from './kingdoms';
import { nextStageFor, progressInStage, stageFor } from './rewards';
import { emptySnapshot, type JourneySnapshot } from './snapshot';
import { readinessBandLabel, readinessFrom, trackBadges } from './weekly';

/**
 * Everything the Progress tab and the Rewards screen show from the website's journey
 * snapshot (GET /api/app/progress): the readiness score and its tracks, the badge wall, the
 * reward stage and the quest road, worked out the same way the site's pages do.
 */
export function progressFrom(
  view: { journey?: JourneySnapshot | null; awards?: unknown; questDays?: unknown; focus?: unknown } | null,
  now: Date = new Date(),
) {
  const snapshot = completeSnapshot(view?.journey);
  const focus = parseFocus(view?.focus ?? null);
  const readiness = readinessFrom(snapshot, focus);
  const badges = trackBadges(snapshot);
  // The site replays quest days with a daily cap and idle-day losses (questLedger). An
  // older site answer has no questDays, so the plain total stands in.
  const points = Array.isArray(view?.questDays)
    ? questLedger(view.questDays as QuestDay[], londonDay(now)).points
    : questPointsFromSnapshot(snapshot) +
      questPointsFromAwards((view?.awards ?? null) as Parameters<typeof questPointsFromAwards>[0]);
  const kingdom = kingdomFor(points);
  const nextKingdom = nextKingdomFor(points);
  return {
    readiness,
    band: readinessBandLabel(readiness.band),
    badges,
    earned: badges.filter((badge) => badge.earned).length,
    stage: stageFor(readiness.score),
    nextStage: nextStageFor(readiness.score),
    stageProgress: progressInStage(readiness.score),
    quest: { points, kingdom, next: nextKingdom, progress: progressInKingdom(points) },
  };
}

/** A snapshot with every field there, so an older site answer missing a group still reads. */
export function completeSnapshot(raw: Partial<JourneySnapshot> | null | undefined): JourneySnapshot {
  const base = emptySnapshot();
  if (!raw || typeof raw !== 'object') return base;
  return {
    cv: { ...base.cv, ...raw.cv },
    applications: { ...base.applications, ...raw.applications },
    tests: { ...base.tests, ...raw.tests },
    interviews: { ...base.interviews, ...raw.interviews },
    openings: { ...base.openings, ...raw.openings },
    personalStatement: { ...base.personalStatement, ...raw.personalStatement },
    week: { ...base.week, ...raw.week },
    recorded: Array.isArray(raw.recorded) ? raw.recorded : [],
    takenAt: typeof raw.takenAt === 'string' ? raw.takenAt : base.takenAt,
  };
}

export type ProgressSummary = ReturnType<typeof progressFrom>;

/** "1,250" for a shown point total. */
export function formatPoints(points: number): string {
  return Math.round(points).toLocaleString('en-GB');
}
