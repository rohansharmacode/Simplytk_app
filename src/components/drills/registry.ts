import type { ComponentType } from 'react';

import { ArrowsDrill } from './arrows';
import { ChimpTestDrill } from './chimp-test';
import { DigitMatchDrill } from './digit-match';
import { FigureSeriesDrill } from './figure-series';
import { GridGapDrill } from './grid-gap';
import { InductiveReasoningDrill } from './inductive-reasoning';
import { LogicalStatementsDrill } from './logical-statements';
import { MotionDrill } from './motion';
import { SituationalStrengthsDrill } from './situational-strengths';
import { VerbalStatementsDrill } from './verbal-statements';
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
  // The reasoning drills (RunShell).
  'inductive-reasoning': InductiveReasoningDrill,
  motion: MotionDrill,
  'figure-series': FigureSeriesDrill,
  'logical-statements': LogicalStatementsDrill,
  'verbal-statements': VerbalStatementsDrill,
  'situational-strengths': SituationalStrengthsDrill,
  'grid-gap': GridGapDrill,
  'digit-match': DigitMatchDrill,
};
