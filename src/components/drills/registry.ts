import type { ComponentType } from 'react';

import { SequencesDrill } from './sequences';
import { SequencesHardDrill } from './sequences-hard';
import { SwitchDrill } from './switch';
import { NumericalReasoningDrill } from './numerical-reasoning';
import { CappStyleAssessmentDrill } from './capp-style-assessment';
import { DataStatementsDrill } from './data-statements';
import { VerbalStatementsDrill } from './verbal-statements';
import { MakeMarketDrill } from './make-market';
import { DiceMarketsDrill } from './dice-markets';
import { CardMarketsDrill } from './card-markets';
import { FermiDrill } from './fermi';
import { PotOddsDrill } from './pot-odds';
import { ProbabilityDrill } from './probability';
import { ProbabilityHardDrill } from './probability-hard';
import { LogicalStatementsDrill } from './logical-statements';
import { OperatorsDrill } from './operators';
import { InductiveReasoningDrill } from './inductive-reasoning';
import { FigureSeriesDrill } from './figure-series';
import { MotionDrill } from './motion';
import { BalloonsDrill } from './balloons';
import { SituationalStrengthsDrill } from './situational-strengths';
import { BatteryDrill } from './battery';
import { NeuroDrill } from './neuro';
import { WonderlicStyleTestDrill } from './wonderlic-style-test';
import { PymetricsStyleGamesDrill } from './pymetrics-style-games';
import { ArcticShoresStyleTasksDrill } from './arctic-shores-style-tasks';
import { ArrowsDrill } from './arrows';
import { ChimpTestDrill } from './chimp-test';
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
  sequences: SequencesDrill,
  'sequences-hard': SequencesHardDrill,
  switch: SwitchDrill,
  'numerical-reasoning': NumericalReasoningDrill,
  'capp-style-assessment': CappStyleAssessmentDrill,
  'data-statements': DataStatementsDrill,
  'verbal-statements': VerbalStatementsDrill,
  'make-market': MakeMarketDrill,
  'dice-markets': DiceMarketsDrill,
  'card-markets': CardMarketsDrill,
  fermi: FermiDrill,
  'pot-odds': PotOddsDrill,
  probability: ProbabilityDrill,
  'probability-hard': ProbabilityHardDrill,
  'logical-statements': LogicalStatementsDrill,
  operators: OperatorsDrill,
  'inductive-reasoning': InductiveReasoningDrill,
  'figure-series': FigureSeriesDrill,
  motion: MotionDrill,
  balloons: BalloonsDrill,
  'situational-strengths': SituationalStrengthsDrill,
  battery: BatteryDrill,
  neuro: NeuroDrill,
  'wonderlic-style-test': WonderlicStyleTestDrill,
  'pymetrics-style-games': PymetricsStyleGamesDrill,
  'arctic-shores-style-tasks': ArcticShoresStyleTasksDrill,
};
