import type { ComponentType } from 'react';

import { ArcticDrill } from '@/components/batteries/arctic-battery';
import { PymetricsDrill } from '@/components/batteries/pymetrics-battery';
import { TowersDrill } from '@/components/batteries/towers-drill';
import { BatteryDrill, NeuroDrill } from '@/components/batteries/trading-battery';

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
  // The multi-game sittings (src/components/batteries).
  battery: BatteryDrill,
  neuro: NeuroDrill,
  towers: TowersDrill,
  'pymetrics-style-games': PymetricsDrill,
  'arctic-shores-style-tasks': ArcticDrill,
};
