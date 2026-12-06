/**
 * The weekly loop: consistency, quests, badges, the readiness score and the
 * season line. Pure functions over the snapshot and the activity days, so
 * the Journey, the Progress page and the tests all read one definition.
 *
 * Weekly, not daily, on purpose. The application season is bursty
 * (September to November, then January to April) and the strongest
 * education evidence for streak-style framing used a weekly set; a daily
 * site-wide streak would be idle half the year and punish the
 * burst-then-wait behaviour the market rewards (docs/journey-ui-research.md).
 * The daily streak stays where it belongs, on the Daily Challenge.
 */
import { hasStageToSit } from "./application-stage";
import type { UserFocus } from "./focus";
import { intentDef, type IntentId } from "./intents";
import type { JourneySnapshot } from "./snapshot";

const DAY_MS = 24 * 60 * 60 * 1000;

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Monday-based ISO week label, e.g. 2026-W41, matching scraper/digest.ts. */
export function isoWeek(now: Date): string {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** Monday 00:00 UTC of the week `now` falls in, as an ISO timestamp. */
export function weekStartIso(now: Date): string {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString();
}

export interface Consistency {
  /** Days active in the last seven, 0 to 7. */
  last7: number;
  /** Days active in the current Monday-based week so far. */
  thisWeek: number;
  /** Mon to Sun of this week: active or not, with today marked. */
  week: { day: string; active: boolean; today: boolean; future: boolean }[];
  /** Whether today is already counted. */
  activeToday: boolean;
}

/** Consistency from the set of active days (YYYY-MM-DD) the client holds. */
export function consistencyFrom(days: Set<string>, now: Date = new Date()): Consistency {
  const today = toDay(now);
  let last7 = 0;
  for (let i = 0; i < 7; i += 1) {
    if (days.has(toDay(new Date(now.getTime() - i * DAY_MS)))) last7 += 1;
  }
  const start = new Date(weekStartIso(now));
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = toDay(new Date(start.getTime() + index * DAY_MS));
    return { day, active: days.has(day), today: day === today, future: day > today };
  });
  return {
    last7,
    thisWeek: week.filter((entry) => entry.active).length,
    week,
    activeToday: days.has(today),
  };
}

/** The sentence under the consistency figure. Forward-looking, never guilt. */
export function consistencyLine(consistency: Consistency): string {
  if (consistency.last7 >= 5) return "Most days this week. That is the habit the offers come from.";
  if (consistency.last7 >= 3) return "A solid week. Three or four days is what the season rewards.";
  if (consistency.last7 >= 1) return "A start. Two more days this week and it is a routine.";
  return "Nothing yet this week. One tracked opening or one drill counts.";
}

/* Quests */

export interface WeeklyQuest {
  key: string;
  label: string;
  to: string;
  hash?: string;
  /** Derived from this week's counts; null means it is ticked when followed. */
  detect: ((snapshot: JourneySnapshot) => boolean) | null;
}

