// From the website (simplytk-mentor-hub src/lib/capp-style.ts), kept in step with it so the app
// and the site draw and mark the same way.
/* eslint-disable @typescript-eslint/array-type -- the site's style, kept so the copy stays a copy */
/**
 * Capp-Style Assessment: one sitting in the shape of the Cappfinity blended
 * assessment Rothschild & Co is reported to send, and of the strengths
 * assessments in the same family at HSBC, Lloyds and NatWest.
 *
 * What is reported. Candidates who sat the Rothschild & Co online assessment
 * in the 2025 and 2026 cycles describe three blocks in a fixed order: a
 * situational judgement block (workplace scenarios at the firm, answered by
 * ranking the responses from the one you would most likely do to the one you
 * would least likely do, or in older cycles by picking the most and least
 * likely of four), a behavioural block of about forty pairs of opposing
 * statements with a slider between them, and twelve numerical questions,
 * each on a chart or table on its own page. About 69 questions in all.
 * Rothschild says the assessment is not timed and quotes 30 to 45 minutes;
 * the instructions candidates quote say 69 questions, one sitting, allow 45
 * minutes. Cappfinity records the time taken and it feeds the result
 * alongside accuracy. Rothschild does not name its provider; the untimed,
 * slider-based, efficiency-scored profile is Cappfinity's, and some prep
 * sites still describe an older timed SHL version.
 *
 * What is ours. The firm, the day, every scenario and every slider pair are
 * written by simplytk and copy no published question. The key for the
 * situational items is our judgement, grounded in what Rothschild says it
 * looks for (communication, drive, sound judgement, executional excellence,
 * creativity, teamwork, numeracy) and the values it names (thoughtful,
 * creative, principled), and it is explained item by item. The sliders have
 * no key anywhere and none here: they are recorded, never scored, and the
 * readout at the end says where you sat and whether your two answers on the
 * same trait agreed, which is the thing Cappfinity is described as checking.
 * The numerical items reuse the generator and the checker behind Numerical
 * Reasoning, in Cappfinity's three answer styles: pick an option, type the
 * number, or rank the rows.
 *
 * Pure, and rand is injectable, so the server and the page draw the same
 * session from the same seed and a test can reproduce any run. See
 * docs/capp-style-assessment.md for the sources and the choices.
 */

import { freshestFirst } from "./bank-rotation";
import {
  formatCell,
  generateNumericalSession,
  generateNumericalTable,
  solveNumerical,
  type NumericalProblem,
  type NumericalTable,
} from "./numerical-reasoning";

/**
 * Seconds per run. The real assessment is untimed and recommends 45 minutes
 * for 69 questions; this run is 44 items, so forty minutes is a soft cap
 * that nobody working at the recommended pace meets. The run ends early
 * once the last item is answered.
 */
export const CAPP_DURATION = 2400;

/** Points for a scored item answered exactly as the key. */
export const CAPP_POINTS_PER_ITEM = 10;

/** Situational items per run: half ranked, half most and least. */
export const CAPP_SITUATIONAL_COUNT = 12;

/** Behavioural slider items per run: every pair in the bank, both phrasings. */
export const CAPP_BEHAVIOURAL_COUNT = 20;

/** Numerical items per run, the count candidates report. */
export const CAPP_NUMERICAL_COUNT = 12;

/** Items in an ordinary run, in the real assessment's block order. */
export const CAPP_SESSION_COUNT =
  CAPP_SITUATIONAL_COUNT + CAPP_BEHAVIOURAL_COUNT + CAPP_NUMERICAL_COUNT;

/** Items that carry points: everything but the sliders. */
export const CAPP_SCORED_COUNT = CAPP_SITUATIONAL_COUNT + CAPP_NUMERICAL_COUNT;

/** The most a run can be worth. A plausibility cap for the board, not a target. */
export const CAPP_MAX_SCORE = CAPP_SCORED_COUNT * CAPP_POINTS_PER_ITEM;

/** Responses on a ranked scenario. */
export const CAPP_RANK_COUNT = 5;

/** Responses on a most-and-least scenario. */
export const CAPP_MOST_LEAST_COUNT = 4;

/** Rows on a rank-the-rows numerical item. */
export const CAPP_RANK_ROWS = 4;

/** Slider positions run from 0 (fully left) to this (fully right). */
export const CAPP_SLIDER_MAX = 100;

/** Where a slider starts. Cappfinity's start in the middle and must be moved. */
export const CAPP_SLIDER_START = 50;

/**
 * How far apart, in slider points, the two answers on one trait can sit and
 * still be called consistent. A fifth of the scale: the difference between
 * "somewhat" and "quite", not between the two ends.
 */
export const CAPP_CONSISTENT_GAP = 20;

/** Separator between ids or labels in a submitted ranking. */
export const CAPP_SEPARATOR = ",";

export const CAPP_SECTIONS = ["situational", "behavioural", "numerical"] as const;
export type CappSection = (typeof CAPP_SECTIONS)[number];

export const CAPP_SECTION_LABELS: Record<CappSection, string> = {
  situational: "Situational judgement",
  behavioural: "Behavioural sliders",
  numerical: "Numerical questions",
};

/** The sections a focused run can be weighted toward: the scored ones. */
export const CAPP_FOCUS_SECTIONS: readonly CappSection[] = ["situational", "numerical"];

/** The fictional firm the day is set at. Never a real one. */
export const CAPP_FIRM = "Marlowe Hart";

/**
 * What tells one sitting in this family from another: the game it is
 * ranked under, the words on the page, and the banks it draws on. The drill
 * component takes one of these; everything the two runs share (counts,
 * clock, scoring, the numerical block) stays in the constants above.
 */
export interface CappVariant {
  /** The ranked game key, as the session and the board know it. */
  game: "capp_style" | "ey_style";
  /** The analytics event the drill fires. */
  event: "capp_style_game" | "ey_style_game";
  /** The heading on the drill. */
  title: string;
  /** Where the page lives, for the sign-in redirect and the focus links. */
  path: "/capp-style-assessment" | "/ey-style-assessment";
  /** The fictional firm the scenarios are set at. */
  firm: string;
  /** "a fictional advisory firm": follows the firm's name in the intro. */
  firmDescription: string;
  /** "over a day", "over a week": how long the scenarios span, for the intro. */
  span: string;
  /** "the Rothschild & Co online assessment": what the sitting is in the reported shape of. */
  modelledOn: string;
  /** What the firm says it looks for, for the behavioural readout. One sentence. */
  looksFor: string;
  banks: CappBanks;
}

/* -------------------------------------------------------------------------
 * Item shapes.
 * ---------------------------------------------------------------------- */

export interface CappResponse {
  /** "a" to "e". Stable across shuffles; the key and the answer use these. */
  id: string;
  text: string;
}

interface CappItemBase {
  id: string;
  section: CappSection;
  /**
   * The string the client submits for a correct answer, kept so every
   * problem carries its answer the way the other drills' do. Empty on a
   * slider, which has no right answer.
   */
  answer: string;
}

/** A scenario with five responses, ranked from most to least likely to do. */
export interface CappRankItem extends CappItemBase {
  kind: "rank";
  section: "situational";
  /** Clock time in the day, "08:50", for the page. */
  time: string;
  scenario: string;
  /** In the order the page shows them, shuffled per session. */
  responses: CappResponse[];
  /** Ids from most to least likely, our key. */
  key: string[];
  rationale: string;
}

/** A scenario with four responses; pick the most and the least likely. */
export interface CappMostLeastItem extends CappItemBase {
  kind: "mostLeast";
  section: "situational";
  time: string;
  scenario: string;
  responses: CappResponse[];
  /** Ids from most to least likely; only the ends are answered. */
  key: string[];
  rationale: string;
}

/**
 * A pair of opposing statements with a slider between them. No key: the
 * answer is the slider position, 0 to CAPP_SLIDER_MAX, recorded for the
 * readout and never scored.
 */
export interface CappSliderItem extends CappItemBase {
  kind: "slider";
  section: "behavioural";
  /** The trait both phrasings of a pair measure. */
  trait: string;
  left: string;
  right: string;
  /** Which end of this phrasing the trait's first pole sits on. */
  poleSide: "left" | "right";
}

export type CappPresentation = "table" | "chart";

/** A numerical question answered by picking one of five options. */
export interface CappPickItem extends CappItemBase {
  kind: "pick";
  section: "numerical";
  presentation: CappPresentation;
  problem: NumericalProblem;
}

/** The same question, answered by typing the number. */
export interface CappTypeItem extends CappItemBase {
  kind: "type";
  section: "numerical";
  presentation: CappPresentation;
  problem: NumericalProblem;
  /** The answer as a number in the units shown, "33200" for "£33,200". */
  number: number;
  /** The rounding the question asks for, in the same units. */
  step: number;
  /** "£", "$", "" : shown before the box. */
  prefix: string;
  /** "%", "m", "" : shown after the box. */
  suffix: string;
}

export const CAPP_ROW_MEASURES = ["profit", "growth", "margin", "perHead"] as const;
export type CappRowMeasure = (typeof CAPP_ROW_MEASURES)[number];

/** A table whose rows are ranked, highest first, on one computed measure. */
export interface CappRankRowsItem extends CappItemBase {
  kind: "rankRows";
  section: "numerical";
  table: NumericalTable;
  measure: CappRowMeasure;
  question: string;
  /** Row labels from highest to lowest, our key. Labels carry no commas. */
  key: string[];
  /** The computed figure per row, formatted, for the review. */
  figures: Record<string, string>;
  explanation: string;
}

export type CappItem =
  | CappRankItem
  | CappMostLeastItem
  | CappSliderItem
  | CappPickItem
  | CappTypeItem
  | CappRankRowsItem;

/** The section an item belongs to, for the readout. */
export function cappSection(item: CappItem): CappSection {
  return item.section;
}

/** Whether an item carries points. */
export function isScoredCappItem(item: CappItem): boolean {
  return item.kind !== "slider";
}

