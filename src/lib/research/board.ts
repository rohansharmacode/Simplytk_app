/**
 * Copied from the website (src/lib/research-internships.ts); keep in step with it.
 *
 * The research internships board: how a registry entry reads on the page.
 *
 * Pure, so the page, the sync and the tests share it. The data is the
 * registry in scraper/research-registry.ts; the live part (whether a
 * listing is open now, and the deadline the organiser's page gives this
 * cycle) is the tracker's own row for the entry, read in
 * research-internships.data.ts.
 *
 * Three things here come straight from docs/research-internships-research.md:
 * lead with who applies, give supervisor-route schemes an "act by" date
 * weeks before the deadline, and group the board by the month it closes
 * rather than by organiser.
 */

import type {
  ResearchApplyRoute,
  ResearchDegreeLevel,
  ResearchEntry,
} from "./registry";

/** Every research listing's external_id starts with this; the board is defined by it. */
export const RESEARCH_EXTERNAL_PREFIX = "research-";

export function researchExternalId(slug: string): string {
  return `${RESEARCH_EXTERNAL_PREFIX}${slug}`;
}

/* -------------------------------------------------------------------------
 * Subject areas. The registry's subjects are free text (eighty-odd values,
 * "Biochemistry" to "Optoelectronics"), folded here into the areas a
 * student filters by. An entry can sit in several.
 * ---------------------------------------------------------------------- */

export const RESEARCH_AREAS = [
  "life",
  "medicine",
  "chemistry",
  "physics",
  "maths",
  "computing",
  "engineering",
  "earth",
  "psychology",
] as const;

export type ResearchArea = (typeof RESEARCH_AREAS)[number];

export const RESEARCH_AREA_LABELS: Record<ResearchArea, string> = {
  life: "Life sciences",
  medicine: "Medicine & health",
  chemistry: "Chemistry",
  physics: "Physics & astronomy",
  maths: "Maths & statistics",
  computing: "Computing & AI",
  engineering: "Engineering & materials",
  earth: "Earth & environment",
  psychology: "Psychology & neuroscience",
};

/**
 * First match wins per subject; a subject can match only one area. Life
 * sciences comes before chemistry and physics so that "Biochemistry" and
 * "Biophysics" are biology, and engineering before life sciences so that
 * "Bioengineering" is engineering.
 */
const AREA_PATTERNS: readonly [ResearchArea, RegExp][] = [
  ["psychology", /psycholog|neuro|cognitive|vision science|animal behaviour/i],
  ["medicine", /\bmedic|health|epidemiolog|haematolog|clinical|veterinary/i],
  ["computing", /computer|computing|artificial intelligence|machine learning|\bai\b|data science/i],
  ["earth", /earth|environment|ocean|marine|geograph|geophys|atmospher|climate|ecolog/i],
  ["engineering", /engineer|materials|robotic|optoelectronic|nuclear/i],
  [
    "life",
    /bio|genetic|genomic|epigenetic|microbio|immun|infection|pharmacolog|physiolog|anatom|zoolog|plant|mycolog|cell|cancer|endocrin|reproduct|nutrition|dietetic|food science|molecular/i,
  ],
  ["chemistry", /chemi|forensic/i],
  ["physics", /physic|astro|planetary/i],
  ["maths", /math|statistic/i],
];

/** "Any subject" and "Any STEM subject" put an entry in every area. */
const ANY_SUBJECT = /^any\b/i;

export function researchAreas(entry: Pick<ResearchEntry, "subjects">): ResearchArea[] {
  if (entry.subjects.some((subject) => ANY_SUBJECT.test(subject.trim()))) {
    return [...RESEARCH_AREAS];
  }
  const found = new Set<ResearchArea>();
  for (const subject of entry.subjects) {
    const match = AREA_PATTERNS.find(([, pattern]) => pattern.test(subject));
    if (match) found.add(match[0]);
  }
  return RESEARCH_AREAS.filter((area) => found.has(area));
}

/* -------------------------------------------------------------------------
 * Who applies.
 * ---------------------------------------------------------------------- */

