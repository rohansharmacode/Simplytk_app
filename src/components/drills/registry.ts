import type { ComponentType } from 'react';

import { ArrowsDrill } from './arrows';
import { ChimpTestDrill } from './chimp-test';
import { FastFractionsDrill } from './fast-fractions';
import { MemoryDigitsDrill } from './memory-digits';
import { MentalMathsDrill } from './mental-maths';
import { ReactionTimeDrill } from './reaction-time';
import { SequenceMemoryDrill } from './sequence-memory';
import { VisualMemoryDrill } from './visual-memory';
import { CappStyleDrill, EyStyleDrill } from '@/components/sitting/capp-style';
import { MavenStyleDrill } from '@/components/sitting/maven-style';
import { SigStyleDrill } from '@/components/sitting/sig-style';
import { WonderlicDrill } from '@/components/sitting/wonderlic';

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
  // The timed sittings, on one runner (src/components/sitting/runner.tsx).
  'wonderlic-style-test': WonderlicDrill,
  'capp-style-assessment': CappStyleDrill,
  'ey-style-assessment': EyStyleDrill,
  'maven-style-assessment': MavenStyleDrill,
  'sig-style-assessment': SigStyleDrill,
};
