import type { AndroidSymbol, SFSymbol } from 'expo-symbols';

import {
  CONDITION_OPTIONS,
  TMUA_LOGIC_ITEM_COUNT,
  TMUA_LOGIC_TOPIC_LABELS,
  type TmuaLogicItem,
  type TmuaLogicTopic,
} from './items';

/**
 * The copy around the drill, from simplytk.com/tmua-logic (src/routes/tmua-logic.tsx and
 * src/components/tmua-logic-drill.tsx on the website).
 */

export const TMUA_LOGIC_EYEBROW = 'TMUA practice';
export const TMUA_LOGIC_TITLE = 'TMUA Logic and Proof';
export const TMUA_LOGIC_SUBTITLE =
  'Paper 2 logic: conditionals, negation, counterexamples and flawed proofs.';
export const TMUA_LOGIC_LOBBY = `${TMUA_LOGIC_ITEM_COUNT} TMUA Paper 2 logic items in twenty minutes, easiest first.`;

/**
 * The example on the setup card: a necessary and sufficient item, the kind the notes on
 * logic say almost every TMUA paper has, with the direction people most often get the
 * wrong way round.
 */
export const EXAMPLE_ITEM: TmuaLogicItem = {
  topic: 'conditions',
  tier: 1,
  context: [
    'Let n be a positive integer, and consider the conditions',
    'P: n is a multiple of 4',
    'Q: n is even',
  ],
  statements: [],
  question: 'Which one of the following is true?',
  options: [...CONDITION_OPTIONS],
  answer: CONDITION_OPTIONS[2],
  explanation:
    'P is sufficient for Q when every n with P has Q: a multiple of 4 is 4k = 2(2k), which is even, so it is. P is necessary for Q when every n with Q has P: n = 2 is even but not a multiple of 4, so it is not.',
};

/** The lobby's list of conventions, with an icon each. */
export const LOBBY_CONVENTIONS: { icon: { ios: SFSymbol; android: AndroidSymbol }; text: string }[] = [
  { icon: { ios: 'arrow.triangle.merge', android: 'merge' }, text: '"Or" includes both.' },
  { icon: { ios: 'arrow.right', android: 'arrow_forward' }, text: '"A only if B" means "if A then B".' },
  { icon: { ios: 'arrow.left', android: 'arrow_back' }, text: '"A if B" means "if B then A".' },
  { icon: { ios: 'checkmark.circle', android: 'check_circle' }, text: 'No penalty for a wrong answer.' },
];

export type DrillNote = { title: string; paragraphs: string[] };

export const DRILL_NOTES: DrillNote[] = [
  {
    title: 'How it is scored',
    paragraphs: [
      `One point per correct item, out of ${TMUA_LOGIC_ITEM_COUNT}, and nothing off for a wrong answer, as in the TMUA. Every miss is shown afterwards with the answer and the reasoning.`,
      'Every item except the proof exercises is computed and checked against every case. The proof exercises are written by hand, each with line-by-line reasoning.',
    ],
  },
  {
    title: 'The conventions',
    paragraphs: [
      'These follow UAT-UK\'s own Notes on Logic and Proof. "Or" means one or the other or both. "If A then B" is false only when A is true and B is false. "A only if B" means "if A then B", and "A if B" means "if B then A". A is sufficient for B when "if A then B"; necessary when "if B then A". A counterexample to "if A then B" needs A true and B false. The contrapositive, "if not B then not A", always has the same truth as the statement; the converse, "if B then A", does not.',
    ],
  },
  {
    title: 'What it does not cover',
    paragraphs: [
      "This covers one part of Paper 2, not Paper 1 or the maths, and it is not a mock paper. Start with UAT-UK's free Notes on Logic and Proof and past papers.",
    ],
  },
];

/** UAT-UK's Notes on Logic and Proof (June 2025), the PDF itself, linked from esat-tmua.ac.uk/prepare. */
export const UAT_LOGIC_NOTES_PDF =
  'https://uat-wp.s3.eu-west-2.amazonaws.com/wp-content/uploads/2025/06/25160507/Notes_on_Logic_and_Proof_June2025.pdf';

/** UAT-UK's TMUA page with the past papers. */
export const UAT_TMUA_PAPERS_URL = 'https://esat-tmua.ac.uk/tmua-preparation-materials/';

/** The website's guides this page links to, opened as the app's native screens. */
export const RELATED_GUIDES: { title: string; path: string }[] = [
  { title: 'TMUA and ESAT guide', path: '/admissions-tests' },
  { title: 'Imperial guide', path: '/universities' },
];

export const NON_AFFILIATION =
  'simplytk is independent: it is not affiliated with, endorsed by or connected to Imperial College London, UAT-UK or UCAS. The practice questions here are original and are not real interview or test questions. TMUA is run by UAT-UK; all trade marks belong to their owners.';

/** The notice over a focused run, as the website's focus banner words it. */
export function focusNotice(topic: TmuaLogicTopic): string {
  return `Focused practice: ${TMUA_LOGIC_TOPIC_LABELS[topic].toLowerCase()}. Every other item is on this topic. Not counted toward your best.`;
}

/** The context lines that name a condition ("P: ...") are set in from the rest. */
export function isConditionLine(line: string): boolean {
  return /^[PQ]: /.test(line);
}

/** A labelled statement split into its label and its text: "II n is even" to ["II", "n is even"]. */
export function splitStatement(line: string): { label: string; text: string } {
  const [label, ...rest] = line.split(' ');
  return { label, text: rest.join(' ') };
}

/** The line under a finished run. */
export function resultLine(wrong: number, skipped: number): string {
  return `${wrong} wrong, ${skipped} skipped`;
}

/** The line under a missed item in the review. */
export function reviewVerdict(picked: string | null): string {
  return picked == null ? 'Skipped.' : `You picked ${picked}.`;
}