export const APPLY_ROUTES: readonly ResearchApplyRoute[] = [
  "direct",
  "joint_with_supervisor",
  "supervisor_applies",
  "own_university_only",
];

export const APPLY_ROUTE_COPY: Record<ResearchApplyRoute, { label: string; detail: string }> = {
  direct: {
    label: "Apply directly",
    detail: "You apply to the scheme, and it matches you to a lab or project.",
  },
  joint_with_supervisor: {
    label: "Find a supervisor first",
    detail: "You apply, but with a supervisor and a project already agreed.",
  },
  supervisor_applies: {
    label: "Your supervisor applies",
    detail: "A supervisor applies for you, usually for one student a round.",
  },
  own_university_only: {
    label: "Your university only",
    detail: "Only open to students of the university that runs it.",
  },
};

/** Whether a supervisor must agree before the application can go in. */
export function needsSupervisor(route: ResearchApplyRoute): boolean {
  return route === "joint_with_supervisor" || route === "supervisor_applies";
}

/**
 * How long before the deadline a supervisor should be agreed. Supervisors
 * back one student a round and write a support form or the application
 * itself; six weeks is the research note's recommendation.
 */
export const SUPERVISOR_LEAD_DAYS = 42;

/**
 * Whether the entry's dates were read secondhand: its page blocks automated
 * reads, so the dates came from a search engine's copy of it. They are shown
 * with a caution and never open a listing on their own.
 */
export function datedSecondhand(entry: Pick<ResearchEntry, "sourceNote">): boolean {
  return /search index/i.test(entry.sourceNote);
}

export const RESEARCH_LEVEL_LABELS: Record<ResearchDegreeLevel, string> = {
  first_year: "First years",
  penultimate: "Penultimate year",
  final_year: "Final year",
  masters: "Masters",
};

/* -------------------------------------------------------------------------
 * The window for the coming cycle.
 * ---------------------------------------------------------------------- */

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function monthIndex(name: string | null): number | null {
  if (!name) return null;
  const at = MONTHS.indexOf(
    name.trim().charAt(0).toUpperCase() + name.trim().slice(1).toLowerCase(),
  );
  return at >= 0 ? at : null;
}

/** The tracker's row for an entry, where the sync has written one. */
export interface ResearchLive {
  jobId: string;
  status: "open" | "closed";
  /** YYYY-MM-DD, the deadline the row carries. */
  deadline: string | null;
}

export interface ResearchWindow {
  /** Open now on the tracker, by the organiser's page or a future deadline. */
  open: boolean;
  /** A dated deadline in the coming cycle, YYYY-MM-DD. */
  deadline: string | null;
  /** Last cycle's deadline, when that is the only date known. */
  lastDeadline: string | null;
  /**
   * The month the board files the entry under, as YYYY-MM in the coming
   * cycle, or null when there is no date or usual month at all.
   */
  month: string | null;
}

