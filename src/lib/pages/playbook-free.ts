/**
 * The free edition of the Spring Week Application Playbook (simplytk.com/spring-week-playbook/free),
 * word for word from the website's reader (src/components/playbook-reader.tsx and
 * src/lib/spring-week-playbook.ts). The app shows it as one scrolling page.
 */

export const PLAYBOOK_TITLE = 'The Spring Week Application Playbook';
export const PLAYBOOK_AUTHOR = 'By Tanuj Kakumani · 2026-27 cycle';

/** One first year's cycle, on the title page. */
export const FUNNEL: { value: string; label: string }[] = [
  {
    "value": "60",
    "label": "applications"
  },
  {
    "value": "56",
    "label": "reached a test or HireVue"
  },
  {
    "value": "7",
    "label": "final rounds"
  },
  {
    "value": "6",
    "label": "offers"
  }
];

/** The free edition against the full one, chapter by chapter. `free: false` is locked. */
export const FREE_VS_FULL: { label: string; free: string | false; full: string }[] = [
  {
    "label": "The whole system in eight rules",
    "free": "Included",
    "full": "Every rule expanded into its own part"
  },
  {
    "label": "The six stages every firm uses",
    "free": "Included",
    "full": "Plus which stages each of 40+ firms actually runs"
  },
  {
    "label": "The calendar",
    "free": "The shape of the year",
    "full": "Month by month, with the summer block"
  },
  {
    "label": "The CV",
    "free": "The kill-list of eight mistakes",
    "full": "The bar, the CAR formula, the interests line, the template"
  },
  {
    "label": "Written answers",
    "free": "The competitor-swap test",
    "full": "The raw materials, the arc, and a real annotated cover letter that worked"
  },
  {
    "label": "Networking",
    "free": "One connection script",
    "full": "The full sequence, three scripts, etiquette and reply rates"
  },
  {
    "label": "Pre-flight checklists",
    "free": "Included",
    "full": "Included"
  },
  {
    "label": "Online tests",
    "free": false,
    "full": "Every type, every provider, the 4-6 week plan, the SJT trick"
  },
  {
    "label": "HireVue question bank",
    "free": false,
    "full": "Motivational, behavioural, commercial and macro-technical"
  },
  {
    "label": "Trading firms",
    "free": false,
    "full": "The 80-in-8, the market making game, probability, the weeks themselves"
  },
  {
    "label": "Live interviews and assessment centres",
    "free": false,
    "full": "Two full parts"
  },
  {
    "label": "Converting the week",
    "free": false,
    "full": "Before, during, the assessment, after"
  },
  {
    "label": "The four AI research prompts",
    "free": false,
    "full": "Included"
  },
  {
    "label": "Firm-by-firm appendix",
    "free": false,
    "full": "40+ programmes, tagged verified or community-reported"
  },
  {
    "label": "Future editions",
    "free": false,
    "full": "Every update, free"
  }
];

export const RULES = [
  {
    title: "Start the summer before first year.",
    body: "Decide rough lanes, finish your CV, write your five behavioural stories, start ten minutes of daily mental maths, and turn on tracker alerts. Several firms open in August and September, before you have attended a single lecture.",
    parts: "Parts 2, 5, 6 and 8",
  },
  {
    title: "Build three tiers of 15-40 firms.",
    body: "Across banking, trading and at least one lower-competition lane. Never do your first attempt at any stage at a Tier 1 firm: complete a Tier 3 HireVue before Goldman sends you theirs.",
    parts: "Part 3",
  },
  {
    title: "Apply the day the alert lands.",
    body: "Complete every online test and HireVue within 48 hours. Most firms review nothing until it is done, so submitting the form and sitting on the invite for two weeks means you effectively have not applied.",
    parts: "Parts 4, 8 and 9",
  },
  {
    title: "The middle of the funnel is where cycles die.",
    body: "The CV screen rarely filters as brutally as people think. The tests, HireVues and early interviews are where most live applications end. Drill them before the wave hits, not during it, and record and review your practice HireVues.",
    parts: "Parts 8 and 9",
  },
  {
    title: "Run the competitor-swap test on every written answer.",
    body: "And for every interview, build a one-page prep doc and only mention things you can defend two follow-ups deep. You author the follow-up territory; make it territory you want.",
    parts: "Parts 6 and 11",
  },
  {
    title: "In group settings: second loudest.",
    body: "Volunteer as timekeeper, build on people by name, and say 'yes, and' instead of 'no, but'. Dominance reads as arrogance, silence reads as absence, and second loudest is the whole rubric.",
    parts: "Part 12",
  },
  {
    title: "The offer is the semi-final.",
    body: "Conversion to a summer internship is decided during the week itself, not in October. Prep it, perform it, follow up. At several top banks the majority of summer seats go to former spring weekers.",
    parts: "Parts 10 and 13",
  },
  {
    title: "Rejections are the base rate.",
    body: "Sub-5% acceptance means 15 applications and one offer is a good cycle. Judge your process, not any single outcome.",
    parts: "Part 14",
  },
];

