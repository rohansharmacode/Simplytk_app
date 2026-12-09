import { buildStudyPlan, type PlanStep, type TopicSummary } from './practice';
import type { AdmissionsModule } from './types';

/** How many steps "Work on next" shows, as on simplytk.com/admissions-plan. */
export const PLAN_LENGTH = 5;

/**
 * The plan covers only the modules a student has started: an ESAT candidate sits
 * Mathematics 1 and two others, and a plan that told a physicist to revise Biology would
 * be noise. Secure topics are left off it.
 */
export function planFor(modules: readonly { module: AdmissionsModule; summaries: TopicSummary[] }[]): {
  started: number;
  plan: PlanStep[];
} {
  const started = modules.filter(({ summaries }) => summaries.some((topic) => topic.tried > 0));
  const plan = buildStudyPlan(started.flatMap(({ summaries }) => summaries))
    .filter((step) => step.status !== 'secure')
    .slice(0, PLAN_LENGTH);
  return { started: started.length, plan };
}