function isoMonth(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

/**
 * Where an entry sits in the coming cycle. A dated deadline that has not
 * passed wins, live first; otherwise last cycle's deadline, or the usual
 * closing month, is carried forward to its next occurrence from today.
 */
export function windowFor(
  entry: Pick<ResearchEntry, "lastKnownDeadline" | "typicalCloses">,
  live: ResearchLive | null,
  today: string,
): ResearchWindow {
  const open = live?.status === "open";
  const dated = [live?.deadline ?? null, entry.lastKnownDeadline].find(
    (date): date is string => !!date && date >= today,
  );
  if (dated) return { open, deadline: dated, lastDeadline: null, month: dated.slice(0, 7) };
  // The latest deadline already gone: the registry's, or a later one the
  // page check found and the row still carries.
  const past = [entry.lastKnownDeadline, live?.deadline ?? null].filter(
    (date): date is string => !!date && date < today,
  );
  const lastDeadline = past.length > 0 ? past.sort()[past.length - 1] : null;
  const usual = lastDeadline
    ? Number(lastDeadline.slice(5, 7)) - 1
    : monthIndex(entry.typicalCloses);
  if (usual === null) return { open, deadline: null, lastDeadline, month: null };
  const year = Number(today.slice(0, 4));
  const thisMonth = Number(today.slice(5, 7)) - 1;
  // Last cycle's day has already gone by this month: next year's, then.
  const goneThisMonth =
    usual === thisMonth && lastDeadline !== null && lastDeadline.slice(8) < today.slice(8);
  const nextYear = usual < thisMonth || goneThisMonth;
  return {
    open,
    deadline: null,
    lastDeadline,
    month: isoMonth(nextYear ? year + 1 : year, usual),
  };
}

/** The date a supervisor should be agreed by, YYYY-MM-DD, for a dated deadline. */
export function actBy(deadline: string): string {
  const at = new Date(`${deadline}T12:00:00.000Z`);
  at.setUTCDate(at.getUTCDate() - SUPERVISOR_LEAD_DAYS);
  return at.toISOString().slice(0, 10);
}

/** The month two before a YYYY-MM month, for "line up a supervisor by" on undated entries. */
export function actByMonth(month: string): string {
  const year = Number(month.slice(0, 4));
  const index = Number(month.slice(5, 7)) - 1 - 2;
  const shifted = new Date(Date.UTC(year, index, 1));
  return isoMonth(shifted.getUTCFullYear(), shifted.getUTCMonth());
}

export function formatDay(iso: string): string {
  return new Date(`${iso}T12:00:00.000Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatMonth(month: string): string {
  return `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

/* -------------------------------------------------------------------------
 * The board.
 * ---------------------------------------------------------------------- */

export interface ResearchFilters {
  areas: ResearchArea[];
  routes: ResearchApplyRoute[];
  level: ResearchDegreeLevel | null;
  /** Only schemes whose page says students from outside the UK system can apply. */
  international: boolean;
  q: string;
}

export function matchesFilters(entry: ResearchEntry, filters: ResearchFilters): boolean {
  if (filters.areas.length > 0) {
    const areas = researchAreas(entry);
    if (!filters.areas.some((area) => areas.includes(area))) return false;
  }
  if (filters.routes.length > 0 && !filters.routes.includes(entry.applyRoute)) return false;
  if (filters.level && !entry.degreeLevels.includes(filters.level)) return false;
  if (filters.international && entry.internationalEligible !== true) return false;
  const words = filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length > 0) {
    const haystack = [
      entry.name,
      entry.organiser,
      entry.location,
      entry.country,
      entry.description,
      ...entry.subjects,
    ]
      .join(" ")
      .toLowerCase();
    if (!words.every((word) => haystack.includes(word))) return false;
  }
  return true;
}

export interface ResearchRow {
  entry: ResearchEntry;
  window: ResearchWindow;
  live: ResearchLive | null;
}

export interface ResearchMonthGroup {
  /** YYYY-MM, or null for the schemes with no date or usual month. */
  month: string | null;
  rows: ResearchRow[];
}

/**
 * The board grouped by the month each scheme closes in the coming cycle,
 * soonest first, with the undated schemes last. Within a month, dated
 * deadlines first and in order, then by name.
 */
export function groupByMonth(rows: readonly ResearchRow[]): ResearchMonthGroup[] {
  const byMonth = new Map<string | null, ResearchRow[]>();
  for (const row of rows) {
    const list = byMonth.get(row.window.month);
    if (list) list.push(row);
    else byMonth.set(row.window.month, [row]);
  }
  const months = [...byMonth.keys()].sort((a, b) => {
    if (a === null) return 1;
    if (b === null) return -1;
    return a < b ? -1 : a > b ? 1 : 0;
  });
  return months.map((month) => ({
    month,
    rows: [...(byMonth.get(month) ?? [])].sort((a, b) => {
      const ad = a.window.deadline ?? "9999";
      const bd = b.window.deadline ?? "9999";
      if (ad !== bd) return ad < bd ? -1 : 1;
      return a.entry.name.localeCompare(b.entry.name);
    }),
  }));
}
