/**
 * The case interview's six stages and the Case Prep page's content, copied from
 * simplytk.com (src/lib/case-interview.ts and src/routes/case-prep.tsx). Links are
 * simplytk.com paths: the app opens each one natively where it can (see routes.ts).
 */


/** The six moments of a case, in the order every MBB case runs them. */
export type CaseStage = 'clarify' | 'structure' | 'exhibit' | 'maths' | 'brainstorm' | 'recommend';

export const CASE_STAGES: CaseStage[] = [
  'clarify',
  'structure',
  'exhibit',
  'maths',
  'brainstorm',
  'recommend',
];

export const CASE_STAGE_LABELS: Record<CaseStage, string> = {
  clarify: 'Clarify',
  structure: 'Structure',
  exhibit: 'Exhibit',
  maths: 'Maths',
  brainstorm: 'Brainstorm',
  recommend: 'Recommend',
};

/** What each stage is marked for, in one line, shown under the stage strip. */
export const CASE_STAGE_TESTS: Record<CaseStage, string> = {
  clarify: 'Restating the objective and asking the two or three questions that change the answer.',
  structure: 'A tailored, MECE, prioritised tree with a hypothesis about where the answer sits.',
  exhibit: 'The so-what, not a reading of the numbers: what it means for the question.',
  maths: 'Approach first, clean arithmetic, a sense check, and what the number means.',
  brainstorm:
    'Breadth in buckets, then the ideas that matter most, with a view on which to pursue.',
  recommend: 'Answer first, two or three reasons with numbers, the main risk, the next step.',
};

/** The seconds the clock gives each stage; a stage is not cut off, it is marked slower. */
export const CASE_STAGE_SECONDS: Record<CaseStage, number> = {
  clarify: 90,
  structure: 150,
  exhibit: 120,
  maths: 180,
  brainstorm: 120,
  recommend: 90,
};

export type SiteLink = { label: string; to: string };

/** The tool that trains each stage of a case. */
export const STAGE_TOOLS: Record<CaseStage, SiteLink> = {
  clarify: { label: 'Full case interview', to: '/case-interview' },
  structure: { label: 'Case Structure drill', to: '/case-structure' },
  exhibit: { label: 'Case Exhibits drill', to: '/case-exhibits' },
  maths: { label: 'Case Maths drill', to: '/case-maths' },
  brainstorm: { label: 'Full case interview', to: '/case-interview' },
  recommend: { label: 'Full case interview', to: '/case-interview' },
};

export const CASE_PREP_STATS = [
  { value: 8, label: 'full cases' },
  { value: 7, label: 'course modules' },
  { value: 56, label: 'marked questions' },
] as const;

export type Firm = { name: string; format: string; case: string; fit: string; test: string; train: SiteLink[] };

export const FIRMS: Firm[] = [
  {
    name: 'McKinsey',
    format: 'Interviewer-led',
    case: 'The interviewer holds a script of three to five set questions: structure this, read this exhibit, compute this, recommend. You are marked on how complete and well organised each answer is. Cases often have a public-sector or social theme.',
    fit: 'The Personal Experience Interview: fifteen to twenty minutes on one story, probed a dozen questions deep for what you personally did and decided.',
    test: 'McKinsey Solve, a 65 to 85 minute online game (the Redrock data study, the Sea Wolf ecosystem game) sent before interviews. McKinsey says no preparation is needed and bans calculators and AI during it.',
    train: [
      { label: 'Interviewer-led cases', to: '/case-interview' },
      { label: 'Exhibits and maths under a clock', to: '/case-exhibits' },
      { label: 'PEI stories in the course', to: '/interview-course' },
    ],
  },
  {
    name: 'BCG',
    format: 'Candidate-led',
    case: "You drive: after the structure you say where you want to start, ask for data, form a hypothesis and test it, with the interviewer nudging when you stall. BCG's own guidance lists clear communication, logical thinking, business intuition and creativity.",
    fit: 'Background, ambitions, why BCG, and one deep-dive example.',
    test: 'Casey, a chatbot case of eight to ten questions in about 25 to 35 minutes, multiple choice plus typed answers, no clarifying questions and no going back, ending with a 60-second recorded recommendation. Some offices add a Pymetrics-style game battery.',
    train: [
      { label: 'Candidate-led cases', to: '/case-interview' },
      { label: 'Structure drill', to: '/case-structure' },
      { label: 'Pymetrics-style games', to: '/pymetrics-style-games' },
    ],
  },
  {
    name: 'Bain',
    format: 'Candidate-led, with a written case',
    case: 'Candidate-led cases drawn from real client work, often with several exhibits and a heavier quantitative load (Singapore candidates report the most exhibit-heavy cases). Later rounds can include a written case: a data pack, time to prepare, then a short presentation and questions.',
    fit: 'A structured behavioural interview on teamwork, listening, empathy and why Bain, roughly forty-five minutes in London.',
    test: 'An online assessment from Sova in most offices (numerical, logical and behavioural, with a situational judgement section) due within days of applying. Southeast Asia has reported a mini-case multiple-choice pre-screen.',
    train: [
      { label: 'Exhibit-heavy cases', to: '/case-interview' },
      { label: 'Numerical reasoning (Sova style)', to: '/numerical-reasoning' },
      { label: 'Logical statements', to: '/logical-statements' },
    ],
  },
];

