import { formatClock } from '@/lib/ai-tools';
import type { CaseAttempt, CaseExhibit, CaseStage, StructurePrompt } from '@/lib/case-api';
import type { Option } from '@/lib/site-api';

/**
 * The consulting case pages: the Case Prep hub's content (simplytk.com/case-prep), and the
 * logic the case interview and the structuring drill share with the site's own pages
 * (src/lib/case-interview.ts and src/routes/case-structure.tsx in the site's repo).
 */

// ---- Links -------------------------------------------------------------------------------

/** A link on the case pages, as a simplytk.com path. */
export type CaseLink = { label: string; path: string };

/** The case tools the app has as screens of its own. */
const CASE_SCREENS = ['/case-prep', '/case-interview', '/case-structure'];

/**
 * How the app opens a link from the case pages: `app` is a screen of the app's own (with the
 * link's course track kept), `web` the site's page in a web view, and `site` whatever
 * `openSitePath` picks (a native screen or drill when there is one, else the page).
 */
export type LinkTarget = { kind: 'app'; href: string } | { kind: 'web'; path: string } | { kind: 'site'; path: string };

export function caseLinkTarget(path: string): LinkTarget {
  const [pathname, query = ''] = path.split('?', 2);
  if (CASE_SCREENS.includes(pathname)) return { kind: 'app', href: pathname };
  if (pathname === '/interview-course') {
    const track = /(?:^|&)track=([^&#]+)/.exec(query)?.[1];
    return { kind: 'app', href: track ? `/course?track=${track}` : '/course' };
  }
  // The app's tracker has no sector filter, so a list of consulting openings stays the site's.
  if (pathname === '/internship-tracker' && /(?:^|&)sector=/.test(query)) return { kind: 'web', path };
  return { kind: 'site', path };
}

// ---- The Case Prep hub -------------------------------------------------------------------

export type HubStage = { key: CaseStage; label: string; tests: string; tool: CaseLink };

const FULL_CASE: CaseLink = { label: 'Full case interview', path: '/case-interview' };

/** The six stages of a case and the tool that trains each. */
export const HUB_STAGES: HubStage[] = [
  {
    key: 'clarify',
    label: 'Clarify',
    tests: 'Restating the objective and asking the two or three questions that change the answer.',
    tool: FULL_CASE,
  },
  {
    key: 'structure',
    label: 'Structure',
    tests: 'A tailored, MECE, prioritised tree with a hypothesis about where the answer sits.',
    tool: { label: 'Case Structure drill', path: '/case-structure' },
  },
  {
    key: 'exhibit',
    label: 'Exhibit',
    tests: 'The so-what, not a reading of the numbers: what it means for the question.',
    tool: { label: 'Case Exhibits drill', path: '/case-exhibits' },
  },
  {
    key: 'maths',
    label: 'Maths',
    tests: 'Approach first, clean arithmetic, a sense check, and what the number means.',
    tool: { label: 'Case Maths drill', path: '/case-maths' },
  },
  {
    key: 'brainstorm',
    label: 'Brainstorm',
    tests: 'Breadth in buckets, then the ideas that matter most, with a view on which to pursue.',
    tool: FULL_CASE,
  },
  {
    key: 'recommend',
    label: 'Recommend',
    tests: 'Answer first, two or three reasons with numbers, the main risk, the next step.',
    tool: FULL_CASE,
  },
];

export const HUB_STATS = [
  { value: '8', label: 'Full cases' },
  { value: '7', label: 'Course modules' },
  { value: '56', label: 'Marked questions' },
];

export type Firm = { name: string; format: string; case: string; fit: string; test: string; train: CaseLink[] };

export const FIRMS: Firm[] = [
  {
    name: 'McKinsey',
    format: 'Interviewer-led',
    case: 'The interviewer holds a script of three to five set questions: structure this, read this exhibit, compute this, recommend. You are marked on how complete and well organised each answer is. Cases often have a public-sector or social theme.',
    fit: 'The Personal Experience Interview: fifteen to twenty minutes on one story, probed a dozen questions deep for what you personally did and decided.',
    test: 'McKinsey Solve, a 65 to 85 minute online game (the Redrock data study, the Sea Wolf ecosystem game) sent before interviews. McKinsey says no preparation is needed and bans calculators and AI during it.',
    train: [
      { label: 'Interviewer-led cases', path: '/case-interview' },
      { label: 'Exhibits and maths under a clock', path: '/case-exhibits' },
      { label: 'PEI stories in the course', path: '/interview-course' },
    ],
  },
  {
    name: 'BCG',
    format: 'Candidate-led',
    case: "You drive: after the structure you say where you want to start, ask for data, form a hypothesis and test it, with the interviewer nudging when you stall. BCG's own guidance lists clear communication, logical thinking, business intuition and creativity.",
    fit: 'Background, ambitions, why BCG, and one deep-dive example.',
    test: 'Casey, a chatbot case of eight to ten questions in about 25 to 35 minutes, multiple choice plus typed answers, no clarifying questions and no going back, ending with a 60-second recorded recommendation. Some offices add a Pymetrics-style game battery.',
    train: [
      { label: 'Candidate-led cases', path: '/case-interview' },
      { label: 'Structure drill', path: '/case-structure' },
      { label: 'Pymetrics-style games', path: '/pymetrics-style-games' },
    ],
  },
  {
    name: 'Bain',
    format: 'Candidate-led, with a written case',
    case: 'Candidate-led cases drawn from real client work, often with several exhibits and a heavier quantitative load (Singapore candidates report the most exhibit-heavy cases). Later rounds can include a written case: a data pack, time to prepare, then a short presentation and questions.',
    fit: 'A structured behavioural interview on teamwork, listening, empathy and why Bain, roughly forty-five minutes in London.',
    test: 'An online assessment from Sova in most offices (numerical, logical and behavioural, with a situational judgement section) due within days of applying. Southeast Asia has reported a mini-case multiple-choice pre-screen.',
    train: [
      { label: 'Exhibit-heavy cases', path: '/case-interview' },
      { label: 'Numerical reasoning (Sova style)', path: '/numerical-reasoning' },
      { label: 'Logical statements', path: '/logical-statements' },
    ],
  },
];

export const FIRMS_NOTE =
  "The drills are in the style of the firms' tests and are not affiliated with them. McKinsey asks candidates not to use AI or calculators during Solve.";

export type Timeline = { market: string; lines: string[]; tracker: CaseLink };

export const TIMELINES_NOTE = "2027 cycle, from the firms' pages in October 2026.";

export const TIMELINES: Timeline[] = [
  {
    market: 'London',
    tracker: { label: 'UK consulting openings', path: '/internship-tracker?sector=consulting' },
    lines: [
      "Full-time: BCG's London Associate window ran 9 September to 18 October 2026; Bain's Associate Consultant applications closed 15 October 2026 with the Sova assessment due days later, first-round cases in mid November and finals from late November; McKinsey's London Business Analyst deadline was 12 October 2026.",
      "Internships: McKinsey and BCG summer windows open in January; Bain's ACI penultimate-year internship is expected to open in November 2026.",
      "First and penultimate years: McKinsey Discover UK (two days in April, deadline in March), BCG's London Insight Programme (two days in September, applications by mid March, then a numerical test and interviews), and BCG's autumn insight days.",
    ],
  },
  {
    market: 'Hong Kong',
    tracker: { label: 'Hong Kong consulting openings', path: '/internship-tracker?sector=consulting&region=hk' },
    lines: [
      'BCG Greater China runs campaign-based hiring: the full-time deadline was 18 October 2026 and Summer Associate applications open in January; Chinese and English at C2, Cantonese preferred.',
      'McKinsey Hong Kong recruits in the early autumn on the same interviewer-led case and PEI, with Mandarin strongly preferred; Bain Hong Kong dates were not published at the time of writing, so check the firm page.',
      'Case style is the same as London. The difference is language: expect at least part of the fit conversation in Cantonese or Mandarin where the role serves Chinese clients.',
    ],
  },
  {
    market: 'Singapore',
    tracker: { label: 'Singapore consulting openings', path: '/internship-tracker?sector=consulting&region=sg' },
    lines: [
      'BCG Southeast Asia hires Associates year-round and closes its Summer Associate campaign in October or November; English only.',
      "Bain Southeast Asia's ACI internship runs ten weeks from June for penultimate-year students, with the full-time campaigns in February and March and two to three case rounds, usually on NUS, NTU and SMU campus deadlines.",
      'Bain Singapore cases are reported as candidate-led and more quantitative, with several exhibits; BCG Southeast Asia leans toward discussion.',
    ],
  },
];

export type PrepStep = { step: string; text: string; link: CaseLink };

export const PREP_STEPS: PrepStep[] = [
  {
    step: 'Learn the method first',
    text: 'The opening, the structure, reading an exhibit, the recommendation. A week in the course before any live case.',
    link: { label: 'Consulting course', path: '/interview-course' },
  },
  {
    step: 'Drill the pieces daily',
    text: 'Ten minutes of case maths, ten exhibits, two structures. The drills are ranked.',
    link: { label: 'Case Maths', path: '/case-maths' },
  },
  {
    step: 'Run full cases, then read the debrief',
    text: 'Twenty to thirty full cases is the usual count before a first MBB interview. The AI case names the habit to fix.',
    link: { label: 'Case Interview', path: '/case-interview' },
  },
  {
    step: 'Add live partners for pressure',
    text: 'An AI does not interrupt or push back the way a person does. Pair with a friend and swap roles.',
    link: { label: 'Find partners in the community', path: '/community' },
  },
  {
    step: 'Prepare the fit stories',
    text: 'One PEI story probed a dozen questions deep, plus why consulting and why this firm. Rehearse them out loud.',
    link: { label: 'Firm Prep', path: '/interview-prep' },
  },
  {
    step: 'Sit the test in the right format',
    text: 'Sova for Bain, Casey for BCG, Solve for McKinsey. Solve is a skills test you cannot cram.',
    link: { label: 'Which test your firm sends', path: '/oa-prep' },
  },
];

/** The consulting track of the interview course, where the method is taught. */
export const CONSULTING_COURSE: CaseLink = { label: 'Learn the method', path: '/interview-course?track=consulting' };

// ---- Labels ------------------------------------------------------------------------------

/** The site's label for `key`, or the key in words when an older list lacks it. */
export function labelFor(options: Option[], key: string): string {
  const found = options.find((option) => option.key === key)?.label;
  if (found) return found;
  const words = key.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** "Northern Bakehouse: profits falling" is a name and a one-line question. */
export function splitCaseTitle(title: string): { name: string; question: string } {
  const at = title.indexOf(': ');
  if (at < 0) return { name: title, question: '' };
  const rest = title.slice(at + 2);
  return { name: title.slice(0, at), question: rest.charAt(0).toUpperCase() + rest.slice(1) };
}

/** "Candidate-led (BCG and Bain style)" on a card reads "Candidate-led". */
export function shortStyle(label: string): string {
  return label.split(' (')[0];
}

/** A band out of 5, or an average of bands, as a colour: as the site's pages colour them. */
export function bandTone(band: number): 'green' | 'amber' | 'red' {
  if (band >= 4) return 'green';
  if (band >= 3) return 'amber';
  return 'red';
}

/** A band's name: 4 is "Nearly there". */
export function bandName(names: string[], band: number): string {
  const index = Math.max(0, Math.min(names.length - 1, Math.round(band)));
  return names[index] ?? '';
}

/** "Partial on average across the six stages." for a total over `stageCount` stages. */
export function averageLine(names: string[], total: number, stageCount: number): string {
  const count = Math.max(1, stageCount);
  const word = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][count] ?? String(count);
  return `${bandName(names, total / count)} on average across the ${word} stages.`;
}

// ---- The case interview ------------------------------------------------------------------

/** The site's case interview marks nothing under 15 characters. */
export const MIN_STAGE_CHARS = 15;

export function canSend(answer: string): boolean {
  return answer.trim().length >= MIN_STAGE_CHARS;
}

/** The stage clock: "1:30", then the site's nudge once it runs out. */
export function clockLine(secondsLeft: number): string {
  return secondsLeft > 0 ? formatClock(secondsLeft) : 'Over time: finish the thought';
}

/** Mean band per stage across attempts, one decimal; null for a stage with no marks. */
export function stageAverages(attempts: CaseAttempt[], stages: string[]): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const stage of stages) {
    const bands = attempts
      .map((attempt) => (attempt.bands as Record<string, number | undefined>)[stage])
      .filter((band): band is number => typeof band === 'number' && band > 0);
    out[stage] = bands.length ? Math.round((bands.reduce((sum, band) => sum + band, 0) / bands.length) * 10) / 10 : null;
  }
  return out;
}

