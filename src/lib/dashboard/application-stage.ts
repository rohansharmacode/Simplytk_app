/**
 * The stage a tracked application is at, as the tracker shows it.
 *
 * The database keeps two fields. `status` is the furthest stage reached,
 * the enum every report, funnel and crowd count reads. `stage_completed_at`
 * is set once the student has sat that stage's test or interview and is
 * waiting to hear back. The dropdown folds the two into one choice, so
 * "Online test" and "Online test done" sit next to each other, and the
 * nudges stop telling someone who finished a test on Monday to prepare for
 * it on Tuesday.
 *
 * Pure, no imports, so the Journey rules, the dashboard panels and the tests
 * share one definition.
 */

export type ApplicationStatus =
  | "not_started"
  | "applied"
  | "online_test"
  | "interview"
  | "offer"
  | "rejected";

export type ApplicationStage = ApplicationStatus | "online_test_done" | "interview_done";

/** Every choice in the dropdown, in pipeline order. */
export const APPLICATION_STAGES: readonly ApplicationStage[] = [
  "not_started",
  "applied",
  "online_test",
  "online_test_done",
  "interview",
  "interview_done",
  "offer",
  "rejected",
];

/**
 * "Interested" rather than "Not started": the openings board now leads each
 * row with the student's status and reads "Not applied" for an opening with
 * no row at all, so the tracked-but-not-sent stage needs a name of its own
 * that is not a second "not". It is the word students know from Trackr.
 */
export const APPLICATION_STAGE_LABELS: Record<ApplicationStage, string> = {
  not_started: "Interested",
  applied: "Applied",
  online_test: "Online test",
  online_test_done: "Online test done",
  interview: "Interview",
  interview_done: "Interview done",
  offer: "Offer",
  rejected: "Rejected",
};

/** The statuses with something to sit, and the stage that says it was sat. */
const DONE_STAGE: Partial<Record<string, ApplicationStage>> = {
  online_test: "online_test_done",
  interview: "interview_done",
};

/** The two columns a row needs to carry for its stage to be read. */
export interface StagedRow {
  status?: string | null;
  stage_completed_at?: string | null;
}

/** A typed row, or the loose record the tracker reads straight from the table. */
export type StagedInput = StagedRow | Record<string, unknown>;

function statusOf(row: StagedInput): string {
  const value = (row as Record<string, unknown>).status;
  return typeof value === "string" ? value : "not_started";
}

function completedAt(row: StagedInput): string | null {
  const value = (row as Record<string, unknown>).stage_completed_at;
  return typeof value === "string" && value ? value : null;
}

export function isApplicationStage(value: unknown): value is ApplicationStage {
  return typeof value === "string" && (APPLICATION_STAGES as readonly string[]).includes(value);
}

/** The dropdown value for a row: its status, or the done variant once the stage is sat. */
export function stageOf(row: StagedInput): ApplicationStage {
  const status = statusOf(row);
  if (completedAt(row)) {
    const done = DONE_STAGE[status];
    if (done) return done;
  }
  return isApplicationStage(status) ? status : "not_started";
}

/** What to write for a dropdown choice: the status column and whether the stage is done. */
export function stageToStatus(stage: ApplicationStage): {
  status: ApplicationStatus;
  completed: boolean;
} {
  if (stage === "online_test_done") return { status: "online_test", completed: true };
  if (stage === "interview_done") return { status: "interview", completed: true };
  return { status: stage, completed: false };
}

/** True when the row has a test or an interview still to sit. */
export function hasStageToSit(row: StagedInput): boolean {
  return Boolean(DONE_STAGE[statusOf(row)]) && completedAt(row) === null;
}

/** True when the row's test or interview is done and the student is waiting to hear back. */
export function isWaitingToHear(row: StagedInput): boolean {
  return Boolean(DONE_STAGE[statusOf(row)]) && completedAt(row) !== null;
}

/**
 * What the board's status control reads for an opening the student has not
 * put on their tracker. Every row leads with it until they say otherwise, so
 * the openings still to do stand out down the column.
 */
export const UNTRACKED_LABEL = "Not applied";

/**
 * The tracker's status filter. A done stage counts with the stage it
 * finishes, so "Online test" holds the tests still to sit and the ones sat.
 */
export type StageGroup =
  | "not_started"
  | "applied"
  | "online_test"
  | "interview"
  | "offer"
  | "rejected";

export const STAGE_GROUPS: readonly StageGroup[] = [
  "not_started",
  "applied",
  "online_test",
  "interview",
  "offer",
  "rejected",
];

export const STAGE_GROUP_LABELS: Record<StageGroup, string> = {
  not_started: "Interested",
  applied: "Applied",
  online_test: "Online test",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

export function isStageGroup(value: unknown): value is StageGroup {
  return typeof value === "string" && (STAGE_GROUPS as readonly string[]).includes(value);
}

export function stageGroupOf(stage: ApplicationStage): StageGroup {
  if (stage === "online_test_done") return "online_test";
  if (stage === "interview_done") return "interview";
  return stage;
}

/** How many rows sit in each group, in pipeline order, leaving out the empty ones. */
export function stageGroupCounts(
  rows: readonly StagedInput[],
): { group: StageGroup; count: number }[] {
  const counts = new Map<StageGroup, number>();
  for (const row of rows) {
    const group = stageGroupOf(stageOf(row));
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return STAGE_GROUPS.filter((group) => counts.has(group)).map((group) => ({
    group,
    count: counts.get(group) ?? 0,
  }));
}

/** What the toast says when a stage is chosen, wherever it was chosen from. */
export const STAGE_CELEBRATIONS: Partial<Record<ApplicationStage, string>> = {
  applied: "Application sent. Every one you send builds momentum.",
  online_test: "Online test stage. You are ahead of most applicants already.",
  online_test_done: "Test done. Nothing to prepare for until they reply.",
  interview: "Interview unlocked. Big step, prepare well.",
  interview_done: "Interview done. Now the wait; mark the outcome here when it comes.",
  offer: "OFFER! Huge congratulations, you earned this.",
};

/**
 * The tracker's "By stage" order: the furthest along first, and inside a
 * stage the one still to sit before the one sat, since an interview to
 * prepare for needs the student more than one they are waiting to hear on.
 * Then what is only applied to, then what is not yet sent, and a rejection
 * last, where it stops taking room from the live ones.
 */
export const STAGE_PRIORITY: readonly ApplicationStage[] = [
  "offer",
  "interview",
  "interview_done",
  "online_test",
  "online_test_done",
  "applied",
  "not_started",
  "rejected",
];

/** A row's place in STAGE_PRIORITY: lower comes first. */
export function stagePriority(row: StagedInput): number {
  return STAGE_PRIORITY.indexOf(stageOf(row));
}

/**
 * The question asked before a row past "Interested" comes off the tracker:
 * deleting it takes everything the student added to it.
 */
export function untrackQuestion(company: string | null | undefined): string {
  return `Take ${company || "this opening"} off your tracker? Its stage, rounds, notes, documents and debrief go with it.`;
}
