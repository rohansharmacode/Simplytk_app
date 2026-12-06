// From the website (simplytk-mentor-hub src/lib/sig-style.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * Draws a sitting of one of the SIG-style papers (settings in sig-papers.ts)
 * from the question banks: the quant paper's seventeen families in the
 * reported order (sig-quant-bank.ts), the Equity Research paper's fair value,
 * corporate finance and judgement questions (sig-equity-bank.ts), and the
 * Equity/Macro paper's ten sections drawn from both.
 *
 * Pure, with rand injectable: shared by the server, the page's signed-out
 * fallback and the tests.
 */

import { freshestFirst } from "./bank-rotation";
import {
  approvalItem,
  billsItem,
  dividendItem,
  impliedPriceItem,
  informationItem,
  JUDGEMENT_BANK,
  judgementItem,
  marginItem,
  rateDecisionItem,
  rerollItem,
  rightToBuyItem,
  spreadItem,
  synergyItem,
  treeItem,
  twoBranchTreeItem,
  twoTestsItem,
} from "./sig-equity-bank";
import { isSigItem, type SigItem } from "./sig-items";
import { pickOne } from "./sig-maths";
import { SIG_PAPERS, type SigPaperKey } from "./sig-papers";
import {
  bloomItem,
  boldItem,
  catsItem,
  cookiesItem,
  factoriesItem,
  frogItem,
  generateSigQuantPaper,
  greyhoundsItem,
  riverItem,
  seatingItem,
  spinnerItem,
  surveyItem,
} from "./sig-quant-bank";

/** Judgement questions on an Equity Research sitting. */
export const SIG_JUDGEMENT_COUNT = 12;

/**
 * The Equity/Macro paper: a section for each kind of question the
 * invitation names (probability, logic, problem solving) and the equity and
 * macro reasoning the desk's title promises, one question a section.
 */
function equityMacroPaper(rand: () => number): SigItem[] {
  return [
    treeItem(rand),
    rateDecisionItem(rand),
    twoTestsItem(rand),
    pickOne([seatingItem, catsItem], rand)(rand),
    pickOne([cookiesItem, frogItem], rand)(rand),
    pickOne([informationItem, rightToBuyItem, spreadItem], rand)(rand),
    riverItem(rand),
    rerollItem(rand),
    pickOne([bloomItem, spinnerItem], rand)(rand),
    pickOne([boldItem, greyhoundsItem, factoriesItem], rand)(rand),
  ];
}

/**
 * The Equity Research paper in the reported order: fair value and
 * probability first, then corporate finance, with the judgement questions
 * (one early, the rest at the end) drawn freshest first from the bank.
 */
function equityResearchPaper(
  rand: () => number,
  recent: readonly (readonly string[])[],
): SigItem[] {
  const judgements = freshestFirst(JUDGEMENT_BANK.map(judgementItem), recent, rand).slice(
    0,
    SIG_JUDGEMENT_COUNT,
  );
  return [
    pickOne([informationItem, rightToBuyItem], rand)(rand),
    approvalItem(rand),
    dividendItem(rand),
    twoBranchTreeItem(rand),
    treeItem(rand),
    surveyItem(rand),
    rerollItem(rand),
    billsItem(rand),
    impliedPriceItem(rand),
    spreadItem(rand),
    judgements[0],
    synergyItem(rand),
    marginItem(rand),
    ...judgements.slice(1),
  ];
}

/**
 * One sitting of a paper. `recent` is the item ids of the player's last few
 * Equity Research sittings, most recent first, so the hand-written judgement
 * questions come round in the order they were met longest ago.
 */
export function generateSigPaper(
  key: SigPaperKey,
  rand: () => number = Math.random,
  recent: readonly (readonly string[])[] = [],
): SigItem[] {
  switch (key) {
    case "equity-macro":
      return equityMacroPaper(rand);
    case "quant":
      return generateSigQuantPaper(rand);
    case "equity-research":
      return equityResearchPaper(rand, recent);
    default:
      return [];
  }
}

/** Whether a value is a whole sitting of the given paper that the page can show and mark. */
export function isSigPaper(value: unknown, key: SigPaperKey): value is SigItem[] {
  return (
    Array.isArray(value) &&
    value.length === SIG_PAPERS[key].count &&
    value.every((item) => isSigItem(item))
  );
}