/** Three quests a week per track, framed as progress rather than a to-do. */
const QUESTS: Record<IntentId, WeeklyQuest[]> = {
  cv: [
    {
      key: "cv_rerate",
      label: "Re-rate your CV after one round of fixes",
      to: "/cv-rater",
      detect: (s) => s.week.ratings > 0,
    },
    {
      key: "cv_tailor",
      label: "Tailor it to one opening you are sending this week",
      to: "/cv-tailor",
      detect: (s) => s.week.tailored > 0,
    },
    { key: "cv_read", label: "Read the ATS checks on your rating", to: "/cv-rater", detect: null },
  ],
  applications: [
    {
      key: "letter",
      label: "Draft one cover letter",
      to: "/cover-letter",
      detect: (s) => s.week.coverLetters > 0,
    },
    {
      key: "outreach",
      label: "Email one person at a firm you want",
      to: "/outreach",
      detect: (s) => s.week.outreachSent > 0,
    },
    {
      key: "applied",
      label: "Mark one application as sent",
      to: "/dashboard/applications",
      detect: (s) => s.week.applied > 0,
    },
  ],
  tests: [
    {
      key: "drills",
      label: "Three drill runs",
      to: "/explore",
      hash: "oa-prep",
      detect: (s) => s.week.sessions >= 3,
    },
    { key: "daily", label: "Two Daily Challenges", to: "/daily", detect: (s) => s.week.daily >= 2 },
    {
      key: "weak",
      label: "One run on your weakest category",
      to: "/oa-prep",
      hash: "weak-spots",
      detect: null,
    },
  ],
  interviews: [
    {
      key: "practice",
      label: "Ten practice questions",
      to: "/practice",
      detect: (s) => s.week.practiceAttempts >= 10,
    },
    {
      key: "mock",
      label: "One HireVue Prep round",
      to: "/mock-interview",
      detect: (s) => s.week.mockRounds > 0,
    },
    {
      key: "firm",
      label: "Read one firm's question set",
      to: "/interview-prep",
      detect: null,
    },
  ],
  openings: [
    {
      key: "scan",
      label: "Scan the board for what opened this week",
      to: "/internship-tracker",
      detect: null,
    },
    {
      key: "track",
      label: "Track one new opening",
      to: "/internship-tracker",
      detect: (s) => s.week.tracked > 0,
    },
    {
      key: "soon",
      label: "Check what is opening soon",
      to: "/expected-openings",
      detect: null,
    },
  ],
  personal_statement: [
    { key: "draft", label: "Work on the draft", to: "/ps-builder", detect: null },
    {
      key: "review",
      label: "Get one review of it",
      to: "/ps-builder",
      detect: (s) => s.week.psReviews > 0,
    },
    {
      key: "essay",
      label: "Mark one essay with the Study Coach",
      to: "/study-coach",
      detect: (s) => s.week.studyMarks > 0,
    },
  ],
  exploring: [
    { key: "daily", label: "One Daily Challenge", to: "/daily", detect: (s) => s.week.daily > 0 },
    { key: "explore", label: "Open three tools you have not tried", to: "/explore", detect: null },
    {
      key: "board",
      label: "Look at what is closing this week",
      to: "/internship-tracker",
      detect: null,
    },
  ],
};

export interface QuestState extends WeeklyQuest {
  track: IntentId;
  done: boolean;
  /** The journey_progress key: quest:<week>:<track>:<key>. */
  recordKey: string;
}

/** The week's quests for the primary track, done or not. */
export function weeklyQuests(
  focus: UserFocus | null,
  snapshot: JourneySnapshot,
  now: Date = new Date(),
): QuestState[] {
  const track = focus?.primary ?? "exploring";
  const week = isoWeek(now);
  return QUESTS[track].map((quest) => {
    const recordKey = `quest:${week}:${quest.key}`;
    const recorded = snapshot.recorded.includes(`${track}:${recordKey}`);
    return {
      ...quest,
      track,
      recordKey,
      done: recorded || (quest.detect ? quest.detect(snapshot) : false),
    };
  });
}

/* Badges */

export interface TrackBadge {
  key: string;
  label: string;
  track: IntentId;
  earned: boolean;
}

/** Badges per track, derived from the snapshot. Narrative labels, not points. */
export function trackBadges(snapshot: JourneySnapshot): TrackBadge[] {
  const s = snapshot;
  return [
    { key: "cv_first", label: "First CV rating", track: "cv", earned: s.cv.ratings >= 1 },
    {
      key: "cv_70",
      label: "CV scored 70+",
      track: "cv",
      earned: (s.cv.latestScore ?? 0) >= 70,
    },
    { key: "cv_tailored", label: "Tailored to a role", track: "cv", earned: s.cv.tailored >= 1 },
    {
      key: "letter_first",
      label: "First cover letter",
      track: "applications",
      earned: s.applications.coverLetters >= 1,
    },
    {
      key: "outreach_first",
      label: "First cold email sent",
      track: "applications",
      earned: s.applications.outreachSent >= 1,
    },
    {
      key: "applied_5",
      label: "5 applications sent",
      track: "applications",
      earned: s.applications.applied >= 5,
    },
    { key: "drill_first", label: "First drill run", track: "tests", earned: s.tests.sessions >= 1 },
    { key: "drill_25", label: "25 drill runs", track: "tests", earned: s.tests.sessions >= 25 },
    {
      key: "daily_7",
      label: "7 Daily Challenges",
      track: "tests",
      earned: s.tests.dailyPlays >= 7,
    },
    { key: "duel_first", label: "First 1v1", track: "tests", earned: s.tests.duels >= 1 },
    {
      key: "practice_50",
      label: "50 practice answers",
      track: "interviews",
      earned: s.interviews.practiceAttempts >= 50,
    },
    {
      key: "mock_first",
      label: "First mock interview",
      track: "interviews",
      earned: s.interviews.mockRounds >= 1,
    },
    {
      key: "tracked_first",
      label: "First opening tracked",
      track: "openings",
      earned: s.openings.tracked >= 1,
    },
    { key: "alerts_on", label: "Alerts on", track: "openings", earned: s.openings.alertsOn },
    {
      key: "ps_draft",
      label: "Statement drafted",
      track: "personal_statement",
      earned: s.personalStatement.draftAt != null,
    },
  ];
}

