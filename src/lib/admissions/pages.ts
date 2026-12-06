/**
 * What the ESAT and TMUA screens share beyond the practice logic: the copy and links the
 * website takes from its universities facts file (which the app does not carry), reading a
 * screen's params the way the website reads its search, and the small sums the screens show.
 * Pure, so it is tested in src/lib/__tests__/admissions.test.ts.
 */
import {
  ADMISSIONS_SET_KINDS,
  buildStudyPlan,
  isAdmissionsSetKind,
  isQuestionFilter,
  STARTER_CHECK_QUESTIONS,
  summariseTopics,
  type AdmissionsProgress,
  type AdmissionsSetKind,
  type PlanStep,
  type QuestionFilter,
  type SetMark,
  type TopicMark,
  type TopicStatus,
  type TopicSummary,
} from './practice';
import {
  admissionsModule,
  isAdmissionsModuleId,
  modulesForTest,
  type AdmissionsModule,
  type AdmissionsModuleId,
  type AdmissionsQuestion,
  type AdmissionsTestId,
} from './types';

/** From the website's src/lib/universities/imperial.ts. Every practice screen carries it. */
export const NON_AFFILIATION =
  'simplytk is independent: it is not affiliated with, endorsed by or connected to Imperial College London, UAT-UK or UCAS. The practice questions here are original and are not real interview or test questions.';

/** The footnote under every practice screen. */
export const ADMISSIONS_FOOTNOTE = `${NON_AFFILIATION} ESAT and TMUA are run by UAT-UK; all trade marks belong to their owners.`;

/** The official pages the practice screens link to (website: OFFICIAL_LINKS). */
export const OFFICIAL_LINKS = {
  uatPrepare: 'https://esat-tmua.ac.uk/prepare/',
  imperialScores:
    'https://www.imperial.ac.uk/study/apply/undergraduate/process/admissions-tests/understanding-your-esat-and-tmua-scores/',
} as const;

/** The module a screen opens on when nothing else is asked for. */
export const DEFAULT_MODULE: AdmissionsModuleId = 'esat_maths1';

/** The difficulty filter's choices, as the website's select labels them. */
export const DIFFICULTY_OPTIONS: readonly (readonly [value: number, label: string])[] = [
  [1, '1, warm-up'],
  [2, '2'],
  [3, '3, typical'],
  [4, '4'],
  [5, '5, hardest'],
];

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

/** "A", or a number past the eighth option, so a longer list never shows "undefined". */
export function optionLetter(index: number): string {
  return OPTION_LETTERS[index] ?? String(index + 1);
}

/** A stem or a solution step as paragraphs: a blank line in the text starts a new one. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Params: anything unrecognised is dropped, as the website's validateSearch does,
// so an old or mistyped link still opens the screen on its first module.
// ---------------------------------------------------------------------------

type Param = string | string[] | undefined;

function first(value: Param): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export interface QuestionParams {
  module: AdmissionsModuleId;
  topic?: string;
  difficulty?: number;
  show: QuestionFilter;
}

export function parseQuestionParams(params: {
  module?: Param;
  topic?: Param;
  difficulty?: Param;
  show?: Param;
}): QuestionParams {
  const moduleValue = first(params.module);
  const module = isAdmissionsModuleId(moduleValue) ? moduleValue : DEFAULT_MODULE;
  const topicValue = first(params.topic);
  // A topic from another module's link is ignored rather than showing nothing.
  const topic =
    typeof topicValue === 'string' && topicValue.length <= 60 && admissionsModule(module).topics.includes(topicValue)
      ? topicValue
      : undefined;
  const difficultyValue = Number(first(params.difficulty));
  const difficulty =
    Number.isInteger(difficultyValue) && difficultyValue >= 1 && difficultyValue <= 5 ? difficultyValue : undefined;
  const showValue = first(params.show);
  const show = isQuestionFilter(showValue) ? showValue : 'all';
  return { module, topic, difficulty, show };
}

export interface TimedParams {
  module: AdmissionsModuleId;
  set: AdmissionsSetKind;
}

export function parseTimedParams(params: { module?: Param; set?: Param }): TimedParams {
  const moduleValue = first(params.module);
  const setValue = first(params.set);
  return {
    module: isAdmissionsModuleId(moduleValue) ? moduleValue : DEFAULT_MODULE,
    set: isAdmissionsSetKind(setValue) ? setValue : 'check',
  };
}

/** The params for the bank on a module, topic and filter, with the defaults left out. */
export function questionParams(next: {
  module: AdmissionsModuleId;
  topic?: string;
  difficulty?: number;
  show?: QuestionFilter;
}): Record<string, string> {
  return {
    module: next.module,
    ...(next.topic ? { topic: next.topic } : {}),
    ...(next.difficulty ? { difficulty: String(next.difficulty) } : {}),
    ...(next.show && next.show !== 'all' ? { show: next.show } : {}),
  };
}

