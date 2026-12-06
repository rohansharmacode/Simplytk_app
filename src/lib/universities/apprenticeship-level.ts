/**
 * Copied from simplytk.com (src/lib/apprenticeship-level.ts).
 *
 * What kind of apprenticeship a posting is, read from its title.
 *
 * The tracker stores one programme type, "apprenticeship", for everything a
 * school leaver can apply to instead of university: Level 6 degree
 * apprenticeships, Level 4 higher apprenticeships, the accountancy firms'
 * school leaver programmes. A sixth former asking for degree apprenticeships
 * means the first kind, and on the day this was written only about a third
 * of the open UK rows were one. So the level is worked out here, shown on
 * the row, and filterable.
 *
 * It comes from the title because that is all every source gives us, and
 * employers do name the level when it is a degree: "Degree Apprenticeship",
 * "Solicitor Apprenticeship" (Level 7, a law degree's worth), "Graduate
 * Apprenticeship" (the Scottish name for the same thing), "Level 6". A
 * title that says only "Apprenticeship Programme" stays unlabelled rather
 * than guessed at.
 */
export type ApprenticeshipLevel = "degree" | "higher" | "school_leaver";

/**
 * The title fragments that mean degree level, lower case. One list for the
 * badge and for the database filter (each becomes a `title ilike %fragment%`),
 * so the filter can never show a row the badge would not call a degree
 * apprenticeship. Plain words and spaces only: they go into a PostgREST
 * filter string as they are.
 */
export const DEGREE_APPRENTICESHIP_FRAGMENTS = [
  "degree apprentic",
  "solicitor apprentic",
  "graduate apprentic",
  "level 6",
  "level 7",
  "sponsored degree",
  "degree programme for school",
] as const;

const HIGHER = /higher (technical )?apprentic|\blevel [45]\b/;
const SCHOOL_LEAVER = /school[- /]*(and |& )?(college )?leaver|college leaver/;

export function apprenticeshipLevel(title: string | null | undefined): ApprenticeshipLevel | null {
  const text = (title ?? "").toLowerCase();
  if (!text) return null;
  if (DEGREE_APPRENTICESHIP_FRAGMENTS.some((fragment) => text.includes(fragment))) return "degree";
  if (HIGHER.test(text)) return "higher";
  if (SCHOOL_LEAVER.test(text)) return "school_leaver";
  return null;
}

const LEVEL_LABELS: Record<ApprenticeshipLevel, string> = {
  degree: "Degree apprenticeship",
  higher: "Higher apprenticeship",
  school_leaver: "School leaver programme",
};

/**
 * The programme label for a row: the type's usual label, except that an
 * apprenticeship whose title names its level says so.
 */
export function programmeLabelFor(
  job: Record<string, unknown>,
  labels: Record<string, string>,
): string | undefined {
  const type = typeof job.programme_type === "string" ? job.programme_type : "";
  if (type === "apprenticeship") {
    const level = apprenticeshipLevel(typeof job.title === "string" ? job.title : null);
    if (level) return LEVEL_LABELS[level];
  }
  return labels[type];
}

/** The application cycle a page is for: from July, next year's start. */
export function cycleYear(now = new Date()): number {
  return now.getUTCMonth() >= 6 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
}

type JobLike = { deadline: string | null; companies: { name: string } | null };

function firmList(jobs: readonly JobLike[], max = 5): string[] {
  const names: string[] = [];
  for (const job of jobs) {
    const name = job.companies?.name;
    if (name && !names.includes(name)) names.push(name);
    if (names.length >= max) break;
  }
  return names;
}

function deadlineSoonCount(jobs: readonly JobLike[], now: number): number {
  const cutoff = now + 14 * 24 * 60 * 60 * 1000;
  return jobs.filter((job) => job.deadline && new Date(job.deadline).getTime() <= cutoff).length;
}

function joinNames(names: string[]): string {
  if (names.length === 0) return "top UK employers";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The degree apprenticeships page's words, as simplytk.com/pre-uni-tracker/degree-apprenticeships has them. */
export function degreeApprenticeshipsCopy(jobs: readonly JobLike[], now = new Date()) {
  const year = cycleYear(now);
  const total = jobs.length;
  const closing = deadlineSoonCount(jobs, now.getTime());
  const live =
    total > 0
      ? `Right now there ${total === 1 ? "is 1 live degree apprenticeship" : `are ${total} live degree apprenticeships`}, including roles at ${joinNames(firmList(jobs))}${closing > 0 ? `, and ${closing} ${closing === 1 ? "has" : "have"} a deadline within the next two weeks` : ""}.`
      : "No degree apprenticeships are open at the moment. Most open between September and January for a start the following autumn.";
  return {
    title: `Degree apprenticeships ${year}`,
    intro: [
      `Every UK degree apprenticeship that is open right now for a ${year} start, read from employers' own careers sites and refreshed every few minutes.`,
      "A degree apprenticeship is a paid job with a degree built in: the employer pays the tuition fees and a salary, and you finish with a bachelor's degree (Level 6) or, on a solicitor apprenticeship, a Level 7 qualification, usually in three to six years. Most ask for A-levels or equivalent and are open to Year 13 students and recent school leavers.",
    ],
    live,
    advice:
      "Only roles whose title names a degree level are listed here, so higher (Level 4) apprenticeships and school leaver programmes are left to the full pre-uni tracker. Employers review applications as they arrive and often close before the stated deadline, so apply in the first week or two a role is open, and star one for its deadline alerts.",
    empty:
      "Nothing live right now. Most degree apprenticeships open between September and January for a start the following autumn.",
  };
}