/* Readiness */

export type ReadinessBand = "building" | "getting_there" | "ready";

export interface ReadinessComponent {
  track: IntentId;
  label: string;
  /** 0 to 100 for this track. */
  score: number;
  /** One line on what moves it next. */
  next: string;
}

export interface Readiness {
  score: number;
  band: ReadinessBand;
  components: ReadinessComponent[];
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * One number from the outputs the site already stores, weighted towards the
 * student's own tracks. Free, never gated, and computed live: the Duolingo
 * Score gives learners one number to gauge progress by, and certificates
 * are the one completion token students in this category value because
 * they have external use (docs/journey-ui-research.md).
 */
export function readinessFrom(snapshot: JourneySnapshot, focus: UserFocus | null): Readiness {
  const s = snapshot;
  const components: ReadinessComponent[] = [
    {
      track: "cv",
      label: "CV",
      score:
        s.cv.ratings === 0
          ? 0
          : clamp((s.cv.latestScore ?? 0) * 0.8 + (s.cv.tailored > 0 ? 20 : 0)),
      next:
        s.cv.ratings === 0
          ? "Get a first rating"
          : s.cv.tailored === 0
            ? "Tailor it to a role"
            : "Push the score up",
    },
    {
      track: "applications",
      label: "Applications",
      score: clamp(
        Math.min(40, s.applications.coverLetters * 20) +
          Math.min(30, s.applications.outreachSent * 15) +
          Math.min(30, s.applications.applied * 10),
      ),
      next:
        s.applications.coverLetters === 0
          ? "Draft a cover letter"
          : s.applications.outreachSent === 0
            ? "Send one cold email"
            : "Send the next application",
    },
    {
      track: "tests",
      label: "Online tests",
      score: clamp(Math.min(70, s.tests.sessions * 5) + Math.min(30, s.tests.dailyPlays * 5)),
      next:
        s.tests.sessions < 5
          ? "Run a few drills"
          : s.tests.dailyPlays < 3
            ? "Add the Daily Challenge"
            : "Drill your weak spots",
    },
    {
      track: "interviews",
      label: "Interviews",
      score: clamp(
        Math.min(40, s.interviews.practiceAttempts * 2) +
          Math.min(30, s.interviews.mockRounds * 15) +
          Math.min(15, s.interviews.courseAnswers * 2) +
          Math.min(15, s.interviews.lessonsDone),
      ),
      next:
        s.interviews.practiceAttempts < 10
          ? "Answer ten practice questions"
          : s.interviews.mockRounds === 0
            ? "Record a mock round"
            : "Keep the questions coming",
    },
    {
      track: "openings",
      label: "Openings",
      score: clamp(
        Math.min(50, s.openings.tracked * 10) +
          (s.openings.alertsOn ? 30 : 0) +
          (s.openings.pushOn ? 20 : 0),
      ),
      next:
        s.openings.tracked === 0
          ? "Track an opening"
          : s.openings.alertsOn
            ? "Turn on reminders"
            : "Turn on alerts",
    },
    {
      track: "personal_statement",
      label: "Personal statement",
      score: clamp(
        (s.personalStatement.draftAt ? 60 : 0) + Math.min(40, s.personalStatement.studyMarks * 10),
      ),
      next: s.personalStatement.draftAt ? "Mark an essay" : "Start the draft",
    },
  ];
  const chosen: IntentId[] = (focus?.intents ?? []).filter((id) => id !== "exploring");
  // The chosen tracks carry double weight; everything else still counts, so
  // a student who does more than they said is never marked down for it.
  let weight = 0;
  let total = 0;
  for (const component of components) {
    const w = chosen.includes(component.track) ? 2 : 1;
    weight += w;
    total += component.score * w;
  }
  const score = weight === 0 ? 0 : clamp(total / weight);
  const band: ReadinessBand = score < 40 ? "building" : score < 70 ? "getting_there" : "ready";
  return { score, band, components };
}

export function readinessBandLabel(band: ReadinessBand): string {
  return band === "building" ? "Building" : band === "getting_there" ? "Getting there" : "Ready";
}

/* The season line */

export interface SeasonOpening {
  companyName: string;
  /** YYYY-MM-DD of the most likely opening day. */
  expectedOn: string;
  status: string;
}

export interface SeasonApplication {
  status?: string;
  /** Set once the test or interview the status names has been sat. */
  stage_completed_at?: string | null;
  applied_on?: string | null;
  jobs?: { deadline?: string | null; companies?: { name?: string | null } | null } | null;
}

/**
 * One line on what the season is doing this week, from the expected
 * openings and the student's tracked applications. "Goldman and Citi open
 * this week" in September, "two tests due" in October, nothing when there
 * is nothing: the most useful nudge in this category is "portal opens,
 * apply this week", not "practise today".
 */
export function seasonLine(
  openings: SeasonOpening[],
  applications: SeasonApplication[],
  now: Date = new Date(),
): string | null {
  const { opening, closing, tests, interviews } = seasonCounts(openings, applications, now);
  const parts: string[] = [];
  if (opening.length > 0) {
    const shown = opening.slice(0, 2).join(" and ");
    parts.push(
      opening.length > 2
        ? `${shown} and ${opening.length - 2} more expected to open this week`
        : `${shown} expected to open this week`,
    );
  }
  if (closing > 0) parts.push(`${closing} tracked deadline${closing === 1 ? "" : "s"} this week`);
  if (tests > 0) parts.push(`${tests} test${tests === 1 ? "" : "s"} to sit`);
  if (interviews > 0)
    parts.push(`${interviews} interview${interviews === 1 ? "" : "s"} to prep for`);
  if (parts.length === 0) return null;
  const line = parts.join(", ");
  return line.charAt(0).toUpperCase() + line.slice(1) + ".";
}

/** The week ahead as counts, for the tiles on the home page. */
export function seasonCounts(
  openings: SeasonOpening[],
  applications: SeasonApplication[],
  now: Date = new Date(),
): { opening: string[]; closing: number; tests: number; interviews: number } {
  const today = toDay(now);
  const weekAhead = toDay(new Date(now.getTime() + 7 * DAY_MS));
  const opening = [
    ...new Set(
      openings
        .filter(
          (row) =>
            row.status !== "overdue" && row.expectedOn >= today && row.expectedOn <= weekAhead,
        )
        .map((row) => row.companyName),
    ),
  ];
  // Only what is still to sit: a test done on Monday is not a test to sit.
  const toSit = applications.filter(hasStageToSit);
  const tests = toSit.filter((row) => row.status === "online_test").length;
  const interviews = toSit.filter((row) => row.status === "interview").length;
  const closing = applications.filter((row) => {
    if (
      !row.jobs?.deadline ||
      ["offer", "rejected", "applied", "online_test", "interview"].includes(row.status ?? "")
    )
      return false;
    const deadline = row.jobs.deadline.slice(0, 10);
    return deadline >= today && deadline <= weekAhead;
  }).length;
  return { opening, closing, tests, interviews };
}

/** The track label for an analytics prop. */
export function trackLabel(id: IntentId): string {
  return intentDef(id).short;
}