export const FIRMS_NOTE =
  "The drills are in the style of the firms' tests and are not affiliated with them. McKinsey asks candidates not to use AI or calculators during Solve.";

export const TIMELINES_NOTE = "2027 cycle, from the firms' pages in October 2026.";

export const TIMELINES: { market: string; lines: string[] }[] = [
  {
    market: 'London',
    lines: [
      "Full-time: BCG's London Associate window ran 9 September to 18 October 2026; Bain's Associate Consultant applications closed 15 October 2026 with the Sova assessment due days later, first-round cases in mid November and finals from late November; McKinsey's London Business Analyst deadline was 12 October 2026.",
      "Internships: McKinsey and BCG summer windows open in January; Bain's ACI penultimate-year internship is expected to open in November 2026.",
      "First and penultimate years: McKinsey Discover UK (two days in April, deadline in March), BCG's London Insight Programme (two days in September, applications by mid March, then a numerical test and interviews), and BCG's autumn insight days.",
    ],
  },
  {
    market: 'Hong Kong',
    lines: [
      'BCG Greater China runs campaign-based hiring: the full-time deadline was 18 October 2026 and Summer Associate applications open in January; Chinese and English at C2, Cantonese preferred.',
      'McKinsey Hong Kong recruits in the early autumn on the same interviewer-led case and PEI, with Mandarin strongly preferred; Bain Hong Kong dates were not published at the time of writing, so check the firm page.',
      'Case style is the same as London. The difference is language: expect at least part of the fit conversation in Cantonese or Mandarin where the role serves Chinese clients.',
    ],
  },
  {
    market: 'Singapore',
    lines: [
      'BCG Southeast Asia hires Associates year-round and closes its Summer Associate campaign in October or November; English only.',
      "Bain Southeast Asia's ACI internship runs ten weeks from June for penultimate-year students, with the full-time campaigns in February and March and two to three case rounds, usually on NUS, NTU and SMU campus deadlines.",
      'Bain Singapore cases are reported as candidate-led and more quantitative, with several exhibits; BCG Southeast Asia leans toward discussion.',
    ],
  },
];

export const PREP_STEPS: { step: string; text: string; link: SiteLink }[] = [
  {
    step: 'Learn the method first',
    text: 'The opening, the structure, reading an exhibit, the recommendation. A week in the course before any live case.',
    link: { to: '/interview-course?track=consulting', label: 'Consulting course' },
  },
  {
    step: 'Drill the pieces daily',
    text: 'Ten minutes of case maths, ten exhibits, two structures. The drills are ranked.',
    link: { to: '/case-maths', label: 'Case Maths' },
  },
  {
    step: 'Run full cases, then read the debrief',
    text: 'Twenty to thirty full cases is the usual count before a first MBB interview. The AI case names the habit to fix.',
    link: { to: '/case-interview', label: 'Case Interview' },
  },
  {
    step: 'Add live partners for pressure',
    text: 'An AI does not interrupt or push back the way a person does. Pair with a friend and swap roles.',
    link: { to: '/community', label: 'Find partners in the community' },
  },
  {
    step: 'Prepare the fit stories',
    text: 'One PEI story probed a dozen questions deep, plus why consulting and why this firm. Rehearse them out loud.',
    link: { to: '/interview-prep', label: 'Firm Prep' },
  },
  {
    step: 'Sit the test in the right format',
    text: 'Sova for Bain, Casey for BCG, Solve for McKinsey. Solve is a skills test you cannot cram.',
    link: { to: '/oa-prep', label: 'Which test your firm sends' },
  },
];
