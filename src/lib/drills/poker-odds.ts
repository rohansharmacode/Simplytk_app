/**
 * Pot odds drill: the arithmetic a trader is expected to do in their head.
 *
 * Every question in this game answers in the same unit, a whole percentage,
 * which is what lets it run at speed. Your hands never have to think about the
 * input, only the number.
 *
 * The four kinds are the ones that actually transfer. Break-even equity is
 * risk against reward, the same shape as any bid you would take. Minimum
 * defence and bluff frequency are the indifference conditions that make an
 * opponent's choice worthless to them, which is game theory rather than card
 * playing. Outs to equity is estimation under a clock.
 *
 * Pure, and rand is injectable, so the daily challenge can hand everyone the
 * same questions (see generateProblem in mental-maths.ts for the same trick).
 */

import { bandFor, type AnswerBand } from './drill-answer';

export type OddsKind = 'call' | 'defend' | 'bluff' | 'outs';

export const ODDS_KIND_LABELS: Record<OddsKind, string> = {
  call: 'Break-even equity',
  defend: 'Minimum defence',
  bluff: 'Bluff frequency',
  outs: 'Outs to equity',
};

export interface OddsProblem {
  kind: OddsKind;
  /** The question, already worded. */
  text: string;
  /** The unrounded answer, for the explanation. */
  exact: number;
  /** What counts as right. */
  band: AnswerBand;
  /** One line of method, shown when somebody gets it wrong. */
  method: string;
}

function randIntWith(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

/**
 * Pot sizes that look like a real hand rather than a puzzle. Early questions
 * use round numbers, later ones do not, so the drill starts by testing whether
 * you know the formula and ends by testing whether you can push it through
 * awkward arithmetic.
 */
function potFor(rand: () => number, awkward: boolean): number {
  if (!awkward) return randIntWith(rand, 2, 20) * 10;
  return randIntWith(rand, 37, 340);
}

function betFraction(rand: () => number): number {
  // Sizings people actually use: third, half, two thirds, three quarters, pot,
  // and an overbet. Anything else teaches a number nobody faces.
  const fractions = [1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 3 / 2];
  return fractions[Math.floor(rand() * fractions.length)];
}

/**
 * Equity that a draw with this many outs actually has, exactly.
 *
 * The rule of two and four is the shortcut everyone is taught, and it drifts by
 * a couple of points at high out counts. The band is generous enough that the
 * shortcut passes, so the drill rewards the estimate rather than punishing it,
 * and the explanation shows what the shortcut missed by.
 */
export function outsEquity(outs: number, cardsToCome: 1 | 2): number {
  const unseen = cardsToCome === 2 ? 47 : 46;
  if (cardsToCome === 1) return (outs / unseen) * 100;
  const missFirst = (unseen - outs) / unseen;
  const missSecond = (unseen - 1 - outs) / (unseen - 1);
  return (1 - missFirst * missSecond) * 100;
}

/**
 * One question. `awkward` ramps the arithmetic as a run goes on rather than
 * throwing three digit pots at somebody in the first five seconds.
 */
export function generateOddsProblem(
  rand: () => number = Math.random,
  awkward = false,
): OddsProblem {
  const kinds: OddsKind[] = ['call', 'defend', 'bluff', 'outs'];
  const kind = kinds[Math.floor(rand() * kinds.length)];

  if (kind === 'outs') {
    const cardsToCome: 1 | 2 = rand() < 0.5 ? 1 : 2;
    // Capped where the shortcut everybody is taught is still honest. The rule
    // of four drifts as outs climb, and by fifteen outs it claims 60% against
    // a true 54%, so asking those questions would mark the standard method
    // wrong. Both common draws, the open ender on eight and the flush on
    // nine, sit comfortably inside these ranges.
    const outs = randIntWith(rand, 2, cardsToCome === 2 ? 10 : 11);
    const exact = outsEquity(outs, cardsToCome);
    return {
      kind,
      text:
        cardsToCome === 2
          ? `${outs} outs on the flop, both cards to come. Your equity?`
          : `${outs} outs on the turn, one card to come. Your equity?`,
      exact,
      // Wider, because this one is estimated rather than calculated: the rule
      // of two and four has to pass.
      band: bandFor(exact, 2),
      method:
        cardsToCome === 2
          ? `Rule of 4: ${outs} x 4 = ${outs * 4}%. Exactly ${exact.toFixed(1)}%.`
          : `Rule of 2: ${outs} x 2 = ${outs * 2}%. Exactly ${exact.toFixed(1)}%.`,
    };
  }

  const pot = potFor(rand, awkward);
  const bet = Math.max(1, Math.round(pot * betFraction(rand)));

  if (kind === 'call') {
    // You put in `bet` to win the pot plus their bet plus your own call.
    const exact = (bet / (pot + 2 * bet)) * 100;
    return {
      kind,
      text: `Pot is ${pot}. They bet ${bet}. What equity do you need to call?`,
      exact,
      band: bandFor(exact),
      method: `${bet} / (${pot} + ${bet} + ${bet}) = ${bet}/${pot + 2 * bet} = ${exact.toFixed(1)}%.`,
    };
  }

  if (kind === 'defend') {
    const exact = (pot / (pot + bet)) * 100;
    return {
      kind,
      text: `Pot is ${pot}. They bet ${bet}. What share of your range must you defend?`,
      exact,
      band: bandFor(exact),
      method: `Pot / (pot + bet) = ${pot}/${pot + bet} = ${exact.toFixed(1)}%.`,
    };
  }

  const exact = (bet / (pot + bet)) * 100;
  return {
    kind,
    text: `You bet ${bet} into ${pot}. How often does a bluff need to work?`,
    exact,
    band: bandFor(exact),
    method: `Bet / (pot + bet) = ${bet}/${pot + bet} = ${exact.toFixed(1)}%.`,
  };
}

/** How long a run lasts, as on simplytk.com/pot-odds. */
export const POT_ODDS_DURATION = 120;

/**
 * Questions before the pots turn awkward. The site's unranked runs switch to three digit
 * pots from the thirteenth question on.
 */
export const POT_ODDS_ROUND_PROBLEMS = 12;

/** The next question of a run, `index` counted from 0. */
export function oddsProblemAt(index: number, rand: () => number = Math.random): OddsProblem {
  return generateOddsProblem(rand, index >= POT_ODDS_ROUND_PROBLEMS);
}