/* -------------------------------------------------------------------------
 * The situational bank.
 *
 * A day at Marlowe Hart, an independent advisory firm (M&A, debt advisory,
 * restructuring), seen by a junior on a deal team. Authored order is
 * scrambled relative to the key on purpose, so an unshuffled item gives
 * nothing away. Every rationale says why the top answer beats the runner up
 * and why the bottom one is last, because those are the comparisons people
 * get wrong.
 * ---------------------------------------------------------------------- */

export interface CappScenarioEntry {
  id: string;
  time: string;
  scenario: string;
  responses: string[];
  key: string[];
  rationale: string;
}

const RESPONSE_IDS: readonly string[] = ["a", "b", "c", "d", "e"];

const RANK_BANK: readonly CappScenarioEntry[] = [
  {
    id: "model-does-not-tie",
    time: "08:50",
    scenario:
      "You are checking a valuation model an analyst finished overnight before it goes to the director at ten. The year three cash flow does not tie to the sources sheet by about four per cent. The analyst is in a meeting until 9:45.",
    responses: [
      "Fix the link yourself, note the change in the model's change log, and tell the analyst when they are out.",
      "Flag it directly to the director so she knows before the meeting.",
      "Message the analyst now with the cell, the two figures and the sheet you traced it to, and keep checking the rest while you wait.",
      "Assume the sources sheet is stale and leave it; a four per cent gap in year three barely moves the valuation.",
      "Wait until 9:45 and raise it with the analyst in person, since the model is theirs.",
    ],
    key: ["c", "a", "e", "b", "d"],
    rationale:
      "One message with the specifics lets the analyst decide between meetings and costs nothing, and you keep checking meanwhile. Fixing it yourself is reasonable but changes someone else's model on a guess about which figure is right. Waiting loses most of the buffer before ten; going to the director skips the person who owns the model. Leaving a break in a model bound for a director is the one thing checking exists to prevent.",
  },
  {
    id: "client-asks-your-view",
    time: "11:10",
    scenario:
      "On a call with a client's finance director about a disposal, the director on your side is called away for a minute. The finance director asks you, directly, whether you think the buyer's offer is a good price.",
    responses: [
      "Say the offer looks attractive without going into detail, to keep the client reassured.",
      "Say that the team's view will come from the director, and offer to note the question so it is answered as soon as she is back.",
      "Give your honest view of the offer, since you have seen the model.",
      "Ask what is prompting the question, so the director has the context when she returns.",
      "Say you cannot comment and go quiet until the director returns.",
    ],
    key: ["b", "d", "e", "a", "c"],
    rationale:
      "Advice comes from the person accountable for it, and saying so warmly keeps the client looked after. Asking what prompted the question is thoughtful and nearly as good; it just presumes a little. Going quiet is safe and cold. Reassurance without detail is a view dressed up as manners. A junior giving a client a valuation opinion is the answer the firm cannot afford.",
  },
  {
    id: "two-directors-one-evening",
    time: "15:30",
    scenario:
      "Two directors on different deals each ask you, separately, for work by tomorrow morning: a set of trading comparables, and a first draft of a buyer list. Each will take about four hours and you have the evening.",
    responses: [
      "Do both quickly, to a rougher standard, so neither director is left with nothing.",
      "Ask the analyst on each deal whether the deadline is real before you say anything to the directors.",
      "Stay as late as it takes so that both arrive by the morning.",
      "Tell both directors, in one message each, what else you have on and by when, and ask which matters more if both cannot be done well.",
      "Do the comparables first because that director asked first, and send the buyer list whenever it is done.",
    ],
    key: ["d", "b", "c", "e", "a"],
    rationale:
      "Telling both early, with a specific question, lets seniors decide a priority that is theirs. Checking with the analysts whether the deadlines are real often resolves it and is a close second, but it delays saying anything. Staying late is drive, and it hides the collision until something slips. First come first served settles a commercial priority by timestamp. Two rough pieces of work is worse than one good one and a conversation.",
  },
  {
    id: "missing-comparable",
    time: "13:00",
    scenario:
      "Building a comparables set for tomorrow's pitch, you notice the set the team has used for this sector for two years omits a listed company that is a clear match. Including it would lower the median multiple.",
    responses: [
      "Raise it in the pitch prep meeting so the director hears the argument for the lower multiple directly.",
      "Leave the set as it is; the team has used it for two years and the client expects the higher number.",
      "Add the company, rerun the numbers, and send the analyst both versions with a line on why you think it belongs.",
      "Add it quietly so the numbers are right, without drawing attention to a change the day before a pitch.",
      "Mention it to the analyst in passing and let them decide whether to add it.",
    ],
    key: ["c", "a", "e", "d", "b"],
    rationale:
      "Sound judgement is challenging an assumption with the numbers attached and leaving the call with the team. Raising it in the meeting is thoughtful but slower, and puts the director on the spot without the rerun in front of her. A passing mention leaves the work undone. A silent change the day before a pitch surprises everyone at the worst moment. Keeping a number because the client likes it is the one you would not want to explain.",
  },
  {
    id: "friend-asks-the-deal",
    time: "12:30",
    scenario:
      "At lunch a friend who interns at another bank asks what you are working on. Your deal has a code name and is not public, and you know the target is a company the friend follows.",
    responses: [
      "Tell them the sector but not the name; the sector is not confidential.",
      "Say nothing about work and change the subject without explaining why.",
      "Tell them, since they work in the industry and would not repeat it.",
      "Say you are on a live project you cannot talk about, and ask about their week instead.",
      "Describe the deal without the name, since without it nobody could identify the company.",
    ],
    key: ["d", "b", "a", "e", "c"],
    rationale:
      "'Can't talk about it' is the norm in advisory and nobody is offended by it. Changing the subject works and is a little less straightforward. The sector alone is usually harmless, and it is a habit of edges. A description without the name is a puzzle a friend who follows the company will solve. Naming it is a breach however much you trust them.",
  },
  {
    id: "present-at-quarter-past",
    time: "16:45",
    scenario:
      "The director asks you to walk the team through the market update section you drafted, at the 17:15 internal meeting. You have never presented to the team, and one chart still has a data label you are not sure about.",
    responses: [
      "Present, and say up front that one label is being verified, then confirm it after the meeting.",
      "Ask the director to move the meeting to tomorrow so you can prepare properly.",
      "Present as it is and move past the chart quickly.",
      "Check the label now, fix it or take it out, and present the section with a one line summary of what each chart shows.",
      "Ask the analyst to present it instead, since they know the section better.",
    ],
    key: ["d", "a", "b", "e", "c"],
    rationale:
      "Thirty minutes is enough to check one label and prepare; that is executional excellence. Saying plainly that a figure is being verified is honest and close behind. Asking to move a team meeting costs everyone for a junior's nerves. Handing it to the analyst declines the opportunity you were given. Presenting a chart you doubt and hoping nobody asks is the risk.",
  },
  {
    id: "footnote-in-sent-deck",
    time: "18:20",
    scenario:
      "A deck went to the client two hours ago. Reading it again, you see that a footnote cites the wrong year for a revenue figure. The number itself is right.",
    responses: [
      "Send the client a corrected page yourself with a short apology.",
      "Tell the analyst now, with the page and the correction, and let them decide whether a corrected version goes.",
      "Say nothing; the number is right, and a corrected version would draw attention to the slip.",
      "Tell the director directly so she can decide, since it went under her name.",
      "Note it for the next version of the deck and mention it to the analyst in the morning.",
    ],
    key: ["b", "e", "d", "a", "c"],
    rationale:
      "The person who sent it decides, and they should know tonight in case the client calls. Leaving a footnote to the morning is defensible, but it takes a decision that is not yours. Going straight to the director skips the analyst who owns the deck. A junior emailing the client a correction is outside your role. Hoping nobody notices costs the most if they do.",
  },
  {
    id: "quiet-afternoon",
    time: "14:10",
    scenario:
      "Your deal is waiting on the client and you have nothing assigned for the afternoon. The rest of the team is busy.",
    responses: [
      "Keep a low profile; nobody has asked for anything and a quiet afternoon is rare.",
      "Read the last set of materials on your deal so you understand it better when it restarts.",
      "Tell the analyst you have capacity and ask what would help most, and read the last set of materials on your deal while you wait.",
      "Use the time for the compliance training modules you have to finish by month end.",
      "Walk round the floor asking directors on other deals whether they need a hand.",
    ],
    key: ["c", "b", "d", "e", "a"],
    rationale:
      "Capacity offered to the analyst who staffs you is the capacity that gets used. Reading in is nearly as good and needs nobody. Training is legitimate and hides the capacity. Asking directors round the floor skips the staffing route and interrupts people who are busy. Waiting to be noticed is not what drive looks like.",
  },
  {
    id: "buyer-list-from-old-deal",
    time: "10:20",
    scenario:
      "The analyst asks for a first draft buyer list for a mid-sized packaging company by end of day: 'the usual strategics and sponsors'. There is a buyer list from a packaging deal three years ago on the shared drive.",
    responses: [
      "Build the list from scratch from news and databases so nothing stale gets through.",
      "Start from the old list, check each name is still active, add anyone who has bought in the sector since, and note what you added and dropped.",
      "Ask the analyst which names they have in mind before starting.",
      "Send the old list with the date changed, since the analyst asked for the usual names.",
      "Start from the old list and add a short section of newer, less obvious buyers with a line on why each might be interested.",
    ],
    key: ["b", "e", "a", "c", "d"],
    rationale:
      "An old list is a head start, not an answer, and the note on what changed is what makes it reviewable. The section of less obvious buyers is real creativity and second only because the checked base comes first. From scratch is thorough and slow. Asking for names before doing anything hands the work back. Changing the date is the shortcut every director has caught once.",
  },
  {
    id: "colleague-behind-at-nine",
    time: "19:40",
    scenario:
      "The other intern on your desk is checking a long document and is visibly behind, with the analyst expecting it at nine. You have finished your own work.",
    responses: [
      "Tell the analyst the other intern is behind, so the deadline can be moved.",
      "Offer to take a section, agree how you will both mark comments, and tell the analyst the two of you are on it.",
      "Stay nearby and help only if they ask, so you do not step on their work.",
      "Leave them to it; it was assigned to them and the analyst will judge each of you on your own work.",
      "Offer to take a section and get on with it without telling the analyst, so they do not look bad.",
    ],
    key: ["b", "e", "c", "a", "d"],
    rationale:
      "Helping is teamwork, and telling the analyst lets them plan and know who checked what. Helping quietly is kind and keeps the analyst in the dark about the checking. Waiting to be asked wastes an hour. Reporting a colleague behind without offering help solves nothing. Leaving them to it is the answer the assessment is written to catch.",
  },
  // Added November 2026 to double the bank, so a sitting is not a repeat by the second run.
  {
    id: "profit-warning-overnight",
    time: "07:45",
    scenario:
      "On the way in you read that the client's main competitor issued a profit warning overnight. The pitch going to the client at ten calls that competitor the strongest in the sector, and the analyst who owns it is not in until nine.",
    responses: [
      "Mention it to the analyst when they arrive at nine, which still leaves an hour before the pitch goes.",
      "Leave the pitch as it is; one profit warning does not change the picture, and the client will have seen it.",
      "Rewrite the affected pages yourself so they are ready, and tell the analyst at nine what you changed.",
      "Email the director about it, since she is the one sending the pitch.",
      "Send the analyst a note now with the news and the pages it affects, and offer to draft new wording before nine.",
    ],
    key: ["e", "a", "c", "d", "b"],
    rationale:
      "A note before nine with the news and the pages it touches gives the pitch's owner the most time to decide. Raising it at nine is nearly as good and spends an hour you could have given them. Rewriting the pages yourself makes a call that is not yours; going to the director skips the analyst. Sending a pitch you know is out of date is the one that guarantees the client notices.",
  },
  {
    id: "axis-that-starts-at-eighty",
    time: "09:15",
    scenario:
      "The director's markup on the information memorandum asks you to start the axis of the revenue chart at £80m rather than zero, so that three years of four per cent growth 'reads as growth'. The memorandum goes to bidders on Friday.",
    responses: [
      "Make the change, mark the break in the axis clearly, and label each year with its growth rate.",
      "Keep the axis at zero, and explain in your reply that a shortened axis would mislead bidders.",
      "Make the change as asked; the figures are in the table underneath for anyone who checks them.",
      "Leave the axis at zero without mentioning it; the chart stays accurate and the director may not check.",
      "Make the change, and ask the director in your reply whether bidders might read the steeper line as faster growth than the four per cent it is.",
    ],
    key: ["a", "e", "c", "b", "d"],
    rationale:
      "With the break marked and the growth rates shown, a shortened axis is an ordinary choice, so doing what was asked honestly is the principled answer. Asking the director is thoughtful and close behind; it hands her a worry when the fix was yours. Relying on the table leaves the chart to mislead anyone who skims; refusing turns a fixable choice into a stand-off. Quietly ignoring a director's markup is the one that fails twice.",
  },
  {
    id: "journalist-on-the-desk-line",
    time: "10:05",
    scenario:
      "The desk phone rings while the team is in a meeting. A journalist says they have heard Marlowe Hart is running the sale of a listed company, one your team is in fact advising, and asks you to confirm it off the record.",
    responses: [
      "Say the firm does not comment and end the call politely; there is nothing more to it, and nothing has been confirmed.",
      "Deny it, so the rumour does not gather pace before anything is announced.",
      "Say you cannot comment, take their details for the press office, and tell the director after the meeting what they had heard.",
      "Put the call through to the firm's press office without saying anything else.",
      "Say you are only an intern and would not know about the firm's deals.",
    ],
    key: ["c", "d", "a", "e", "b"],
    rationale:
      "A journalist with the name means a possible leak, so the director needs to hear it today while the press office handles the call. Putting it straight through to the press office is right and a close second; the deal team finds out later. Ending with no comment wastes the warning; claiming to know nothing is a small lie read as a yes. Denying a true story is the one that will be remembered when the deal is announced.",
  },
  {
    id: "calendar-year-or-march",
    time: "11:30",
    scenario:
      "The analyst asked you this morning to show the target's figures on a calendar year basis. The director's markup, which has just arrived, uses the company's March year end throughout. The pages are due back to the director at two.",
    responses: [
      "Follow the director's markup, since she is more senior, and tell the analyst afterwards.",
      "Show the analyst the markup now, ask which basis to use, and carry on with the other pages meanwhile.",
      "Build both versions, so the director can choose at two.",
      "Email the director to say that her markup contradicts the analyst's instruction.",
      "Keep to the analyst's instruction, since they set the task, and leave the markup to them.",
    ],
    key: ["b", "c", "a", "d", "e"],
    rationale:
      "The analyst set the basis and probably had a reason, so one question with the markup attached settles it. Building both is safe and a fair second; it costs an hour and hands the team's choice to the director. Following the markup quietly may undo something the analyst knew; telling the director she has contradicted the analyst sets two seniors against each other. Ignoring a director's markup is the one that guarantees a page she did not ask for.",
  },
  {
    id: "figure-with-no-source",
    time: "13:40",
    scenario:
      "The analyst wants a source against every figure in the sector overview of a client board paper by three. One headline figure, a market size of £2.4bn, came from last year's paper unsourced, and an hour of looking has not found it.",
    responses: [
      "Cite last year's paper as the source, since that is where the figure came from.",
      "Swap in the nearest published estimate with its source, and tell the analyst what you changed.",
      "Take the figure out of the page, since nothing unsourced should go to a client.",
      "Tell the analyst now that this figure cannot be sourced, say where you looked, and offer the nearest published estimate instead.",
      "Leave the figure in without a source and finish the other thirty nine; one gap among forty figures is unlikely to be noticed by anyone.",
    ],
    key: ["d", "b", "c", "a", "e"],
    rationale:
      "A headline figure is the analyst's call, and telling them early with where you looked and an alternative ready makes it an easy one. Swapping in the published estimate is the right fix made without asking, so it comes second. Deleting it leaves a hole nobody chose; citing last year's paper is a source in form only. Leaving it unsourced in a page whose point is sourcing is the one that defeats the task.",
  },
  {
    id: "data-room-shows-the-wrong-folder",
    time: "14:50",
    scenario:
      "Checking the data room before the second round opens tomorrow, you notice that one bidder's user group can see the folder of another bidder's questions, with that bidder's name on it. The analyst who set up the access is on a train with patchy signal.",
    responses: [
      "Call the analyst, and if you cannot get through in a few minutes, tell the director which folder and which bidders.",
      "Check the access log first, so you can say whether anyone has opened the folder before you raise it.",
      "Leave it until the analyst is back; the second round has not opened, so nobody will be looking yet.",
      "Email the analyst the details so they can fix it once they have signal.",
      "Change the permissions yourself, since your login has the access to do it, and tell the analyst afterwards exactly what you changed.",
    ],
    key: ["a", "e", "d", "b", "c"],
    rationale:
      "A bidder seeing another's questions is a live problem, so it goes to the owner now, or the director if they cannot be reached. Fixing the permissions yourself is fast and a close second; it changes a setting you do not own and leaves the director unaware. An email waits on a train's signal; checking the log first delays the fix. Assuming nobody is looking yet is the one that bets the process on it.",
  },
  {
    id: "edits-in-the-old-version",
    time: "15:55",
    scenario:
      "You have spent an hour making the director's changes to a deck, then notice that the analyst saved a newer version in another folder at lunchtime, with changes of their own. The director wants the deck at five.",
    responses: [
      "Send the director your version at five, since it has all of her changes, and mention the other version to the analyst afterwards.",
      "Copy your changes into the newer version yourself, and send that to the director at five.",
      "Ask the director which version she would like to see.",
      "Carry on in your version and leave the analyst to merge the two before five.",
      "Tell the analyst now, agree which file is the master, and move your changes across to it.",
    ],
    key: ["e", "b", "c", "d", "a"],
    rationale:
      "Agreeing the master with the analyst before moving anything means no work is lost and you still own the merge. Moving your changes across yourself is close behind; it may clash with edits the analyst is still making. Asking the director hands her a filing question; leaving the analyst to merge is ownership in reverse. Sending a deck you know lacks the analyst's changes is the one that puts a known gap in front of her.",
  },
  {
    id: "pitch-books-out-of-order",
    time: "17:40",
    scenario:
      "The printed books for a dinner pitch at seven have just arrived. Flicking through one, you see that two pages are in the wrong order in every copy. The director leaves for the dinner at half past six.",
    responses: [
      "Ask the print room for a full reprint, even though it may not arrive before half past six.",
      "Tell the director now, and offer to swap the pages by hand in every copy before she leaves.",
      "Leave them as they are; the director knows the deck well and can talk through the pages in any order at dinner.",
      "Swap the pages by hand in every copy, and tell the director once they are done.",
      "Put a note in each book saying that two pages are in the wrong order.",
    ],
    key: ["b", "d", "a", "e", "c"],
    rationale:
      "The director needs to know before she leaves with the books, and an offer to fix them means she hears the problem and the solution together. Fixing them first is nearly as good; she is unaware if the job overruns. A reprint may not arrive in time; a note in each book points out a mistake instead of fixing it. Sending the books out of order is the one that looks careless in front of a client.",
  },
  {
    id: "initials-on-the-checking-log",
    time: "18:55",
    scenario:
      "Before a deck goes to the director, the analyst asks you to initial the checking log against the pages you checked. You checked every page except the last five appendix pages, which you ran out of time for.",
    responses: [
      "Initial every page; the appendix is mostly standard tables carried over from the last deck, and you have checked everything that matters.",
      "Initial the pages you checked, leave the last five blank, and say nothing; the log speaks for itself.",
      "Initial every page, and check the last five quickly after the deck has gone.",
      "Initial the pages you checked, and tell the analyst the last five are unchecked and how long they would take.",
      "Tell the analyst you have not finished, and ask for twenty more minutes before you initial anything.",
    ],
    key: ["d", "e", "b", "c", "a"],
    rationale:
      "A checking log is worth only the truth it records, so initialling what you checked and saying what is left gives the analyst the facts. Asking for twenty more minutes is honest and close behind; it holds up the pages that are done. Silent blanks are easy to miss; initialling now and checking later makes the log wrong when it matters. Initialling pages you have not checked is the one that turns a gap into a false record.",
  },
  {
    id: "cover-for-the-other-intern",
    time: "20:30",
    scenario:
      "The other intern on your desk has finished their work and is leaving for a friend's birthday. They ask you, if the analyst comes looking, to say they are on a call in a meeting room.",
    responses: [
      "Agree; it is a small favour and their work is done.",
      "Tell the analyst yourself that they have left, so nobody waits on them.",
      "Say you would rather not, and suggest they tell the analyst themselves that they are heading off.",
      "Agree, and if asked say only that they have stepped out, which is true.",
      "Say nothing either way, and answer honestly if the analyst asks.",
    ],
    key: ["c", "e", "b", "d", "a"],
    rationale:
      "Declining the cover story while pointing them to a better route keeps you honest and your colleague out of trouble. Answering truthfully if asked is honest and close behind; it lets your colleague walk into a question you could have helped them avoid. Telling the analyst unprompted does your colleague no favours; 'stepped out' is a true phrase chosen to mislead. Agreeing to the story is the one that makes their early night your lie.",
  },
];

