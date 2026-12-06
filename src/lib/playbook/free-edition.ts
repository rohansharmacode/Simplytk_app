import type { Block, Span } from '@/lib/article';

/**
 * The free edition of the Spring Week Playbook, as on simplytk.com/spring-week-playbook/free
 * (src/components/playbook-reader.tsx on the site): every free page, in the site's order,
 * stopping where the free pages stop. Nothing paid is here: no price, no paywall page, no
 * comparison with the full edition and no pointers to its parts, because the iOS app sells
 * nothing and must not point to buying.
 */

export type PlaybookChapter = {
  /** Stable key, used to scroll the reader to the chapter. */
  id: string;
  /** The small line over the chapter title, e.g. "Part one". */
  kicker?: string;
  title: string;
  blocks: Block[];
};

export const PLAYBOOK_TITLE = 'The Spring Week Playbook';

/** The site page of the free edition. */
export const PLAYBOOK_FREE_PATH = '/spring-week-playbook/free';

/** The site page of the full playbook (Android only links to it; iOS never does). */
export const PLAYBOOK_PATH = '/spring-week-playbook';

/** One rule: its title in bold, then the body. */
function rule(title: string, body: string): Span[] {
  return [{ text: title, bold: true }, ` ${body}`];
}

export const FREE_EDITION: PlaybookChapter[] = [
  {
    id: 'cover',
    kicker: 'simplytk · Free edition',
    title: 'The Spring Week Application Playbook',
    blocks: [
      { type: 'p', text: '6 offers. One system.' },
      { type: 'h3', text: 'One first year’s cycle' },
      {
        type: 'list',
        items: ['60 applications', '56 reached a test or HireVue', '7 final rounds', '6 offers'],
      },
      { type: 'p', text: 'By Tanuj Kakumani · 2026-27 cycle' },
    ],
  },
  {
    id: 'rules',
    kicker: 'If you only read five pages',
    title: 'The whole system in eight rules',
    blocks: [
      {
        type: 'list',
        ordered: true,
        items: [
          rule(
            'Start the summer before first year.',
            'Decide rough lanes, finish your CV, write your five behavioural stories, start ten minutes of daily mental maths, and turn on tracker alerts. Several firms open in August and September, before you have attended a single lecture.',
          ),
          rule(
            'Build three tiers of 15-40 firms.',
            'Across banking, trading and at least one lower-competition lane. Never do your first attempt at any stage at a Tier 1 firm: complete a Tier 3 HireVue before Goldman sends you theirs.',
          ),
          rule(
            'Apply the day the alert lands.',
            'Complete every online test and HireVue within 48 hours. Most firms review nothing until it is done, so submitting the form and sitting on the invite for two weeks means you effectively have not applied.',
          ),
          rule(
            'The middle of the funnel is where cycles die.',
            'The CV screen rarely filters as brutally as people think. The tests, HireVues and early interviews are where most live applications end. Drill them before the wave hits, not during it, and record and review your practice HireVues.',
          ),
          rule(
            'Run the competitor-swap test on every written answer.',
            'And for every interview, build a one-page prep doc and only mention things you can defend two follow-ups deep. You author the follow-up territory; make it territory you want.',
          ),
          rule(
            'In group settings: second loudest.',
            'Volunteer as timekeeper, build on people by name, and say ‘yes, and’ instead of ‘no, but’. Dominance reads as arrogance, silence reads as absence, and second loudest is the whole rubric.',
          ),
          rule(
            'The offer is the semi-final.',
            'Conversion to a summer internship is decided during the week itself, not in October. Prep it, perform it, follow up. At several top banks the majority of summer seats go to former spring weekers.',
          ),
          rule(
            'Rejections are the base rate.',
            'Sub-5% acceptance means 15 applications and one offer is a good cycle. Judge your process, not any single outcome.',
          ),
        ],
      },
    ],
  },
  {
    id: 'stages',
    kicker: 'Part one',
    title: 'The six stages every firm builds from',
    blocks: [
      {
        type: 'p',
        text: 'No spring week uses all six; most use three or four. But across 15-25 applications you will hit every one of them, so you prepare for all six.',
      },
      {
        type: 'list',
        ordered: true,
        items: [
          'Application submission: CV, sometimes a cover letter, sometimes written questions. Always present.',
          'Online tests: numerical, verbal, logical, situational judgement, game-based, or trading-specific maths.',
          'HireVue or pre-recorded video interview.',
          'Telephone interview.',
          'Live video interview.',
          'Assessment centre: a group exercise or case study.',
        ],
      },
      {
        type: 'p',
        text: 'Many firms will not look at any part of your application until you have completed the HireVue or online test. “Apply early” really means “complete every gated stage early”.',
      },
    ],
  },
  {
    id: 'calendar',
    kicker: 'Part four',
    title: 'The shape of the year',
    blocks: [
      {
        type: 'p',
        text: 'Dates shift every year and tracker alerts handle the exact ones for you. The shape does not change.',
      },
      { type: 'h3', text: 'June to August' },
      {
        type: 'p',
        text: 'Decide rough divisional interests. Write your master CV and get the one-page version to done. Register for SEO London, upReach or GAIN if eligible. Start light test practice. Turn on tracker alerts.',
      },
      { type: 'h3', text: 'September to October' },
      {
        type: 'p',
        text: 'The main wave. Most major firms open, and the most competitive close within four to six weeks or fill on rolling review. Apply the day the opening lands, and complete any test or HireVue within 48 hours.',
      },
      { type: 'h3', text: 'November to December' },
      {
        type: 'p',
        text: 'Second wave of openings, first wave of tests, HireVues and interviews. Most deadlines fall before Christmas. A candidate starting in January has missed most of the market.',
      },
      { type: 'h3', text: 'January to February' },
      {
        type: 'p',
        text: 'A genuine second window: HSBC, Deutsche Bank and a number of mid-market and trading firms have historically had January openings or deadlines. If you started late, this is your wave.',
      },
      { type: 'h3', text: 'March to April' },
      {
        type: 'p',
        text: 'Spring weeks run. Conversion mode. Offers for summer internships often arrive during, at the end of, or within four to six weeks after the week.',
      },
      {
        type: 'p',
        text: 'A rushed application in the first hour is worse than an excellent one on day five. The people who send 100 sloppy applications and get nothing are not evidence that volume fails; they are evidence that quality times volume is a product, and zero times anything is zero. The way you get both is preparing your materials before portals open.',
      },
    ],
  },
  {
    id: 'cv',
    kicker: 'Part five',
    title: 'The CV kill-list',
    blocks: [
      {
        type: 'p',
        text: 'Your CV does most of the rejecting. Firms know you are 18 or 19; they expect evidence of ability, drive and interestingness, presented flawlessly. At a firm skimming thousands of CVs, sloppiness is the cheapest possible reason to say no.',
      },
      {
        type: 'list',
        items: [
          'Two pages',
          'An objective or personal statement paragraph at the top',
          'Passive descriptions of the organisation instead of your actions',
          'Unexplained acronyms',
          '‘References available on request’',
          'School email addresses or unprofessional handles',
          'US spelling on a UK application',
          'A PDF named cv_final_v7_REAL.pdf (name it Firstname_Lastname_CV.pdf)',
        ],
      },
      { type: 'h3', text: 'The rule for every bullet' },
      {
        type: 'p',
        text: 'Context, then action, then result, opening with a strong active verb and ending with a number.',
      },
      { type: 'callout', text: '“Member of school investment club and helped organise events”' },
      { type: 'p', text: 'becomes' },
      {
        type: 'callout',
        text: '“Co-ran school investment society (60 members); built a six-stock mock portfolio that returned 14% over two terms and presented weekly market updates to 40+ students”',
      },
      {
        type: 'p',
        text: [
          'Want it checked against a real target first? The ',
          { text: 'CV rater', path: '/cv-rater' },
          ' is free and scores it the way a screener at your firm would.',
        ],
      },
    ],
  },
  {
    id: 'swap',
    kicker: 'Part six',
    title: 'The competitor-swap test',
    blocks: [
      {
        type: 'p',
        text: 'Most banks ask one to three written questions of 150-300 words instead of, or alongside, a cover letter: why this role, why this firm, and a wildcard. This is the quality check for the second one.',
      },
      {
        type: 'callout',
        text: 'Read your “why this firm” answer and mentally replace the firm’s name with its closest competitor. If the answer still works, it has failed.',
      },
      {
        type: 'p',
        text: 'Specificity comes from named recent deals, programme names, awards, annual report details, regions and sector strengths, campaigns, and, with permission, named employees you have spoken to. This takes effort, which is exactly why it works: most applicants recycle one letter across ten firms and it is obvious.',
      },
    ],
  },
  {
    id: 'script',
    kicker: 'Part seven',
    title: 'One script that works',
    blocks: [
      {
        type: 'p',
        text: 'Networking will not rescue a bad application, but it multiplies a good one. The connection request, inside LinkedIn’s 300-character limit, on the mutual-ground pattern:',
      },
      {
        type: 'callout',
        text: '“Hi [Name], I hope you’re well! I went to [same school / grew up in the same area / same society] and I’m a first year at [uni] exploring [division]. Your path to [firm] stood out to me, so I thought I’d reach out. Would you be open to a quick chat? [You]”',
      },
      {
        type: 'p',
        text: 'Genuine mutual ground, a light and honest compliment about their path, one clear and small ask. Start two or more weeks before a firm’s applications open.',
      },
    ],
  },
  {
    id: 'checklists',
    kicker: 'Part fifteen',
    title: 'The pre-flight checklists',
    blocks: [
      {
        type: 'p',
        text: 'Run before every stage. A checklist you actually run beats a thorough one you do not.',
      },
      { type: 'h3', text: 'Before any application' },
      {
        type: 'list',
        items: [
          'CV proofread by two or more people',
          'Competitor-swap test passed',
          'Applied within seven days of opening',
          'Correct programme name everywhere',
          'File named properly',
        ],
      },
      { type: 'h3', text: 'Before any test' },
      {
        type: 'list',
        items: [
          'Provider identified',
          'Two or more timed mocks done',
          'Calculator, pen, paper, water',
          'Wired internet',
          'Do not disturb on',
        ],
      },
      { type: 'h3', text: 'Before any HireVue' },
      {
        type: 'list',
        items: [
          'Five STAR stories on one page',
          'Firm values and one deal on the cheat sheet',
          'Camera at eye level',
          'Formal dress',
          'Three practice recordings reviewed',
        ],
      },
      { type: 'h3', text: 'Before any assessment centre' },
      {
        type: 'list',
        items: ['Timekeeper trick loaded', 'Names of fellow candidates learned fast', '‘Yes, and’ reflex drilled'],
      },
      { type: 'h3', text: 'Offer season' },
      { type: 'list', items: ['Phone off do not disturb. Firms call mobiles with outcomes.'] },
      {
        type: 'p',
        text: [
          'The loop all of this runs on is free: alerts on at the ',
          { text: 'live tracker', path: '/internship-tracker' },
          ', apply the same day, drill at ',
          { text: 'OA prep', path: '/oa-prep' },
          ' before the wave hits, rehearse in the ',
          { text: 'interview course', path: '/interview-course' },
          '.',
        ],
      },
    ],
  },
];
