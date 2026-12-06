import type { ComponentType } from 'react';

import { ArrowsDrill } from './arrows';
import { BalloonsDrill } from './balloons';
import { ChimpTestDrill } from './chimp-test';
import { FastFractionsDrill } from './fast-fractions';
import { MakeMarketDrill } from './make-market';
import { CardMarketsDrill, DiceMarketsDrill } from './market-game';
import { MemoryDigitsDrill } from './memory-digits';
import { MentalMathsDrill } from './mental-maths';
import { OperatorsDrill } from './operators';
import { PotOddsDrill } from './pot-odds';
import { ReactionTimeDrill } from './reaction-time';
import { SequenceMemoryDrill } from './sequence-memory';
import { SwitchDrill } from './switch';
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
  // Markets, ladders and Balloons (overnight/b).
  'make-market': MakeMarketDrill,
  'pot-odds': PotOddsDrill,
  'dice-markets': DiceMarketsDrill,
  'card-markets': CardMarketsDrill,
  switch: SwitchDrill,
  operators: OperatorsDrill,
  balloons: BalloonsDrill,
};