export const STAGES = [
  "Application submission: CV, sometimes a cover letter, sometimes written questions. Always present.",
  "Online tests: numerical, verbal, logical, situational judgement, game-based, or trading-specific maths.",
  "HireVue or pre-recorded video interview.",
  "Telephone interview.",
  "Live video interview.",
  "Assessment centre: a group exercise or case study.",
];

export const CALENDAR = [
  {
    when: "June to August",
    body: "Decide rough divisional interests. Write your master CV and get the one-page version to done. Register for SEO London, upReach or GAIN if eligible. Start light test practice. Turn on tracker alerts.",
  },
  {
    when: "September to October",
    body: "The main wave. Most major firms open, and the most competitive close within four to six weeks or fill on rolling review. Apply the day the opening lands, and complete any test or HireVue within 48 hours.",
  },
  {
    when: "November to December",
    body: "Second wave of openings, first wave of tests, HireVues and interviews. Most deadlines fall before Christmas. A candidate starting in January has missed most of the market.",
  },
  {
    when: "January to February",
    body: "A genuine second window: HSBC, Deutsche Bank and a number of mid-market and trading firms have historically had January openings or deadlines. If you started late, this is your wave.",
  },
  {
    when: "March to April",
    body: "Spring weeks run. Conversion mode. Offers for summer internships often arrive during, at the end of, or within four to six weeks after the week.",
  },
];

export const KILL_LIST = [
  "Two pages",
  "An objective or personal statement paragraph at the top",
  "Passive descriptions of the organisation instead of your actions",
  "Unexplained acronyms",
  "'References available on request'",
  "School email addresses or unprofessional handles",
  "US spelling on a UK application",
  "A PDF named cv_final_v7_REAL.pdf (name it Firstname_Lastname_CV.pdf)",
];

export const CHECKLISTS = [
  {
    title: "Before any application",
    items: [
      "CV proofread by two or more people",
      "Competitor-swap test passed",
      "Applied within seven days of opening",
      "Correct programme name everywhere",
      "File named properly",
    ],
  },
  {
    title: "Before any test",
    items: [
      "Provider identified",
      "Two or more timed mocks done",
      "Calculator, pen, paper, water",
      "Wired internet",
      "Do not disturb on",
    ],
  },
  {
    title: "Before any HireVue",
    items: [
      "Five STAR stories on one page",
      "Firm values and one deal on the cheat sheet",
      "Camera at eye level",
      "Formal dress",
      "Three practice recordings reviewed",
    ],
  },
  {
    title: "Before any assessment centre",
    items: [
      "Timekeeper trick loaded",
      "Names of fellow candidates learned fast",
      "'Yes, and' reflex drilled",
    ],
  },
  {
    title: "Offer season",
    items: ["Phone off do not disturb. Firms call mobiles with outcomes."],
  },
];

export const CONTENTS = [
  "The whole system in eight rules",
  "Part one: the six stages",
  "Part four: the shape of the year",
  "Part five: the CV kill-list",
  "Part six: the competitor-swap test",
  "Part seven: one script that works",
  "Part fifteen: the pre-flight checklists",
];

