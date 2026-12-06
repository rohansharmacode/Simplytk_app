import type { ComponentType } from 'react';

import { ArrowsDrill } from './arrows';
import { ChimpTestDrill } from './chimp-test';
import { DataStatementsDrill } from './data-statements';
import { FermiDrill } from './fermi';
import { NumericalReasoningDrill } from './numerical-reasoning';
import { ProbabilityDrill, ProbabilityHardDrill } from './probability';
import { SequencesDrill, SequencesHardDrill } from './sequences';
import { SequencesTestDrill } from './sequences-test';
import { FastFractionsDrill } from './fast-fractions';
import { MemoryDigitsDrill } from './memory-digits';
import { MentalMathsDrill } from './mental-maths';
import { ReactionTimeDrill } from './reaction-time';
import { SequenceMemoryDrill } from './sequence-memory';
import { VisualMemoryDrill } from './visual-memory';

/** The drills played natively. Each also needs `native: true` in src/lib/drills/catalogue.ts. */
export const NATIVE_DRILLS: Record<string, ComponentType> = {
  'mental-maths': MentalMathsDrill,
  'fast-fractions': FastFractionsDrill,
  arrows: ArrowsDrill,
  'reaction-time': ReactionTimeDrill,
  'memory-digits': MemoryDigitsDrill,
  'sequence-memory': SequenceMemoryDrill,
  'visual-memory': VisualMemoryDrill,
  'chimp-test': ChimpTestDrill,
  // The website's OA drills, with their banks copied into src/lib/oa.
  sequences: SequencesDrill,
  'sequences-hard': SequencesHardDrill,
  'sequences-test': SequencesTestDrill,
  'numerical-reasoning': NumericalReasoningDrill,
  'data-statements': DataStatementsDrill,
  probability: ProbabilityDrill,
  'probability-hard': ProbabilityHardDrill,
  fermi: FermiDrill,
};