/** The stage with the lowest average band, the first on a tie; null before any attempt. */
export function weakestStage(attempts: CaseAttempt[], stages: string[]): string | null {
  const averages = stageAverages(attempts, stages);
  let weakest: string | null = null;
  for (const stage of stages) {
    const value = averages[stage];
    if (value === null) continue;
    if (weakest === null || value < (averages[weakest] ?? Infinity)) weakest = stage;
  }
  return weakest;
}

/** The best total a student has had on one case, 0 when they have not run it. */
export function bestTotal(attempts: CaseAttempt[], caseId: string): number {
  return attempts.filter((attempt) => attempt.caseId === caseId).reduce((best, attempt) => Math.max(best, attempt.total), 0);
}

/** The drill that trains a weak stage on its own, as the site's averages card offers it. */
export function drillForStage(stage: string | null): CaseLink | null {
  switch (stage) {
    case 'structure':
      return { label: 'Drill structures on their own', path: '/case-structure' };
    case 'maths':
      return { label: 'Drill case maths on its own', path: '/case-maths' };
    case 'exhibit':
      return { label: 'Drill exhibits on their own', path: '/case-exhibits' };
    default:
      return null;
  }
}

/** The drills for one piece of a case, when there is no time for a full one. */
export const PIECE_DRILLS: CaseLink[] = [
  { label: 'Structure', path: '/case-structure' },
  { label: 'Maths', path: '/case-maths' },
  { label: 'Exhibits', path: '/case-exhibits' },
];

