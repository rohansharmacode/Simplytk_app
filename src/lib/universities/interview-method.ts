/**
 * The words on simplytk.com/interview-method: a method for the problem-solving part of a
 * university admissions interview, copied from the site's page.
 */

export const INTERVIEW_METHOD_TITLE = 'How to approach an academic interview problem';

export const INTERVIEW_METHOD_INTRO =
  'The problem you are given is meant to be one you have not seen. It is a short lesson with you as the student, and what is judged is how you work, not whether you arrive. Here is a method to practise beforehand.';

export const INTERVIEW_NOTE =
  "Whether your course interviews at all, and in what form, is the department's decision. Imperial's interviews page comes first, and the course finder lists it department by department. Practice is for beforehand: no help of any kind is allowed during an interview.";

export const WORKED_PROBLEM =
  'You turn on the tap of a bath and forget to put the plug in. Does the bath overflow?';

export const WORKED_NOTE =
  'This is a problem written for this page, not one from a real interview. Notice that the final answer is "it depends, and here is on what", which is a complete answer.';

/** What the interviewer is looking for. */
export const LOOKING_FOR: string[] = [
  'How you think when you do not know the answer, which is the whole point of asking something unfamiliar.',
  'Whether you can use what you already know from school in a place you have not seen it used.',
  'Whether you can be taught: what you do with a hint or a correction.',
  'Whether you say your reasoning aloud, so there is something to respond to.',
  'Whether you are curious enough to push a problem further once it is solved.',
];

/** The seven steps for a problem you have not seen. */
export const METHOD_STEPS: { title: string; body: string }[] = [
  {
    title: 'Say the problem back',
    body: 'Restate it in your own words and ask about anything unclear. It costs ten seconds, catches a misreading before it costs five minutes, and shows the interviewer where you are starting from.',
  },
  {
    title: 'State what you are assuming',
    body: 'Name the simplifications as you make them: no air resistance, a uniform rod, a market with one seller. An assumption said aloud is modelling. The same assumption left silent looks like something you missed.',
  },
  {
    title: 'Try a small or extreme case',
    body: 'Set n to 1 or 2. Let the mass go to zero or the price to infinity. Draw it. A special case tells you what the answer should look like and often shows the general argument.',
  },
  {
    title: 'Reach for what you know',
    body: 'Ask which school topic this looks like: conservation of energy, similar triangles, a geometric series, supply and demand. Interview problems are built from familiar parts put somewhere unfamiliar.',
  },
  {
    title: 'Keep talking while you work',
    body: 'Narrate the plan, not every line of arithmetic: what you are about to try and why. If you go quiet to think, say so and say what you are weighing. Silence gives the interviewer nothing to help with.',
  },
  {
    title: 'Check the answer against sense',
    body: 'Are the units right? Is the sign right? Does it behave correctly in the extreme cases from step three? Finding your own error and fixing it is worth more than not having made it.',
  },
  {
    title: 'Take the hint, then go further',
    body: 'A hint is not a mark against you: it is the interviewer finding out how you learn. Use it straight away and say what it changes. When the problem is done, ask what happens if one of your assumptions is dropped.',
  },
];

/** The method on one problem, said aloud. */
export const WORKED: { label: string; body: string }[] = [
  {
    label: 'Say it back',
    body: 'A bath has its tap running and its plug out. The question is whether it overflows. So water comes in at some rate, leaves at some rate, and I need to know which wins.',
  },
  {
    label: 'Assume',
    body: 'The tap delivers a constant volume per second. The bath has straight sides, so depth is proportional to volume. The outflow is the part I do not know yet.',
  },
  {
    label: 'Extreme cases',
    body: 'With an empty bath, nothing can leave, so the level must start rising. So the bath never stays empty. The question is whether the level stops rising before the rim.',
  },
  {
    label: 'What I know',
    body: 'Water leaves faster when the bath is deeper, because there is more pressure at the plughole. Using energy, water falling through a depth h leaves at a speed proportional to √h. So outflow grows with depth, and inflow does not.',
  },
  {
    label: 'Put it together',
    body: "The level rises until outflow equals inflow, then stays there. That balance depth is where k√h equals the tap's rate, so h is proportional to the tap's rate squared. If that depth is below the rim, the bath never overflows; if it is above, it does.",
  },
  {
    label: 'Check',
    body: "Doubling the tap's flow multiplies the balance depth by four, which fits experience: a slightly faster tap makes a large difference. A bigger plughole raises k and lowers the depth. Both go the right way.",
  },
  {
    label: 'Go further',
    body: 'How long does it take to get close to the balance depth? The level rises quickly at first and ever more slowly near the balance, so strictly it never quite arrives. That is a differential equation I could set up but might not solve at this stage, and saying so is fine.',
  },
];

export interface SubjectNote {
  id: string;
  subject: string;
  note: string;
}

/** Notes by subject. */
export const BY_SUBJECT: SubjectNote[] = [
  {
    id: 'maths',
    subject: 'Mathematics and computing',
    note: 'Expect to be taken past what you can do at once. Try cases, look for a pattern, then try to prove it, and say which of those you are doing. For computing, describe an approach that works before one that is fast, then ask how it scales.',
  },
  {
    id: 'engineering',
    subject: 'Engineering and physics',
    note: 'Draw the situation and label forces, flows or energies first. Estimate before you calculate, carry units through, and say what your model leaves out. An order-of-magnitude answer with clear reasoning beats three significant figures with none.',
  },
  {
    id: 'chemistry',
    subject: 'Chemistry',
    note: 'Explain from structure, bonding and energy instead of recalling a rule. When given an unfamiliar molecule or reaction, say what it resembles and predict from that.',
  },
  {
    id: 'life-sciences',
    subject: 'Life sciences',
    note: 'When shown data or a graph, describe what it shows before explaining it, then say what experiment would separate two explanations. Admit what the data cannot tell you.',
  },
  {
    id: 'economics',
    subject: 'Economics, finance and data',
    note: 'Say who is deciding and what they want before reaching for a diagram. Consider who gains and who loses, what changes next, and what evidence would show you were wrong. No named theory is needed.',
  },
];

/** Where to practise it aloud, as website paths (links.ts maps them to screens). */
export const PRACTICE: { to: string; label: string; note: string }[] = [
  {
    to: '/engineering-interview',
    label: 'Engineering Interview Practice',
    note: 'Original maths and physics problems, marked on your reasoning.',
  },
  {
    to: '/efds-interview',
    label: 'EFDS Interview Practice',
    note: 'Open problems on prices, incentives, evidence and data.',
  },
  {
    to: '/efds-mock',
    label: 'EFDS Mock Interview',
    note: 'The whole conversation, spoken or typed, then a report.',
  },
  {
    to: '/personal-statement-guide',
    label: 'Personal Statement Guide',
    note: 'Anything you wrote there can be asked about.',
  },
];

/** The habits that sink strong candidates. */
export const SINKERS: string[] = [
  'Going silent. Thinking that cannot be heard cannot be credited or helped.',
  'Reciting a prepared answer to a question that was not quite the one asked.',
  'Bluffing. Saying you have not met something and then reasoning about it anyway is exactly what is wanted.',
  'Defending a wrong step when it is challenged, instead of looking at it again.',
  'Treating the first answer as the end, when the follow-up is where most of the interview happens.',
];
