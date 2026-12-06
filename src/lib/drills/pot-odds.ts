/**
 * Pot Odds, as on simplytk.com/pot-odds: two minutes of whole-percentage questions (break-even
 * equity, minimum defence, bluff frequency, outs to equity). A right answer submits itself the
 * moment no other accepted answer could still be typed, a wrong keystroke costs nothing, and
 * Skip moves on and keeps the question for the review at the end.
 *
 * The question generator and the answer rule are copies of the site's poker-odds.ts and
 * drill-answer.ts (not vendored into src/lib/drills/site), so app and site runs compare.
 */

/** How long a run lasts. The site ranks the same 120 seconds. */
export const POT_ODDS_DURATION = 120;

/** From this many questions in, pots stop being round numbers (as on the site). */
export const AWKWARD_FROM = 12;

/** The review after a run lists at most this many skipped questions. */
export const MAX_MISSES = 8;

// ---------------------------------------------------------------------------
// drill-answer.ts

/** An accepted range of answers, inclusive at both ends. */
export interface AnswerBand {
  low: number;
  high: number;
}

/**
 * The band around an exact value, in whole units. `slack` of 1 accepts one either side, and
 * the exact value is rounded first, so 33.33 accepts 32, 33 and 34.
 */
export function bandFor(exact: number, slack = 1): AnswerBand {
  const centre = Math.round(exact);
  return { low: centre - slack, high: centre + slack };
}

export function isAccepted(typed: number, band: AnswerBand): boolean {
  return typed >= band.low && typed <= band.high;
}

/**
 * Whether to move on with what has been typed so far: only when the digits are an accepted
 * answer and no other accepted answer starts with those same digits. Typing "3" into a band of
 * 32 to 34 waits, because "33" is still on its way. Typing "33" fires at once.
 */
export function shouldAdvance(typedDigits: string, band: AnswerBand): boolean {
  if (!/^\d+$/.test(typedDigits)) return false;
  const typed = Number(typedDigits);
  if (!isAccepted(typed, band)) return false;
  for (let candidate = band.low; candidate <= band.high; candidate += 1) {
    if (candidate === typed) continue;
    if (String(candidate).startsWith(typedDigits)) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// poker-odds.ts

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
  /** One line of method, shown in the review. */
  method: string;
}

function randIntWith(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Round pots early in a run, awkward ones later. */
function potFor(rand: () => number, awkward: boolean): number {
  if (!awkward) return randIntWith(rand, 2, 20) * 10;
  return randIntWith(rand, 37, 340);
}

function betFraction(rand: () => number): number {
  const fractions = [1 / 3, 1 / 2, 2 / 3, 3 / 4, 1, 3 / 2];
  return fractions[Math.floor(rand() * fractions.length)];
}

/** The exact equity of a draw with this many outs. */
export function outsEquity(outs: number, cardsToCome: 1 | 2): number {
  const unseen = cardsToCome === 2 ? 47 : 46;
  if (cardsToCome === 1) return (outs / unseen) * 100;
  const missFirst = (unseen - outs) / unseen;
  const missSecond = (unseen - 1 - outs) / (unseen - 1);
  return (1 - missFirst * missSecond) * 100;
}

/** One question. `awkward` ramps the arithmetic as a run goes on. */
export function generateOddsProblem(rand: () => number = Math.random, awkward = false): OddsProblem {
  const kinds: OddsKind[] = ['call', 'defend', 'bluff', 'outs'];
  const kind = kinds[Math.floor(rand() * kinds.length)];

  if (kind === 'outs') {
    const cardsToCome: 1 | 2 = rand() < 0.5 ? 1 : 2;
    const outs = randIntWith(rand, 2, cardsToCome === 2 ? 10 : 11);
    const exact = outsEquity(outs, cardsToCome);
    return {
      kind,
      text:
        cardsToCome === 2
          ? `${outs} outs on the flop, both cards to come. Your equity?`
          : `${outs} outs on the turn, one card to come. Your equity?`,
      exact,
      // Wider, because this one is estimated: the rule of two and four has to pass.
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

// ---------------------------------------------------------------------------
// The app's run.

/** The question after `done` answered or skipped ones: awkward pots from the 13th on. */
export function potOddsProblem(done: number, rand: () => number = Math.random): OddsProblem {
  return generateOddsProblem(rand, done >= AWKWARD_FROM);
}

/** What the answer box keeps of a keystroke: digits only. */
export function cleanPercent(text: string): string {
  return text.replace(/[^0-9]/g, '');
}

/** A skipped question, kept for the review. */
export interface PotOddsMiss {
  text: string;
  method: string;
}

/** Adds a skip to the review, which holds at most MAX_MISSES. */
export function addMiss(misses: PotOddsMiss[], problem: OddsProblem): PotOddsMiss[] {
  return misses.length >= MAX_MISSES ? misses : [...misses, { text: problem.text, method: problem.method }];
}