/** A table cell as the site prints it: numbers with thousands separators. */
export function formatCell(cell: string | number): string {
  return typeof cell === 'number' ? cell.toLocaleString('en-GB') : cell;
}

/**
 * An exhibit read out row by row, for screen readers: the table is drawn in columns so
 * that they line up, which would otherwise read column by column.
 */
export function exhibitSummary(exhibit: CaseExhibit): string {
  const rows = exhibit.rows.map((row) => {
    const [label, ...cells] = row;
    const values = cells.map((cell, i) => {
      const column = exhibit.columns[i + 1]?.trim();
      return column ? `${column}: ${formatCell(cell)}` : formatCell(cell);
    });
    return [formatCell(label ?? ''), ...values].filter(Boolean).join(', ');
  });
  return [exhibit.title, ...rows, exhibit.note ?? ''].filter(Boolean).join('. ');
}

// ---- The structuring drill ---------------------------------------------------------------

/** The site marks nothing shorter than this: the buckets and a line on each. */
export const MIN_STRUCTURE_CHARS = 40;

export function canMark(structure: string): boolean {
  return structure.trim().length >= MIN_STRUCTURE_CHARS;
}

export const STRUCTURE_PLACEHOLDER =
  '1. Bucket one: what it covers\n   - sub-point\n2. Bucket two: ...\n3. Bucket three: ...\nI would start with bucket two because ... My hypothesis is ...';

/** "any" picks every type or market. */
export const ANY = 'any';

export function filterPrompts(prompts: StructurePrompt[], type: string, region: string): StructurePrompt[] {
  return prompts.filter((p) => (type === ANY || p.type === type) && (region === ANY || p.region === region));
}

/** The options that have at least one prompt, so no filter leads nowhere. */
export function optionsWithPrompts(options: Option[], prompts: StructurePrompt[], field: 'type' | 'region'): Option[] {
  const used = new Set(prompts.map((p) => p[field]));
  return options.filter((option) => used.has(option.key));
}

/** A random prompt from the pool, one not done yet this session while there are any. */
export function drawPrompt(pool: StructurePrompt[], done: ReadonlySet<string>, random: () => number = Math.random): StructurePrompt | null {
  const fresh = pool.filter((p) => !done.has(p.id));
  const from = fresh.length ? fresh : pool;
  if (!from.length) return null;
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))];
}

/** "22 prompts" or "1 prompt". */
export function promptCount(count: number): string {
  return `${count} ${count === 1 ? 'prompt' : 'prompts'}`;
}
