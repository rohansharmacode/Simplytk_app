/**
 * When a typed answer counts, and when a drill should move on without waiting
 * for a keypress.
 *
 * Zetamac's best idea is that there is no Enter key: the moment your digits
 * match, the next question is already there. Over two minutes that is worth
 * real questions, and it is why it feels fast rather than merely quick.
 *
 * Copying it exactly does not work here. Pot odds are 33.33%, not 33%, so an
 * answer has to be a band rather than a single number, and a naive "advance
 * when inside the band' would fire on the '3' of '33" and mark a right answer
 * wrong. The rule below advances only once no other accepted answer could still
 * be reached by typing another digit.
 *
 * Pure, so the rule can be tested exhaustively rather than felt out in a
 * browser.
 */

/** An accepted range of answers, inclusive at both ends. */
export interface AnswerBand {
  low: number;
  high: number;
}

/**
 * The band around an exact value, in whole units.
 *
 * `slack` of 1 accepts one either side, which is what makes estimating to the
 * nearest point the skill rather than long division. The exact value is rounded
 * first, so 33.33 accepts 32, 33 and 34.
 */
export function bandFor(exact: number, slack = 1): AnswerBand {
  const centre = Math.round(exact);
  return { low: centre - slack, high: centre + slack };
}

export function isAccepted(typed: number, band: AnswerBand): boolean {
  return typed >= band.low && typed <= band.high;
}

/**
 * Whether a drill should advance on what has been typed so far.
 *
 * True only when the digits are an accepted answer and no longer accepted
 * answer starts with those same digits. Typing '3' into a band of 32 to 34
 * waits, because '33' is still on its way. Typing '33' fires at once.
 *
 * Takes the raw string rather than a number: '0' and '00' are the same number
 * but different prefixes, and a leading zero must not trigger an advance that
 * the next keystroke would have contradicted.
 */
export function shouldAdvance(typedDigits: string, band: AnswerBand): boolean {
  if (!/^\d+$/.test(typedDigits)) return false;
  const typed = Number(typedDigits);
  if (!isAccepted(typed, band)) return false;
  // Could another digit still land inside the band? If so, wait for it.
  for (let candidate = band.low; candidate <= band.high; candidate += 1) {
    if (candidate === typed) continue;
    if (String(candidate).startsWith(typedDigits)) return false;
  }
  return true;
}