const MOST_LEAST_BANK: readonly CappScenarioEntry[] = [
  {
    id: "director-quotes-a-higher-multiple",
    time: "09:30",
    scenario:
      "In pitch prep the director quotes a sector EV to EBITDA multiple that is higher than the figure in the comparables you built yesterday. You are fairly sure yours is right.",
    responses: [
      "Correct the director in the meeting with your figure and the reason for the difference.",
      "Let it go; the director will have a source, and a junior's comparables are not the last word.",
      "Say, briefly, that the set you ran yesterday came out lower and offer to check which figure is current after the meeting.",
      "Say nothing in the meeting and send the director your figure afterwards.",
    ],
    key: ["c", "d", "a", "b"],
    rationale:
      "A number is a number, and a brief flag with an offer to reconcile gives the director the choice without a debate. Sending it afterwards is honest and a little late if the multiple goes into the deck. Correcting a director in front of the team is right in substance and wrong in form. Letting it go because of seniority is the answer sound judgement rules out.",
  },
  {
    id: "placeholder-assumptions",
    time: "15:00",
    scenario:
      "An analyst under pressure tells you to paste last quarter's working capital assumptions into the new model 'for now', so the outputs are ready for the director's review, and to update them later.",
    responses: [
      "Do it as asked; the analyst owns the model and said they will be updated.",
      "Refuse, since a model with stale assumptions should not go to a director.",
      "Do it, and add a visible note on the assumptions sheet saying they are last quarter's placeholders, so the director sees it.",
      "Ask the analyst whether the director will know they are placeholders, and suggest labelling them.",
    ],
    key: ["c", "d", "a", "b"],
    rationale:
      "Doing the job the way that keeps it honest is executional excellence: the placeholders go in, labelled. Asking and suggesting the label is close behind and one step slower. Doing it without the label does the job and leaves a trap. Refusing a reasonable, temporary instruction is the least likely thing a good junior does.",
  },
  {
    id: "duplicate-data-request",
    time: "11:45",
    scenario:
      "An analyst asks you to send a data request list to the client, copying the director. One item on the list asks for information the client sent last week.",
    responses: [
      "Send it exactly as given; it is the analyst's list.",
      "Check with the analyst before sending, since the item might be a deliberate re-request.",
      "Send it as given and add a line to the client apologising for any duplication.",
      "Remove the duplicate, send the list, and tell the analyst what you dropped and why.",
    ],
    key: ["b", "d", "c", "a"],
    rationale:
      "A client email carries the firm's name, and both a repeated request and a dropped one look careless; the check takes a minute. Dropping it and saying so is fast and transparent, but decides for the analyst. Sending a known duplicate with an apology is odd. Sending something you know is wrong is the bottom.",
  },
  {
    id: "md-at-the-cohort-lunch",
    time: "12:45",
    scenario:
      "At a lunch for the intern cohort, a managing director you would like to work with is talking to a group about a deal in the news. You know a little about the company.",
    responses: [
      "Wait until the managing director is free and introduce yourself with your name and team.",
      "Stay with the other interns; the lunch is for the cohort, and senior people remember pushy juniors.",
      "Join the group, listen, and ask one question about the deal when there is a gap.",
      "Join the group and share what you know about the company, to show you have done your reading.",
    ],
    key: ["c", "a", "d", "b"],
    rationale:
      "A question is the easiest thing to add to someone else's conversation and it is remembered. An introduction once she is free is fine and forgettable. Sharing what you know is a fair instinct that comes out as performing. Avoiding a senior person in case you seem pushy is the wrong reason to do anything.",
  },
  {
    id: "the-danish-one",
    time: "09:05",
    scenario:
      "The director's message says: 'can you get me the numbers on the Danish one before the call'. You do not know which company, which numbers or which call, and she is on a flight for two hours.",
    responses: [
      "Wait for the director to land and ask her directly.",
      "Search the deal folders for anything Danish and prepare a summary of everything you find.",
      "Ask the analyst on the team, who will probably know all three, and start on what they say.",
      "Reply with your best guess of what is wanted and start on it, so the answer is waiting when she lands.",
    ],
    key: ["c", "d", "b", "a"],
    rationale:
      "The analyst almost certainly knows, and asking early is what a good junior does. A best guess stated in a reply is a reasonable second: she can correct it when she lands. Summarising everything Danish is effort without a target. Waiting two hours is the one answer that guarantees nothing is ready.",
  },
  {
    id: "sign-wrong-at-eleven",
    time: "23:05",
    scenario:
      "At home, you realise that a growth rate you keyed into the model you sent the analyst at nine has the sign wrong. The analyst said they would review it first thing.",
    responses: [
      "Tell the analyst in the morning when you are both in.",
      "Fix it now, send a corrected file, and say what changed.",
      "Fix it first thing in the morning before the analyst starts, and say nothing.",
      "Message the analyst now with the cell and the fix, so they see it before they open the model.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "Correcting it and saying what changed is the complete version; the message alone is nearly as good, and either beats the morning. Telling them in the morning works only if you are certain to be in first. Quietly fixing a mistake in work someone is about to review is the one thing not to do.",
  },
  {
    id: "credit-goes-to-the-analyst",
    time: "17:30",
    scenario:
      "In the team meeting the director thanks the analyst for a piece of analysis that you did most of. The analyst says nothing.",
    responses: [
      "Say nothing in the meeting, and mention it to the analyst afterwards, lightly, so they know you noticed.",
      "Correct the record in the meeting: you did most of that.",
      "Say nothing at all; the analyst knows who did it, and credit follows the work over time.",
      "Say nothing in the meeting, and ask the analyst later whether you could present the next piece yourself.",
    ],
    key: ["c", "d", "a", "b"],
    rationale:
      "The analyst knows, and in a small team credit follows the work; it is teamwork to let it. Asking to present the next piece is drive done well and a close second. A pointed word afterwards is the same complaint made quietly. Claiming it in the meeting is right on the facts and costs more than the credit is worth.",
  },
  {
    id: "cfo-emails-you-directly",
    time: "16:00",
    scenario:
      "The client's chief financial officer emails you directly, with the analyst copied, asking for a version of the analysis with an extra scenario by nine tomorrow. The analyst is in a meeting until six.",
    responses: [
      "Reply that it will be done by nine and start building it.",
      "Reply confirming receipt and that the team will come back on timing, tell the analyst as soon as they are out, and start on the scenario.",
      "Wait for the analyst to come out before doing anything; you should not correspond with the chief financial officer.",
      "Start building the scenario without replying, so there is something to show the analyst at six.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "An acknowledgement commits the firm to nothing and keeps the client warm, and starting means the analyst has something at six. Starting without replying is productive and leaves the client wondering. Promising nine is a promise you cannot make. Doing nothing for two hours leaves the client and the analyst both worse off.",
  },
  {
    id: "sixty-pages-when-tired",
    time: "20:15",
    scenario:
      "You have been in since half past seven. The analyst asks you to check a sixty page information memorandum tonight for numbers that do not tie. You are tired and know your checking will be worse than usual.",
    responses: [
      "Do it tonight; it is the job, and saying you are tired looks weak.",
      "Say so, and suggest doing the numbers pages tonight and the rest first thing, or ask whether the deadline allows the morning.",
      "Say you cannot do it tonight and go home.",
      "Do it tonight at a lighter pass, and say it was not a full check.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "A check that misses things is worse than no check, and saying so with a plan is the thoughtful version of hard work. A lighter pass flagged as such is honest and second. Pushing through in silence is resilience pointed the wrong way. Going home without an alternative leaves the analyst with nothing.",
  },
  {
    id: "half-formed-idea",
    time: "14:30",
    scenario:
      "In a brainstorm for a pitch to a family-owned retailer, the director asks what else the firm could offer beyond the sale process being discussed. You have one idea about a refinancing angle from the company's accounts, not fully thought through.",
    responses: [
      "Wait to see whether anyone more senior raises it first.",
      "Offer the idea in a sentence, say what in the accounts prompted it, and that you have not worked it through.",
      "Present it confidently as a recommendation; brainstorms reward conviction.",
      "Keep it to yourself until you have checked it properly, then send it to the analyst afterwards.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "A brainstorm is the one place a half-formed idea belongs, and saying what prompted it lets others build on it. Checking first and sending it later is careful and loses the room. Waiting for someone senior is how good ideas go unsaid. Overstating a hunch as a recommendation is the one that costs credibility.",
  },
  // Added November 2026 to double the bank, so a sitting is not a repeat by the second run.
  {
    id: "same-slip-twice",
    time: "08:05",
    scenario:
      "The analyst's first email of the day sends back a page you formatted last night, with the same error in the chart labels that they corrected for you yesterday. The page goes to the director at ten.",
    responses: [
      "Fix it, say in a line that you have made the same slip twice, and add the point to your own checklist so it does not recur.",
      "Fix it, and mention that the house style guide is unclear on that point.",
      "Fix it and send it back without comment; the analyst will see it is done.",
      "Apologise at length, so the analyst knows you take it seriously.",
    ],
    key: ["a", "c", "d", "b"],
    rationale:
      "Owning a repeated slip in a line and fixing its cause, not just the page, is what turns feedback into better work. Fixing it without comment is fine and second; the analyst has no reason to think it will not happen a third time. A long apology costs the analyst more time than the slip did. Blaming the style guide for a point you were corrected on yesterday is the one that tells the analyst the feedback did not land.",
  },
  {
    id: "the-letter-in-german",
    time: "10:35",
    scenario:
      "A bidder's letter arrives in German, and the director, who knows you took German at school, asks you to summarise its key terms within the hour. You can follow most of it, but not the legal wording in two paragraphs.",
    responses: [
      "Summarise the letter and leave out the two paragraphs, since the main terms are clear.",
      "Tell the director now that two paragraphs are beyond your German, and ask whether she wants a summary of the rest while a translation is found.",
      "Run the two paragraphs through a free online translator and include them in your summary.",
      "Summarise what you are confident of, mark the two paragraphs as needing a proper translation, and say so when you send it.",
    ],
    key: ["d", "b", "a", "c"],
    rationale:
      "Doing the part you can and naming the part you cannot gives the director a useful summary with an honest limit. Asking first is as honest and close behind; it spends the hour on a question whose answer is almost certainly yes. Leaving the paragraphs out silently makes the summary look complete. Pasting a bidder's letter into a free translator is the one that adds a breach to a guess.",
  },
  {
    id: "enterprise-value-in-five-minutes",
    time: "11:50",
    scenario:
      "The director is joining a call with a bidder in five minutes and asks you for the latest enterprise value from the model. You are halfway through updating it for new net debt figures, so the outputs currently mix old and new inputs.",
    responses: [
      "Tell her you cannot give a number until the update is finished.",
      "Give her yesterday's checked figure, say it predates the net debt update, and say which way the update will move it.",
      "Give her the figure the model shows now, since it is the most recent.",
      "Ask the analyst, who may have a figure to hand, and pass on whatever they say.",
    ],
    key: ["b", "d", "a", "c"],
    rationale:
      "A checked figure with its date and the direction of change is the most useful thing to take into a call, and honest about what it is. Asking the analyst is second; it spends minutes she does not have. Saying you cannot give one leaves her with nothing. A half-updated figure given as the latest is the one that could reach a bidder wrong.",
  },
  {
    id: "a-sector-nobody-knows",
    time: "12:20",
    scenario:
      "At the team meeting the director asks whether anyone has time to look into a sector the firm has never worked in, ahead of a possible pitch next month. You find the sector interesting and have a few spare hours this week, but not many.",
    responses: [
      "Stay quiet; your deal work comes first and someone with more experience will pick it up.",
      "Volunteer, and let your deal work slip a little this week to make room for it.",
      "Tell the director after the meeting that you are interested, and ask what she would want.",
      "Volunteer, say how many hours you can give it this week, and suggest a short first piece by Friday.",
    ],
    key: ["d", "c", "a", "b"],
    rationale:
      "Volunteering with an honest account of your time and a small first piece is drive with the judgement to make it land. Raising it after the meeting is close behind; it lets the moment in the room pass. Staying quiet protects the deal work and misses an opening. Letting committed work slip for something more interesting is the one that trades a promise for a preference.",
  },
  {
    id: "actions-nobody-owns",
    time: "13:05",
    scenario:
      "A call with the client's finance team ends with three follow-ups agreed: a revised timetable, a note of the bidders' questions so far, and a date for the next call. Nobody said who would do what, and the analyst has gone straight into another meeting.",
    responses: [
      "Send the analyst a note listing the three actions, offering to take two and asking who has the third.",
      "Wait for the analyst to come out and hand the actions out.",
      "Email the client to confirm all three actions and say the team will come back on each of them by Friday at the latest.",
      "Start on the revised timetable, since it is the one you know how to do.",
    ],
    key: ["a", "d", "b", "c"],
    rationale:
      "Actions nobody owns are the ones that slip, and a note that lists them and volunteers for two turns a loose end into a plan. Starting on one is ownership and second; it leaves the other two where they were. Waiting costs the afternoon and nothing worse. Writing to the client with a date nobody agreed is the one that commits the firm on your say-so.",
  },
  {
    id: "the-bidder-has-withdrawn",
    time: "14:20",
    scenario:
      "The director asks you to draft, for her to review, an email telling the client that the bidder they preferred has withdrawn from the process. The client's chief executive was keen on that bidder and will be disappointed.",
    responses: [
      "Open with the progress on the other bids and bring the withdrawal in further down, to soften the blow.",
      "Write two versions, one plain and one gentler, and let the director choose.",
      "Put the news in the first line, then the bidder's reason, the effect on the timetable and the options from here.",
      "Leave out the reason the bidder gave, which was critical of the client's management, so the email does not add to the disappointment.",
    ],
    key: ["c", "b", "a", "d"],
    rationale:
      "Bad news reads best first and plainly with what happens next, and a clear draft is what a director setting the tone herself needs. Two versions is thoughtful and close behind; one good draft would do. Burying the withdrawal makes the client hunt for the point. Leaving out the bidder's reason is the one that keeps from a client something it needs to know about its own sale.",
  },
  {
    id: "when-you-get-a-chance",
    time: "15:10",
    scenario:
      "The analyst asks you for a list of precedent transactions in the sector 'when you get a chance'. You already have two pieces of work due today, and the list would take most of an evening.",
    responses: [
      "Do it tonight after the other two, so it is waiting in the morning.",
      "Start on it now, in case it is more urgent than it sounds.",
      "Leave it until the other two are done and the week is quieter.",
      "Ask when they need it and where it sits against your two pieces due today, then plan around the answer.",
    ],
    key: ["d", "a", "c", "b"],
    rationale:
      "'When you get a chance' can mean tonight or next week, and one question about timing turns a vague request into a plan. Doing it tonight is drive and second; it may spend an evening on something needed on Friday. Leaving it for a quieter week guesses the other way. Starting now in case is the one that risks two real deadlines for an imagined one.",
  },
  {
    id: "wrong-figure-on-the-call",
    time: "16:35",
    scenario:
      "On a call with the client's finance team, the director asks you to read out the net debt figure from the model. A minute later, while the call carries on, you realise you read it from the prior year column.",
    responses: [
      "Say on the call, at the next pause, that you read the wrong column and give the correct figure.",
      "Message the director now with the correct figure, so she can decide.",
      "Say nothing; the right figure will be in the materials the client receives tomorrow.",
      "Wait until the call ends and tell the director then.",
    ],
    key: ["a", "b", "d", "c"],
    rationale:
      "You gave the figure, so correcting it at the next pause is the quickest way to stop the client leaving with it. A message to the director is honest and close behind; it asks her to act on it mid-call. Waiting until the end lets the wrong number shape the discussion. Leaving it to tomorrow's materials is the one that hopes the client notices the difference rather than the mistake.",
  },
  {
    id: "signing-in-her-holiday",
    time: "17:55",
    scenario:
      "Drafting the deal timetable for tomorrow's client meeting, you notice that the proposed signing week is the week the client's chief financial officer said, on yesterday's call, that she would be on holiday.",
    responses: [
      "Raise it in tomorrow's meeting, so the client can decide on the spot.",
      "Leave it; the client will point it out if it is a problem.",
      "Flag it to the analyst, pointing to yesterday's call notes, and suggest another week.",
      "Move the signing a week later in the draft yourself, since the dates are only proposed and can be changed again.",
    ],
    key: ["c", "d", "a", "b"],
    rationale:
      "Catching a clash before the client does is the point of drafting carefully, and a flag with the source and a suggestion is a minute's fix for the analyst. Moving the date yourself is second; the timetable may hang on dates you cannot see. Raising it in the meeting looks as though nobody listened. Leaving it for the client to spot is the one that guarantees they do.",
  },
  {
    id: "a-better-chart-after-final",
    time: "21:40",
    scenario:
      "The pitch book is final and goes to print at nine tomorrow. Reading it once more, you think a different chart on page four would make the main argument much clearer, and you could build it in half an hour.",
    responses: [
      "Change the chart in the final version yourself tonight, since it is clearly an improvement and the book is not yet printed.",
      "Build it, and send the analyst a short note with the new chart and why, leaving it to them whether it goes in.",
      "Email the director tonight with the idea, since it is her pitch.",
      "Mention it to the analyst first thing tomorrow, with a sketch, before the book goes to print.",
    ],
    key: ["b", "d", "c", "a"],
    rationale:
      "A late idea is welcome when it arrives finished and leaves the decision with the owner, as a built chart and a short note do. Raising it first thing is the same idea with less time before nine, so it comes second. Going to the director skips the analyst who owns the book. Changing a final document without telling anyone is the one that turns a good idea into a surprise at the printer.",
  },
];

/* -------------------------------------------------------------------------
 * The behavioural bank.
 *
 * Ten traits, two phrasings each. The two phrasings put the trait's first
 * pole on opposite ends, so agreeing with both is not the same as leaving
 * the slider where it was. Nothing here is scored; the readout says where
 * the two answers on each trait sat and how far apart they were.
 * ---------------------------------------------------------------------- */

export interface CappTrait {
  key: string;
  /** The first pole, in a few words. */
  poleA: string;
  /** The second pole. */
  poleB: string;
  phrasings: { left: string; right: string; poleSide: "left" | "right" }[];
}

export const CAPP_TRAITS: readonly CappTrait[] = [
  {
    key: "collaboration",
    poleA: "Working through others",
    poleB: "Own expertise and recognition",
    phrasings: [
      {
        left: "I get more done when I am building relationships and pulling people in.",
        right: "I get more done when I can focus on my own work and be known for it.",
        poleSide: "left",
      },
      {
        left: "I would rather be recognised for what I know than for how I bring people together.",
        right: "I would rather be known as the person who makes a team work.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "detail",
    poleA: "Detail first",
    poleB: "Big picture first",
    phrasings: [
      {
        left: "I check every figure before I trust a conclusion.",
        right: "I look for the story first and check the figures that matter to it.",
        poleSide: "left",
      },
      {
        left: "I am happiest when I can see the whole picture, even with some detail missing.",
        right: "I am uneasy presenting anything I have not checked line by line.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "ambiguity",
    poleA: "Comfortable with ambiguity",
    poleB: "Wants a clear brief",
    phrasings: [
      {
        left: "I can start on a task before I know exactly what is wanted.",
        right: "I want clear instructions before I begin.",
        poleSide: "left",
      },
      {
        left: "I prefer a brief that spells out what good looks like.",
        right: "I would rather be given a problem than a set of instructions.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "pace",
    poleA: "Moves fast",
    poleB: "Takes time",
    phrasings: [
      {
        left: "I would rather send something good now than something perfect later.",
        right: "I would rather take longer and get it right the first time.",
        poleSide: "left",
      },
      {
        left: "I take my time; speed is where mistakes come from.",
        right: "I work quickly and fix things as I go.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "initiative",
    poleA: "Acts without being asked",
    poleB: "Waits for direction",
    phrasings: [
      {
        left: "When I see something that needs doing, I do it.",
        right: "When I see something that needs doing, I check that it is mine to do.",
        poleSide: "left",
      },
      {
        left: "I wait to be asked rather than step on someone else's work.",
        right: "I would rather act and apologise than wait and be told.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "pressure",
    poleA: "Energised by pressure",
    poleB: "Prefers a steady pace",
    phrasings: [
      {
        left: "Deadlines bring out my best work.",
        right: "I do my best work when there is time to think.",
        poleSide: "left",
      },
      {
        left: "I prefer a steady pace to a series of crunches.",
        right: "I feel most alive when a lot is due at once.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "challenge",
    poleA: "Challenges assumptions",
    poleB: "Defers to experience",
    phrasings: [
      {
        left: "If I think a senior person is wrong, I say so.",
        right: "If a senior person says it, they usually have a reason I cannot see.",
        poleSide: "left",
      },
      {
        left: "Experience usually beats a junior's instinct.",
        right: "A number is a number, whoever quoted it.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "novelty",
    poleA: "New approaches",
    poleB: "Proven methods",
    phrasings: [
      {
        left: "I like to find a new way to do a task.",
        right: "I like to do a task the way it has worked before.",
        poleSide: "left",
      },
      {
        left: "The tried and tested approach is tried and tested for a reason.",
        right: "I get restless doing something the way it has always been done.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "persuasion",
    poleA: "Enjoys winning people round",
    poleB: "Lets the analysis speak",
    phrasings: [
      {
        left: "I enjoy persuading people of a view.",
        right: "I would rather the analysis did the persuading.",
        poleSide: "left",
      },
      {
        left: "I present the facts and let people decide.",
        right: "Part of the job is winning people round.",
        poleSide: "right",
      },
    ],
  },
  {
    key: "learning",
    poleA: "Learns by doing",
    poleB: "Learns by studying first",
    phrasings: [
      {
        left: "I learn a new tool by using it.",
        right: "I learn a new tool by reading about it first.",
        poleSide: "left",
      },
      {
        left: "I want to understand how something works before I use it.",
        right: "I pick things up as I go.",
        poleSide: "right",
      },
    ],
  },
];

/* -------------------------------------------------------------------------
 * Issued banks.
 * ---------------------------------------------------------------------- */

export function toRankItem(entry: CappScenarioEntry): CappRankItem {
  return {
    kind: "rank",
    id: `sjt-${entry.id}`,
    section: "situational",
    time: entry.time,
    scenario: entry.scenario,
    responses: entry.responses.map((text, index) => ({ id: RESPONSE_IDS[index], text })),
    key: [...entry.key],
    answer: entry.key.join(CAPP_SEPARATOR),
    rationale: entry.rationale,
  };
}

export function toMostLeastItem(entry: CappScenarioEntry): CappMostLeastItem {
  return {
    kind: "mostLeast",
    id: `sjt-${entry.id}`,
    section: "situational",
    time: entry.time,
    scenario: entry.scenario,
    responses: entry.responses.map((text, index) => ({ id: RESPONSE_IDS[index], text })),
    key: [...entry.key],
    answer: [entry.key[0], entry.key[entry.key.length - 1]].join(CAPP_SEPARATOR),
    rationale: entry.rationale,
  };
}

/** The ranked scenarios as issued items, authored order, nothing shuffled. */
export const CAPP_RANK_BANK: readonly CappRankItem[] = RANK_BANK.map(toRankItem);

/** The most-and-least scenarios as issued items. */
export const CAPP_MOST_LEAST_BANK: readonly CappMostLeastItem[] =
  MOST_LEAST_BANK.map(toMostLeastItem);

/** Every phrasing of every trait as an issued slider item, trait by trait. */
export function toSliderItems(traits: readonly CappTrait[]): CappSliderItem[] {
  return traits.flatMap((trait) =>
    trait.phrasings.map((phrasing, index) => ({
      kind: "slider" as const,
      id: `beh-${trait.key}-${index + 1}`,
      section: "behavioural" as const,
      trait: trait.key,
      left: phrasing.left,
      right: phrasing.right,
      poleSide: phrasing.poleSide,
      answer: "",
    })),
  );
}

/** Every slider phrasing as an issued item, trait by trait. */
export const CAPP_SLIDER_BANK: readonly CappSliderItem[] = toSliderItems(CAPP_TRAITS);

/**
 * The authored material one sitting draws on. The Rothschild-shaped run
 * uses the banks above; a variant in the same family (see ey-style.ts)
 * supplies its own scenarios and traits and shares everything else: the
 * item shapes, the scoring, the numerical generator and the drill.
 */
export interface CappBanks {
  rank: readonly CappRankItem[];
  mostLeast: readonly CappMostLeastItem[];
  traits: readonly CappTrait[];
  sliders: readonly CappSliderItem[];
}

export const CAPP_BANKS: CappBanks = {
  rank: CAPP_RANK_BANK,
  mostLeast: CAPP_MOST_LEAST_BANK,
  traits: CAPP_TRAITS,
  sliders: CAPP_SLIDER_BANK,
};

export const CAPP_VARIANT: CappVariant = {
  game: "capp_style",
  event: "capp_style_game",
  title: "Capp-Style Assessment",
  path: "/capp-style-assessment",
  firm: CAPP_FIRM,
  firmDescription: "a fictional advisory firm",
  span: "over a day",
  modelledOn: "the Rothschild & Co online assessment",
  looksFor:
    "Rothschild says it looks for communication, drive, sound judgement, executional excellence, creativity, teamwork and numeracy, and nobody publishes how a profile is matched.",
  banks: CAPP_BANKS,
};

/* -------------------------------------------------------------------------
 * Scoring.
 * ---------------------------------------------------------------------- */

/** Split a submitted ranking into ids, or null when it is not a permutation of `expected`. */
function parsePermutation(expected: readonly string[], answer: unknown): string[] | null {
  if (typeof answer !== "string" || answer.length > 200) return null;
  const parts = answer.split(CAPP_SEPARATOR).map((part) => part.trim());
  if (parts.length !== expected.length) return null;
  const seen = new Set<string>();
  for (const part of parts) {
    if (!expected.includes(part) || seen.has(part)) return null;
    seen.add(part);
  }
  return parts;
}

/** The sum of absolute rank differences between two orderings of the same ids. */
export function cappRankingDistance(key: readonly string[], order: readonly string[]): number {
  let total = 0;
  key.forEach((id, rank) => {
    total += Math.abs(order.indexOf(id) - rank);
  });
  return total;
}

/** The largest distance a permutation of n items can have from another: the reverse. */
export function cappMaxDistance(count: number): number {
  return Math.floor((count * count) / 2);
}

/**
 * Points on a distance scale: full marks for the key's order, nothing for
 * its reverse, a straight line between, rounded. Over five responses the
 * ladder is 10, 8, 7, 5, 3, 2, 0; over four it is 10, 8, 5, 3, 0, the same
 * scale the Situational Strengths drill uses. Our scale; no provider
 * publishes one.
 */
function distancePoints(key: readonly string[], order: readonly string[]): number {
  const max = cappMaxDistance(key.length);
  if (max === 0) return CAPP_POINTS_PER_ITEM;
  const fraction = 1 - cappRankingDistance(key, order) / max;
  return Math.round(CAPP_POINTS_PER_ITEM * Math.max(0, Math.min(1, fraction)));
}

/**
 * Points for one end of a most-and-least answer, by how far down the key the
 * pick sits from the end it was meant to be: five for the key's own end,
 * three for the next one in, one for the one after, nothing beyond.
 */
const MOST_LEAST_LADDER: readonly number[] = [5, 3, 1, 0];

/** The two picks of a most-and-least answer, or null when it is not two distinct ids. */
export function parseMostLeast(
  item: CappMostLeastItem,
  answer: unknown,
): { most: string; least: string } | null {
  if (typeof answer !== "string" || answer.length > 20) return null;
  const parts = answer.split(CAPP_SEPARATOR).map((part) => part.trim());
  if (parts.length !== 2 || parts[0] === parts[1]) return null;
  const ids = item.responses.map((response) => response.id);
  if (!ids.includes(parts[0]) || !ids.includes(parts[1])) return null;
  return { most: parts[0], least: parts[1] };
}

/** The number a typed answer means, or null. Symbols, commas and spaces are ignored. */
export function parseTypedNumber(input: unknown): number | null {
  if (typeof input !== "string" || input.length > 40) return null;
  const cleaned = input.replace(/[£$€,%\s]/g, "").replace(/m$/i, "");
  if (!/^[+-]?\d*\.?\d+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/**
 * What one item is worth for a submitted answer. Pure: the server verifier
 * and the page both call it, so the number on screen and the number on the
 * board agree. Anything the item cannot read scores nothing rather than
 * throwing, because the server calls this on submissions. A slider is
 * always nothing: it has no key.
 */
export function scoreCappAnswer(item: CappItem, answer: string): number {
  switch (item.kind) {
    case "rank": {
      const order = parsePermutation(
        item.responses.map((response) => response.id),
        answer,
      );
      return order ? distancePoints(item.key, order) : 0;
    }
    case "mostLeast": {
      const picks = parseMostLeast(item, answer);
      if (!picks) return 0;
      const mostRank = item.key.indexOf(picks.most);
      const leastRank = item.key.length - 1 - item.key.indexOf(picks.least);
      return (MOST_LEAST_LADDER[mostRank] ?? 0) + (MOST_LEAST_LADDER[leastRank] ?? 0);
    }
    case "slider":
      return 0;
    case "pick":
      return typeof answer === "string" && answer === item.answer ? CAPP_POINTS_PER_ITEM : 0;
    case "type": {
      const typed = parseTypedNumber(answer);
      if (typed === null) return 0;
      const tolerance = item.step / 2 + 1e-9;
      return Math.abs(typed - item.number) <= tolerance ? CAPP_POINTS_PER_ITEM : 0;
    }
    case "rankRows": {
      const order = parsePermutation(item.key, answer);
      return order ? distancePoints(item.key, order) : 0;
    }
    default:
      return 0;
  }
}

/** Whether a slider answer is a position on the scale. */
export function parseSliderValue(answer: unknown): number | null {
  if (typeof answer !== "string" || !/^\d{1,3}$/.test(answer.trim())) return null;
  const value = Number(answer);
  return value >= 0 && value <= CAPP_SLIDER_MAX ? value : null;
}

/**
 * Where a slider answer sits toward the trait's first pole, 0 to
 * CAPP_SLIDER_MAX, whichever end that pole was on. Two phrasings of one
 * trait can then be compared directly.
 */
export function towardPoleA(item: CappSliderItem, value: number): number {
  return item.poleSide === "left" ? CAPP_SLIDER_MAX - value : value;
}

export interface CappTraitReadout {
  trait: CappTrait;
  /** Mean position toward the first pole over the answered phrasings, or null when none were. */
  position: number | null;
  /** Gap between the two answers, or null when fewer than two were given. */
  gap: number | null;
  consistent: boolean | null;
}

/**
 * The behavioural readout: for each trait, where the player sat and whether
 * their two answers agreed. Client side only; nothing here reaches a score.
 */
export function summariseTraits(
  answers: ReadonlyArray<{ item: CappSliderItem; value: number }>,
  traits: readonly CappTrait[] = CAPP_TRAITS,
): CappTraitReadout[] {
  return traits.map((trait) => {
    const positions = answers
      .filter((answer) => answer.item.trait === trait.key)
      .map((answer) => towardPoleA(answer.item, answer.value));
    if (positions.length === 0) return { trait, position: null, gap: null, consistent: null };
    const position = positions.reduce((total, p) => total + p, 0) / positions.length;
    if (positions.length < 2) return { trait, position, gap: null, consistent: null };
    const gap = Math.abs(positions[0] - positions[1]);
    return { trait, position, gap, consistent: gap <= CAPP_CONSISTENT_GAP };
  });
}

/** "Strongly toward X", "Slightly toward Y", "In the middle". */
export function describePosition(readout: CappTraitReadout): string {
  if (readout.position === null) return "Not answered";
  const lean = readout.position - CAPP_SLIDER_MAX / 2;
  const pole = lean >= 0 ? readout.trait.poleA : readout.trait.poleB;
  const size = Math.abs(lean);
  if (size < 8) return "In the middle";
  if (size < 22) return `Slightly toward ${pole.toLowerCase()}`;
  if (size < 36) return `Toward ${pole.toLowerCase()}`;
  return `Strongly toward ${pole.toLowerCase()}`;
}

/* -------------------------------------------------------------------------
 * Numerical items.
 * ---------------------------------------------------------------------- */

/** The figure one row scores on a measure, in the table's own units. */
function rowMeasure(table: NumericalTable, label: string, measure: CappRowMeasure): number | null {
  const row = table.rows.find((candidate) => candidate.label === label);
  if (!row) return null;
  const { prior, current, cost, count } = row.values;
  switch (measure) {
    case "profit":
      return current - cost;
    case "growth":
      return prior === 0 ? null : ((current - prior) / prior) * 100;
    case "margin":
      return current === 0 ? null : ((current - cost) / current) * 100;
    case "perHead":
      return count === 0 ? null : current / count;
  }
}

function columnLabel(table: NumericalTable, key: "prior" | "current" | "cost" | "count"): string {
  return table.columns.find((column) => column.key === key)?.label ?? key;
}

/** What the measure is called, with the columns it is built from, for the question and the review. */
function measurePhrase(table: NumericalTable, measure: CappRowMeasure): string {
  const current = columnLabel(table, "current");
  switch (measure) {
    case "profit":
      return `profit (${current} less ${columnLabel(table, "cost")})`;
    case "growth":
      return `percentage change from ${columnLabel(table, "prior")} to ${current}`;
    case "margin":
      return `profit margin (${current} less ${columnLabel(table, "cost")}, as a share of ${current})`;
    case "perHead":
      return `${current} divided by ${columnLabel(table, "count")}`;
  }
}

function measureQuestion(table: NumericalTable, measure: CappRowMeasure): string {
  const noun = table.rowLabel.toLowerCase();
  const order = measure === "growth" ? "largest increase first" : "highest first";
  return `Rank each ${noun} by ${measurePhrase(table, measure)}, ${order}.`;
}

function formatMeasure(value: number, measure: CappRowMeasure): string {
  switch (measure) {
    case "profit":
      return formatCell(value);
    case "growth":
      return `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(1)}%`;
    case "margin":
      return `${value.toFixed(1)}%`;
    case "perHead":
      return value.toFixed(2);
  }
}

/**
 * The least two adjacent rows may differ by, so the order is settled by
 * estimation rather than by the third decimal: four per cent of the larger
 * figure for a money or per-head measure, two percentage points for a rate.
 */
const RELATIVE_GAP = 0.04;
const POINTS_GAP = 2;

/** Whether every adjacent pair in a descending list is clearly apart. */
function clearlyOrdered(values: readonly number[], measure: CappRowMeasure): boolean {
  for (let i = 1; i < values.length; i += 1) {
    const [a, b] = [values[i - 1], values[i]];
    if (measure === "growth" || measure === "margin") {
      if (a - b < POINTS_GAP) return false;
    } else if (a - b < RELATIVE_GAP * Math.max(Math.abs(a), Math.abs(b), 1)) {
      return false;
    }
  }
  return true;
}

const MAX_RANK_ROWS_ATTEMPTS = 60;

/**
 * One rank-the-rows item, or null when no table in the attempt budget gives
 * a clear order. The key is recomputed from the table, never trusted from
 * the draw, and every label is checked for the separator.
 */
export function generateRankRowsItem(
  rand: () => number = Math.random,
  measure: CappRowMeasure = CAPP_ROW_MEASURES[Math.floor(rand() * CAPP_ROW_MEASURES.length)],
  ordinal = 0,
): CappRankRowsItem | null {
  for (let attempt = 0; attempt < MAX_RANK_ROWS_ATTEMPTS; attempt += 1) {
    const table = generateNumericalTable(CAPP_RANK_ROWS, rand);
    if (table.rows.length !== CAPP_RANK_ROWS) continue;
    if (table.rows.some((row) => row.label.includes(CAPP_SEPARATOR))) continue;
    const scored = table.rows.map((row) => ({
      label: row.label,
      value: rowMeasure(table, row.label, measure),
    }));
    if (scored.some((entry) => entry.value === null)) continue;
    const ordered = [...scored].sort((a, b) => (b.value as number) - (a.value as number));
    if (
      !clearlyOrdered(
        ordered.map((entry) => entry.value as number),
        measure,
      )
    )
      continue;
    const key = ordered.map((entry) => entry.label);
    const figures: Record<string, string> = {};
    for (const entry of ordered)
      figures[entry.label] = formatMeasure(entry.value as number, measure);
    const phrase = measurePhrase(table, measure);
    const explanation = `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)} by ${table.rowLabel.toLowerCase()}: ${ordered
      .map((entry) => `${entry.label} ${figures[entry.label]}`)
      .join(", ")}.`;
    return {
      kind: "rankRows",
      id: `num-rank-${ordinal}`,
      section: "numerical",
      table,
      measure,
      question: measureQuestion(table, measure),
      key,
      figures,
      explanation,
      answer: key.join(CAPP_SEPARATOR),
    };
  }
  return null;
}

/**
 * A pick item turned into a typed one, or null when its answer is a row
 * label rather than a number. The number and the rounding step are read
 * off the option text, so the check accepts anything that rounds to what
 * the option shows: "33,243" for "£33,200" when the question asks for the
 * nearest £100, "24.04" for "24.0%".
 */
export function toTypeItem(
  problem: NumericalProblem,
  ordinal: number,
  presentation: CappPresentation,
): CappTypeItem | null {
  const solution = solveNumerical(problem.table, problem.family, problem.params);
  if (!solution || solution.kind !== "number") return null;
  const match = /^([^\d-]*)(-?[\d,]*(?:\.\d+)?)(.*)$/.exec(problem.answer.trim());
  if (!match) return null;
  const prefix = match[1].replace("+", "");
  const digits = match[2].replace(/,/g, "");
  const suffix = match[3];
  if (digits === "" || digits === "-") return null;
  const number = Number(digits);
  if (!Number.isFinite(number)) return null;
  const decimals = digits.includes(".") ? digits.split(".")[1].length : 0;
  const step = decimals > 0 ? 10 ** -decimals : Math.max(1, solution.step);
  return {
    kind: "type",
    id: `num-type-${ordinal}`,
    section: "numerical",
    presentation,
    problem,
    number,
    step,
    prefix,
    suffix,
    answer: problem.answer,
  };
}

/**
 * A block of numerical items: the twelve checked questions Numerical
 * Reasoning issues, ramped easiest first, with three of them asked as a
 * typed number and three replaced by a rank-the-rows table. Every other
 * item shows its data as a chart, the way the real questions mostly do.
 */
export function generateCappNumericalBlock(
  rand: () => number = Math.random,
  ordinalStart = 0,
): CappItem[] {
  const problems = generateNumericalSession(rand);
  const items: CappItem[] = [];
  const typeAt = new Set([2, 5, 8]);
  const rankAt = new Set([3, 7, 11]);
  problems.forEach((problem, index) => {
    const ordinal = ordinalStart + index;
    const presentation: CappPresentation = index % 2 === 1 ? "chart" : "table";
    if (rankAt.has(index)) {
      const measure = CAPP_ROW_MEASURES[Math.floor(rand() * CAPP_ROW_MEASURES.length)];
      const item = generateRankRowsItem(rand, measure, ordinal);
      if (item) {
        items.push(item);
        return;
      }
    }
    if (typeAt.has(index)) {
      const item = toTypeItem(problem, ordinal, presentation);
      if (item) {
        items.push(item);
        return;
      }
    }
    items.push({
      kind: "pick",
      id: `num-pick-${ordinal}`,
      section: "numerical",
      presentation,
      problem,
      answer: problem.answer,
    });
  });
  return items;
}

/* -------------------------------------------------------------------------
 * Sessions.
 * ---------------------------------------------------------------------- */

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function withShuffledResponses<T extends CappRankItem | CappMostLeastItem>(
  item: T,
  rand: () => number,
): T {
  return {
    ...item,
    key: [...item.key],
    responses: shuffle(item.responses, rand).map((response) => ({ ...response })),
  };
}

/**
 * The situational block: half the count from each bank, mixed, with each
 * scenario's responses in a random order. The ids travel with the
 * responses, so the shuffle changes only where a response sits on the page.
 */
export function generateCappSituationalBlock(
  rand: () => number = Math.random,
  count = CAPP_SITUATIONAL_COUNT,
  banks: CappBanks = CAPP_BANKS,
  /** The item ids of the player's recent runs, most recent first (see bank-rotation.ts). */
  recent: readonly (readonly string[])[] = [],
): (CappRankItem | CappMostLeastItem)[] {
  const half = Math.ceil(count / 2);
  // From each bank, the scenarios met longest ago (or never).
  const ranked = freshestFirst(banks.rank, recent, rand).slice(0, half);
  const mostLeast = freshestFirst(banks.mostLeast, recent, rand).slice(0, count - ranked.length);
  return shuffle<CappRankItem | CappMostLeastItem>([...ranked, ...mostLeast], rand).map((item) =>
    withShuffledResponses(item, rand),
  );
}

/**
 * The behavioural block: every phrasing in the bank in a random order, with
 * the two phrasings of a trait kept at least three items apart so an answer
 * is not simply copied from the one before.
 */
export function generateCappBehaviouralBlock(
  rand: () => number = Math.random,
  banks: CappBanks = CAPP_BANKS,
): CappSliderItem[] {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const order = shuffle(banks.sliders, rand);
    const lastSeen = new Map<string, number>();
    let ok = true;
    order.forEach((item, index) => {
      const previous = lastSeen.get(item.trait);
      if (previous !== undefined && index - previous < 3) ok = false;
      lastSeen.set(item.trait, index);
    });
    if (ok) return order.map((item) => ({ ...item }));
  }
  return shuffle(banks.sliders, rand).map((item) => ({ ...item }));
}

/**
 * A full run in the real assessment's order: situational judgement, then
 * the behavioural sliders, then the numerical questions.
 *
 * A focused run is that section alone at double the count: twenty four
 * scenarios, half from each bank and met longest ago first, for the
 * situational focus, twenty four numerical items for the numerical one. The
 * sliders carry no points and have no focus.
 */
export function generateCappSession(
  rand: () => number = Math.random,
  focus: CappSection | null = null,
  banks: CappBanks = CAPP_BANKS,
  /** The item ids of the player's recent runs, most recent first (see bank-rotation.ts). */
  recent: readonly (readonly string[])[] = [],
): CappItem[] {
  if (focus === "situational") {
    return generateCappSituationalBlock(rand, CAPP_SITUATIONAL_COUNT * 2, banks, recent);
  }
  if (focus === "numerical") {
    return [
      ...generateCappNumericalBlock(rand, 0),
      ...generateCappNumericalBlock(rand, CAPP_NUMERICAL_COUNT),
    ];
  }
  return [
    ...generateCappSituationalBlock(rand, CAPP_SITUATIONAL_COUNT, banks, recent),
    ...generateCappBehaviouralBlock(rand, banks),
    ...generateCappNumericalBlock(rand),
  ];
}

/* -------------------------------------------------------------------------
 * Shape check.
 * ---------------------------------------------------------------------- */

function isResponseList(value: unknown, count: number): value is CappResponse[] {
  if (!Array.isArray(value) || value.length !== count) return false;
  if (
    !value.every(
      (response) =>
        !!response &&
        typeof response === "object" &&
        typeof response.id === "string" &&
        typeof response.text === "string",
    )
  ) {
    return false;
  }
  const ids = value.map((response) => response.id);
  return new Set(ids).size === ids.length;
}

function isPermutationOf(value: unknown, ids: readonly string[]): value is string[] {
  if (!Array.isArray(value) || value.length !== ids.length) return false;
  if (!value.every((id) => typeof id === "string" && ids.includes(id))) return false;
  return new Set(value).size === value.length;
}

function isNumericalProblemShape(value: unknown): value is NumericalProblem {
  const problem = value as NumericalProblem | null;
  if (!problem || typeof problem !== "object") return false;
  if (typeof problem.question !== "string" || typeof problem.answer !== "string") return false;
  if (!Array.isArray(problem.options) || !problem.options.includes(problem.answer)) return false;
  return isTableShape(problem.table);
}

function isTableShape(value: unknown): value is NumericalTable {
  const table = value as NumericalTable | null;
  if (!table || typeof table !== "object") return false;
  if (typeof table.title !== "string" || typeof table.rowLabel !== "string") return false;
  if (!Array.isArray(table.columns) || !Array.isArray(table.rows)) return false;
  return table.rows.every(
    (row) =>
      !!row &&
      typeof row === "object" &&
      typeof row.label === "string" &&
      !!row.values &&
      typeof row.values === "object",
  );
}

/**
 * Whether a stored problem is an item this module can score. Sessions are
 * written by the server, so this is a shape check rather than a proof, but
 * a verifier that read a malformed row would score garbage rather than zero.
 */
export function isCappItem(value: unknown): value is CappItem {
  const item = value as CappItem | null;
  if (!item || typeof item !== "object") return false;
  if (typeof item.id !== "string" || typeof item.answer !== "string") return false;
  if (!(CAPP_SECTIONS as readonly string[]).includes(item.section)) return false;
  switch (item.kind) {
    case "rank":
    case "mostLeast": {
      const count = item.kind === "rank" ? CAPP_RANK_COUNT : CAPP_MOST_LEAST_COUNT;
      if (item.section !== "situational") return false;
      if (typeof item.scenario !== "string" || typeof item.rationale !== "string") return false;
      if (!isResponseList(item.responses, count)) return false;
      return isPermutationOf(
        item.key,
        item.responses.map((response) => response.id),
      );
    }
    case "slider":
      return (
        item.section === "behavioural" &&
        typeof item.trait === "string" &&
        typeof item.left === "string" &&
        typeof item.right === "string" &&
        (item.poleSide === "left" || item.poleSide === "right")
      );
    case "pick":
      return item.section === "numerical" && isNumericalProblemShape(item.problem);
    case "type":
      return (
        item.section === "numerical" &&
        isNumericalProblemShape(item.problem) &&
        typeof item.number === "number" &&
        Number.isFinite(item.number) &&
        typeof item.step === "number" &&
        item.step > 0 &&
        typeof item.prefix === "string" &&
        typeof item.suffix === "string"
      );
    case "rankRows": {
      if (item.section !== "numerical" || !isTableShape(item.table)) return false;
      if (typeof item.question !== "string" || typeof item.explanation !== "string") return false;
      if (!(CAPP_ROW_MEASURES as readonly string[]).includes(item.measure)) return false;
      if (!item.figures || typeof item.figures !== "object") return false;
      return isPermutationOf(
        item.key,
        item.table.rows.map((row) => row.label),
      );
    }
    default:
      return false;
  }
}

/** Whether a server-issued bank is a run this module can play. */
export function isCappSession(value: unknown): value is CappItem[] {
  return Array.isArray(value) && value.length > 0 && value.every(isCappItem);
}

/* -------------------------------------------------------------------------
 * Words, for the page and the review.
 * ---------------------------------------------------------------------- */

/** "Most likely" for rank 0, "Least likely" for the last, ordinals between. */
export function describeLikelihood(rank: number, count: number): string {
  if (rank === 0) return "Most likely";
  if (rank === count - 1) return "Least likely";
  return ["First", "Second", "Third", "Fourth", "Fifth"][rank] ?? `Rank ${rank + 1}`;
}

/** The text of a response by id, for the review. */
export function cappResponseText(item: CappRankItem | CappMostLeastItem, id: string): string {
  return item.responses.find((response) => response.id === id)?.text ?? "";
}

/** "1st", "2nd", "3rd", "4th", "5th". */
export function ordinal(n: number): string {
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
}
