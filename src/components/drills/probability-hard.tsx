import { ProbabilityDrill } from '@/components/drills/probability';
import { PROBABILITY_HARD } from '@/lib/drills/site/probability-modes';

/** Probability (Hard): the shared Probability drill in the site's hard mode. */
export function ProbabilityHardDrill() {
  return <ProbabilityDrill mode={PROBABILITY_HARD} />;
}
