import {
  actBy,
  actByMonth,
  datedSecondhand,
  formatDay,
  formatMonth,
  needsSupervisor,
  RESEARCH_LEVEL_LABELS,
  type ResearchRow,
} from './board';
import type { ResearchEntry } from './registry';

/**
 * The research board's wording, from the website's page (src/routes/research-internships.tsx):
 * each card's deadline line, the supervisor date, the first email to adapt and the questions.
 */

export function deadlineLine(row: ResearchRow): string {
  const { window, entry } = row;
  // A date read from a search engine's copy of a blocked page is shown, but
  // never as if it came from the page itself.
  const caution =
    datedSecondhand(entry) && window.deadline && window.deadline !== row.live?.deadline
      ? " (unconfirmed: check the page)"
      : "";
  if (window.deadline) return `Closes ${formatDay(window.deadline)}${caution}`;
  const usualMonth = window.month ? formatMonth(window.month).split(" ")[0] : null;
  if (window.lastDeadline && usualMonth) {
    return `Usually closes in ${usualMonth} (last time ${formatDay(window.lastDeadline)})`;
  }
  if (usualMonth) return `Usually closes in ${usualMonth}`;
  return "No fixed deadline: check the official page";
}

/** When to have a supervisor agreed, for the schemes that need one. */
export function actByLine(row: ResearchRow, today: string): string | null {
  if (!needsSupervisor(row.entry.applyRoute)) return null;
  if (row.window.deadline) {
    const by = actBy(row.window.deadline);
    return by <= today ? "Now: the deadline is under six weeks away" : formatDay(by);
  }
  if (row.window.month) {
    const by = actByMonth(row.window.month);
    return by < today.slice(0, 7)
      ? "Now: it usually closes within two months"
      : `By the end of ${formatMonth(by)}`;
  }
  return "Well before you apply";
}

export function levelsLine(entry: ResearchEntry): string {
  return entry.degreeLevels.map((level) => RESEARCH_LEVEL_LABELS[level]).join(", ");
}

export const EMAIL_TEMPLATE = `Subject: Summer research placement in your group, summer 2027

Dear Dr [surname],

I am a [second] year [subject] student at [university]. I read your [paper or project, named] and I am interested in [one specific question from it, in your own words].

I am hoping to spend [six to eight] weeks of summer 2027 on a research project and to apply for the [scheme, e.g. Biochemical Society Summer Vacation Studentship], which closes on [date] and needs a supervisor to [support / submit] the application. Would you be willing to discuss a short project in your group?

Relevant to your work: [one or two lines: a module, a lab practical, a technique you have used]. My CV and transcript are attached.

Thank you for your time.
[Name]`;

export const FAQS = [
  {
    q: "What is a summer research studentship?",
    a: "A paid placement of four to ten weeks in a research group over the summer, usually in the year before your final year. Learned societies, research institutes and universities fund them so undergraduates can try research before choosing a PhD or a career. You work on a real project under a supervisor and usually write a short report at the end.",
  },
  {
    q: "When do I need to apply?",
    a: "Earlier than you think. Programmes abroad close first (DAAD RISE Germany at the end of November, ETH Zurich in mid December), most UK society and institute schemes close between January and March, and a few run into April. For the schemes where a supervisor applies or must agree first, have that agreed six to eight weeks before the date on the page.",
  },
  {
    q: "Do I need a supervisor before I apply?",
    a: "For about four in ten, yes. Each card says how you apply: directly to the scheme, with a supervisor and project already agreed, through a supervisor who applies for you, or only through your own university. The guide on this page explains how to approach one.",
  },
  {
    q: "Are they paid?",
    a: "Almost all are. Society studentships typically pay a weekly stipend of about £240 to £510 for four to ten weeks, often paid through the host university; institutes and programmes abroad often add travel and accommodation. Each card gives the figure the organiser publishes.",
  },
  {
    q: "Can international students apply?",
    a: "Some can. Schemes that need the right to work in the UK, or UK fee status, exclude many international students, while others take anyone enrolled at a UK university. Turn on the international filter to see the schemes whose pages say international students can apply, and read the eligibility on each card.",
  },
  {
    q: "How up to date is this?",
    a: "Every scheme here was checked against its organiser's own page, and each page is re-read every few days for this cycle's dates. A date we could not confirm is shown as the month it usually closes, never as a guess. If a page says something different, the page is right: tell us and we will fix the card.",
  },
];