// ---------------------------------------------------------------------------
// Timed sets
// ---------------------------------------------------------------------------

export const SET_BLURBS: Readonly<Record<AdmissionsSetKind, string>> = {
  check: 'Every topic, quickly. Find where to start.',
  paper: "The real paper's length and pace.",
  hardest: "Only difficulty 5, at the test's pace.",
};

export const SET_RULES: readonly string[] = [
  'No calculator or formula sheet. Paper and pen.',
  'One mark each, none off for a wrong answer. Leave nothing blank.',
  'Full window, no pause. Marks itself when time runs out.',
];

/** How many questions a set of this kind holds for the module's bank. */
export function setSize(
  module: AdmissionsModule,
  kind: AdmissionsSetKind,
  bank: readonly AdmissionsQuestion[],
): number {
  if (kind === 'check') return Math.min(STARTER_CHECK_QUESTIONS, bank.length);
  if (kind === 'paper') return Math.min(module.paperQuestions, bank.length);
  return bank.filter((question) => question.difficulty === 5).length;
}

export { ADMISSIONS_SET_KINDS };

/**
 * Whole seconds left on a clock that ends at `endsAt`. The clock is an end time, not a
 * counter, so a set left in the background still ends when it should.
 */
export function secondsLeft(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

/** Seconds between starting and finishing, never more than the set's window. */
export function secondsUsed(startedAt: number, now: number, minutes: number): number {
  return Math.max(0, Math.min(minutes * 60, Math.round((now - startedAt) / 1000)));
}

/** The topic that cost the largest share of its marks, if any were lost. */
export function weakestTopic(mark: SetMark): TopicMark | undefined {
  return [...mark.byTopic]
    .filter((topic) => topic.correct < topic.total)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)[0];
}

/** The answers to record from a finished set. Blanks say nothing about a topic, so they are left out. */
export function answersToRecord(
  questions: readonly AdmissionsQuestion[],
  answers: readonly (number | null)[],
): { questionId: string; correct: boolean }[] {
  return questions.flatMap((question, index) => {
    const chosen = answers[index] ?? null;
    return chosen == null ? [] : [{ questionId: question.id, correct: chosen === question.answer }];
  });
}

// ---------------------------------------------------------------------------
// The study plan
// ---------------------------------------------------------------------------

/** How many steps "Work on next" lists. */
export const PLAN_LENGTH = 5;

/** The order the module bar fills in: secure first, then building, weak, new. */
export const STATUS_BAR_ORDER: readonly TopicStatus[] = ['secure', 'building', 'weak', 'new'];

export interface ModuleSummary {
  module: AdmissionsModule;
  summaries: TopicSummary[];
  tried: number;
  total: number;
  counts: { status: TopicStatus; count: number }[];
}

export interface TestPlan {
  modules: ModuleSummary[];
  /** The modules with at least one answer. */
  started: ModuleSummary[];
  /** At most PLAN_LENGTH steps, secure topics left out. */
  plan: PlanStep[];
}

/**
 * A test's modules, topic by topic, and the plan. The plan covers only the modules a
 * student has started: an ESAT candidate sits Mathematics 1 and two others, and a plan
 * that told a physicist to revise Biology would be noise.
 */
export function planForTest(
  test: AdmissionsTestId,
  banks: Readonly<Record<AdmissionsModuleId, readonly AdmissionsQuestion[]>>,
  progress: AdmissionsProgress,
): TestPlan {
  const modules = modulesForTest(test).map((module): ModuleSummary => {
    const summaries = summariseTopics(module, banks[module.id], progress);
    return {
      module,
      summaries,
      tried: summaries.reduce((sum, topic) => sum + topic.tried, 0),
      total: summaries.reduce((sum, topic) => sum + topic.total, 0),
      counts: STATUS_BAR_ORDER.map((status) => ({
        status,
        count: summaries.filter((topic) => topic.status === status).length,
      })),
    };
  });
  const started = modules.filter(({ summaries }) => summaries.some((topic) => topic.tried > 0));
  const plan = buildStudyPlan(started.flatMap(({ summaries }) => summaries))
    .filter((step) => step.status !== 'secure')
    .slice(0, PLAN_LENGTH);
  return { modules, started, plan };
}
