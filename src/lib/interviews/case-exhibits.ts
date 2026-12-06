/**
 * Exhibit reading: the chart-and-table moment of a consulting case. An
 * interviewer slides a page across the desk and says "what do you make of
 * this?", and the mark is for the so-what, not for reading the numbers
 * aloud. Each exhibit here is a small table with one question of the three
 * kinds a case asks: compute the number, name the insight, or judge what to
 * do next. Written originally for simplytk in the style of the exhibits in
 * the public MBB sample cases and the MBA casebooks, with the arithmetic
 * checked by the test.
 *
 * Pure module: shared by the drill and the tests.
 */

export type ExhibitSkill = 'compute' | 'insight' | 'judgment';

export const EXHIBIT_SKILL_LABELS: Record<ExhibitSkill, string> = {
  compute: 'Compute the number',
  insight: 'Name the so-what',
  judgment: 'Decide what to do next',
};

export interface CaseExhibit {
  id: string;
  /** The exhibit's title, as the slide would carry it. */
  title: string;
  /** One line of context: who the client is and what they asked. */
  context: string;
  columns: string[];
  rows: (string | number)[][];
  /** A footnote under the table, when the exhibit needs one. */
  note?: string;
  question: string;
  options: [string, string, string, string];
  correct: number;
  explanation: string;
  skill: ExhibitSkill;
}

export const CASE_EXHIBIT_QUESTIONS = 10;
export const CASE_EXHIBIT_SECONDS = 60;
export const CASE_EXHIBIT_MAX_SCORE = CASE_EXHIBIT_QUESTIONS;

export const CASE_EXHIBITS: CaseExhibit[] = [
  {
    id: 'retail-margin',
    title: 'Client P&L, last two years (£m)',
    context: 'A UK clothing retailer asks why profits have fallen while sales have grown.',
    columns: ['', '2024', '2025'],
    rows: [
      ['Revenue', 500, 520],
      ['Cost of goods sold', 300, 330],
      ['Selling and admin', 120, 125],
    ],
    question: 'What is the headline from this exhibit?',
    options: [
      'Operating margin fell from 16% to about 12.5%, because cost of goods grew 10% on 4% revenue growth',
      'Profit rose because revenue rose',
      'Selling and admin costs are the problem: they grew faster than anything else',
      'Margin is flat; the fall in profit is a rounding effect',
    ],
    correct: 0,
    explanation:
      'Operating profit went from 80 (16% of 500) to 65 (12.5% of 520). Revenue grew 4%, cost of goods 10%, selling and admin 4%: the cost of goods line is the whole story, and the next question is price, mix or supplier cost.',
    skill: 'insight',
  },
  {
    id: 'share-shift',
    title: 'Revenue by competitor (£m)',
    context: 'A consumer goods client wants to know who is winning in its category.',
    columns: ['Competitor', '2023', '2025'],
    rows: [
      ['Client', 200, 240],
      ['Rival B', 150, 210],
      ['Rival C', 100, 90],
      ['Rival D', 50, 60],
      ['Total market', 500, 600],
    ],
    question: 'Which company gained the most market share?',
    options: [
      'The client: it added the most revenue',
      'Rival B: its share rose from 30% to 35%',
      'Rival D: it grew fastest in percentage terms',
      'Nobody: every company grew',
    ],
    correct: 1,
    explanation:
      'Share, not revenue, is the question. Client 40% to 40%, B 30% to 35%, C 20% to 15%, D 10% to 10%. The client grew exactly with the market and B took five points from C.',
    skill: 'compute',
  },
  {
    id: 'segment-cut',
    title: 'Profit by customer segment (£m)',
    context: 'A logistics client is considering dropping its smallest segment.',
    columns: ['Segment', 'Revenue', 'Cost to serve', 'Profit'],
    rows: [
      ['Large accounts', 120, 90, 30],
      ['Mid-market', 80, 70, 10],
      ['Small business', 40, 45, -5],
    ],
    note: 'Cost to serve includes an allocation of shared warehouse and fleet costs.',
    question: 'The CEO wants to exit the small business segment. What should you say first?',
    options: [
      'Agree: the segment loses £5m and exiting it adds £5m of profit',
      'Ask how much of the £45m is shared cost that would stay and be reallocated to the other segments',
      'Recommend exiting mid-market as well, since its margin is thin',
      'Suggest raising small business prices by 12.5% to break even',
    ],
    correct: 1,
    explanation:
      'The footnote is the exhibit. If a chunk of the £45m is allocated fixed cost, exiting removes the £40m of revenue but not the cost, and the other segments pick it up. Avoidable cost is the number that decides it.',
    skill: 'judgment',
  },
  {
    id: 'price-test',
    title: 'Price test results',
    context: 'A subscription app tested three price points in matched cities. Unit cost is £6.',
    columns: ['Price', 'Units sold'],
    rows: [
      ['£10', 1000],
      ['£12', 850],
      ['£14', 700],
    ],
    question: 'Which price maximises profit?',
    options: ['£10', '£12', '£14', 'They are the same within rounding'],
    correct: 2,
    explanation:
      'Profit per unit is price minus £6: 4 x 1,000 = 4,000; 6 x 850 = 5,100; 8 x 700 = 5,600. Revenue peaks at £12 but profit keeps rising to £14, which is the trap in the exhibit.',
    skill: 'compute',
  },
  {
    id: 'entry-country',
    title: 'Candidate markets for entry',
    context: 'A UK insurer wants to pick one Asian market to enter.',
    columns: ['Market', 'Size (£m)', 'Growth', 'Competitors', 'Typical margin'],
    rows: [
      ['X', 2000, '3%', 8, '10%'],
      ['Y', 800, '15%', 2, '18%'],
      ['Z', 1500, '6%', 5, '12%'],
    ],
    question: 'On this exhibit alone, which market looks most attractive, and why?',
    options: [
      'X: it is the biggest, so the prize is largest',
      'Y: fast growth, few competitors and the best margins outweigh its smaller size',
      'Z: it balances size and growth',
      'None: the client should stay in the UK',
    ],
    correct: 1,
    explanation:
      "Y grows five times faster than X with a quarter of the competitors and the highest margin; at 15% a year it doubles in five years. Size alone is X's only argument. The follow-up is what it costs to enter Y and whether the client can win there.",
    skill: 'insight',
  },
  {
    id: 'mau-trend',
    title: 'Monthly active users',
    context: "A fintech client's board wants to know how fast the app is growing.",
    columns: ['Month', 'Active users'],
    rows: [
      ['January', '100,000'],
      ['February', '110,000'],
      ['March', '121,000'],
      ['April', '133,000'],
      ['May', '146,000'],
      ['June', '161,000'],
    ],
    question: 'Roughly what is the monthly growth rate?',
    options: [
      'About 5% a month',
      'About 10% a month',
      'About 12,000 users a month, linear',
      'About 60% a month',
    ],
    correct: 1,
    explanation:
      'Each month is the previous one times 1.1: 100 to 110 to 121 to 133. The absolute increase rises every month, so it is compounding at 10%, not linear.',
    skill: 'compute',
  },
  {
    id: 'cost-structure',
    title: 'Factory cost structure',
    context: "A manufacturer's materials supplier has raised prices by 20%.",
    columns: ['Cost line', 'Share of total cost'],
    rows: [
      ['Labour', '40%'],
      ['Materials', '35%'],
      ['Energy', '15%'],
      ['Other', '10%'],
    ],
    question: 'What happens to total unit cost if nothing else changes?',
    options: ['Up 20%', 'Up 7%', 'Up 35%', 'Up 3.5%'],
    correct: 1,
    explanation: '20% on the 35% materials share is 7% of total cost: 0.35 x 0.20 = 0.07.',
    skill: 'compute',
  },
  {
    id: 'capacity',
    title: 'Plant capacity and demand',
    context: 'A bottling client has won a contract it is not sure it can serve.',
    columns: ['Metric', 'Value'],
    rows: [
      ['Shifts per day', 2],
      ['Hours per shift', 8],
      ['Operating days a year', 300],
      ['Units per hour', 50],
      ['Demand next year (units)', '300,000'],
    ],
    question: 'How does capacity compare with demand?',
    options: [
      'Capacity is 240,000 units, 20% short of demand',
      'Capacity is 300,000 units, exactly enough',
      'Capacity is 480,000 units, double demand',
      'Capacity is 120,000 units, less than half of demand',
    ],
    correct: 0,
    explanation:
      '2 x 8 x 300 x 50 = 240,000 units. Demand is 300,000, so the plant needs 25% more capacity (a third shift, weekends, or faster lines) or the client loses 60,000 units of sales.',
    skill: 'compute',
  },
  {
    id: 'synergy-multiple',
    title: 'Proposed acquisition',
    context: 'A private equity client is weighing a bolt-on acquisition.',
    columns: ['Item', '£m'],
    rows: [
      ['Target revenue', 400],
      ['Target EBITDA', 50],
      ['Price offered', 500],
      ['Expected annual cost synergies', 60],
    ],
    question: 'What multiple of EBITDA is the client paying once synergies are included?',
    options: ['10x', '8.3x', '4.5x', '12x'],
    correct: 2,
    explanation:
      'Headline multiple is 500 / 50 = 10x. With synergies EBITDA is 110, so 500 / 110 is about 4.5x. The deal only works if the £60m is real and achievable, which is the next question.',
    skill: 'compute',
  },
  {
    id: 'funnel',
    title: 'Customer funnel, last quarter',
    context: 'A software client wants to double paying customers and asks where to focus.',
    columns: ['Stage', 'Customers'],
    rows: [
      ['Website visitors', '200,000'],
      ['Free sign-ups', '40,000'],
      ['Paying customers', '2,000'],
      ['Still paying after 12 months', '1,400'],
    ],
    question: 'Which step of the funnel is weakest?',
    options: [
      'Visitor to sign-up, at 20%',
      'Sign-up to paying, at 5%',
      'Paying to retained, at 70%',
      'The funnel is healthy at every step',
    ],
    correct: 1,
    explanation:
      'Conversions are 20%, 5% and 70%. Free users rarely convert, so the lever is the free-to-paid step: trial design, pricing, onboarding. Doubling the top of the funnel would cost far more than doubling a 5% conversion.',
    skill: 'insight',
  },
  {
    id: 'ltv-cac',
    title: 'Unit economics per customer',
    context: 'A meal-kit client asks whether its marketing spend pays back.',
    columns: ['Metric', 'Value'],
    rows: [
      ['Customer acquisition cost', '£120'],
      ['Gross margin per customer per month', '£8'],
      ['Average customer life', '24 months'],
    ],
    question: 'What is the lifetime value to acquisition cost ratio?',
    options: ['0.6x', '1.6x', '3.0x', '15x'],
    correct: 1,
    explanation:
      'Lifetime value is 8 x 24 = £192; 192 / 120 = 1.6x. Investors look for 3x or more, so either acquisition must get cheaper or customers must stay longer.',
    skill: 'compute',
  },
  {
    id: 'profit-bridge',
    title: 'Profit bridge, last year to this year (£m)',
    context: "An industrial client's profit fell and the board wants to know why.",
    columns: ['Driver', 'Effect'],
    rows: [
      ["Last year's profit", 50],
      ['Price', '+10'],
      ['Volume', '-15'],
      ['Input costs', '-8'],
      ['Product mix', '+3'],
    ],
    question: "What is this year's profit, and what drove the change?",
    options: [
      '£40m; volume loss is the biggest single driver, partly offset by price',
      '£60m; price rises more than covered the volume loss',
      '£40m; input costs are the biggest driver',
      '£50m; the drivers cancel out',
    ],
    correct: 0,
    explanation:
      '50 + 10 - 15 - 8 + 3 = 40. The £15m volume loss is the largest bar, and a price rise alongside a volume fall suggests the price rise itself cost volume: elasticity is the next question.',
    skill: 'insight',
  },
  {
    id: 'region-profit',
    title: 'Revenue and margin by region',
    context: 'An asset manager wants to know where its profit actually comes from.',
    columns: ['Region', 'Revenue (£m)', 'Operating margin'],
    rows: [
      ['UK', 300, '12%'],
      ['Hong Kong', 150, '20%'],
      ['Singapore', 100, '22%'],
      ['Germany', 200, '5%'],
    ],
    question: 'Which region contributes the most profit?',
    options: [
      'Singapore, with the highest margin',
      'Hong Kong',
      'The UK',
      'Germany, with the second-largest revenue',
    ],
    correct: 2,
    explanation:
      'Profit is revenue times margin: UK 36, Hong Kong 30, Singapore 22, Germany 10. The highest margin is not the biggest profit pool, which is the point of the exhibit.',
    skill: 'compute',
  },
  {
    id: 'cost-benchmark',
    title: 'Unit cost benchmark',
    context: 'A packaging client makes 1 million units a year and asks how it compares.',
    columns: ['Company', 'Cost per unit'],
    rows: [
      ['Client', '£52'],
      ['Competitor A', '£45'],
      ['Competitor B', '£48'],
      ['Competitor C', '£60'],
    ],
    question: "If the client matched Competitor A's unit cost, how much would annual profit rise?",
    options: ['£4m', '£7m', '£8m', '£15m'],
    correct: 1,
    explanation:
      '52 - 45 = £7 a unit, times 1 million units: £7m. Matching the best in class is the ceiling; a realistic target is the gap to B, worth £4m.',
    skill: 'compute',
  },
  {
    id: 'churn-reasons',
    title: 'Why customers left (exit survey)',
    context: 'A broadband client plans to add streaming features to cut churn.',
    columns: ['Reason', 'Share of leavers'],
    rows: [
      ['Price too high', '45%'],
      ['Poor customer service', '25%'],
      ['Missing features', '20%'],
      ['Moved house or other', '10%'],
    ],
    question: 'What does the exhibit say about the plan?',
    options: [
      'It is well targeted: features are a top-three reason',
      'It addresses a fifth of churn at most; price and service explain 70% and should come first',
      'It will fail because customers who moved house cannot be won back',
      'Nothing: survey data is unreliable',
    ],
    correct: 1,
    explanation:
      'Features explain 20% of leavers. Even a perfect feature launch leaves 70% of churn untouched, so the first conversation is pricing and service, with features third.',
    skill: 'judgment',
  },
  {
    id: 'channel-mix',
    title: 'Revenue by channel',
    context: 'A department store group is proud of its online growth.',
    columns: ['', '2020', '2025'],
    rows: [
      ['Total revenue (£m)', 400, 500],
      ['Share from stores', '80%', '55%'],
      ['Share from online', '20%', '45%'],
    ],
    question: 'What happened to store revenue?',
    options: [
      'It grew with the total, from 320 to 400',
      'It fell from £320m to £275m despite total revenue growing',
      'It was flat at about £320m',
      'It cannot be worked out from shares',
    ],
    correct: 1,
    explanation:
      "80% of 400 is 320; 55% of 500 is 275. Online went from 80 to 225, so the group's growth is entirely online and the store estate is shrinking in absolute terms, which changes the question from growth to store economics.",
    skill: 'compute',
  },
  {
    id: 'break-even',
    title: 'New product launch economics',
    context: 'A beverage client is deciding whether to launch a new range.',
    columns: ['Item', 'Value'],
    rows: [
      ['Launch and fixed costs per year', '£2,000,000'],
      ['Selling price per unit', '£3.00'],
      ['Variable cost per unit', '£0.50'],
      ['Expected first-year volume', '600,000 units'],
    ],
    question: 'How many units must the range sell to break even, and does the forecast clear it?',
    options: [
      '800,000 units; the forecast falls short',
      '666,667 units; the forecast falls short',
      '400,000 units; the forecast clears it',
      '2,000,000 units; the forecast falls far short',
    ],
    correct: 0,
    explanation:
      'Contribution is 3.00 - 0.50 = £2.50 a unit; 2,000,000 / 2.5 = 800,000 units. At 600,000 units the range loses £500,000 in year one, so the case turns on year-two volume or a lower fixed cost base.',
    skill: 'compute',
  },
  {
    id: 'hospital-waits',
    title: 'Waiting lists by department',
    context: 'A health service client has budget for one improvement programme.',
    columns: ['Department', 'Patients waiting', 'Average wait (days)'],
    rows: [
      ['Outpatients', '10,000', 20],
      ['Diagnostics', '5,000', 40],
      ['Surgery', '2,000', 60],
    ],
    question:
      'Where would cutting the average wait by 10 days remove the most patient-days of waiting?',
    options: [
      'Surgery: it has the longest wait',
      'Diagnostics: it is in the middle on both measures',
      'Outpatients: 10,000 patients times 10 days',
      'They are equal: 10 days is 10 days',
    ],
    correct: 2,
    explanation:
      'Patient-days saved is patients times days: 100,000 for outpatients, 50,000 for diagnostics, 20,000 for surgery. The longest wait is not the biggest pool; whether a surgical day matters more than an outpatient day is the judgment call that follows.',
    skill: 'insight',
  },
  {
    id: 'payback-ramp',
    title: 'Automation investment',
    context: 'A warehouse client is weighing a £12m automation project.',
    columns: ['Year', 'Annual saving (£m)'],
    rows: [
      ['Year 1', 2],
      ['Year 2', 4],
      ['Year 3', 6],
      ['Year 4', 6],
    ],
    question: 'What is the payback period?',
    options: ['2 years', '3 years', '4 years', 'Just under 2.7 years'],
    correct: 1,
    explanation:
      'Cumulative savings: 2, 6, 12. The £12m is recovered at the end of year three. Dividing 12 by an average saving gives a wrong answer because the savings ramp.',
    skill: 'compute',
  },
  {
    id: 'price-cut',
    title: 'Proposed price cut',
    context: 'A sales director wants to cut price to win volume.',
    columns: ['Item', 'Current', 'Proposed'],
    rows: [
      ['Price per unit', '£50', '£45'],
      ['Unit cost', '£30', '£30'],
      ['Volume', '100,000', '?'],
    ],
    question: 'How much extra volume is needed just to keep profit flat?',
    options: ['10% more', 'About 33% more', '20% more', '50% more'],
    correct: 1,
    explanation:
      'Profit today is 20 x 100,000 = £2m. At £45 the margin is £15, so flat profit needs 133,333 units: a third more volume for a 10% price cut. Only worth it if the market is very price-elastic.',
    skill: 'compute',
  },
  {
    id: 'rep-productivity',
    title: 'Sales team productivity',
    context: 'A B2B client asks where its sales force could do better.',
    columns: ['Team', 'Reps', 'Revenue (£m)'],
    rows: [
      ['North', 10, 5.0],
      ['South', 8, 4.8],
      ['Central', 12, 4.8],
    ],
    question: "If Central matched South's revenue per rep, how much revenue would that add?",
    options: ['£1.2m', '£2.4m', '£0.6m', '£4.8m'],
    correct: 1,
    explanation:
      "Revenue per rep: North 500k, South 600k, Central 400k. Lifting Central's 12 reps by 200k each adds £2.4m. The question underneath is whether Central's territory or its people explain the gap.",
    skill: 'compute',
  },
  {
    id: 'segment-value',
    title: 'Category by price tier',
    context: 'A spirits client is deciding which tier to launch into. The category is worth £10bn.',
    columns: ['Tier', 'Share of volume', 'Share of value'],
    rows: [
      ['Premium', '20%', '40%'],
      ['Mid', '50%', '45%'],
      ['Budget', '30%', '15%'],
    ],
    question: 'How does the premium price per bottle compare with budget?',
    options: ['About twice', 'About four times', 'About the same', 'About eight times'],
    correct: 1,
    explanation:
      'Price index is value share over volume share: premium 40 / 20 = 2.0, budget 15 / 30 = 0.5. Premium bottles sell for four times budget ones, and premium is £4bn of value from a fifth of the volume.',
    skill: 'compute',
  },
  {
    id: 'project-choice',
    title: 'Three candidate projects',
    context: 'A utility client can fund one project this year.',
    columns: ['Project', 'Investment (£m)', 'Annual return (£m)'],
    rows: [
      ['Grid upgrade', 1.0, 0.3],
      ['Smart meters', 2.0, 0.5],
      ['Leak detection', 0.5, 0.2],
    ],
    question: 'Which project pays back fastest?',
    options: [
      'Grid upgrade, at about 3.3 years',
      'Smart meters, at 4 years',
      'Leak detection, at 2.5 years',
      'They are all within a year of each other',
    ],
    correct: 2,
    explanation:
      'Payback is investment over return: 3.3, 4.0 and 2.5 years. Leak detection is fastest and cheapest; smart meters has the largest absolute return, which is a different criterion the interviewer may push on.',
    skill: 'compute',
  },
  {
    id: 'growth-decomposition',
    title: 'Revenue growth decomposition',
    context:
      'A food client reports 12% revenue growth and the board wants to know how much is real volume.',
    columns: ['Driver', 'Contribution'],
    rows: [
      ['Price', '+4%'],
      ['Mix (shift to premium lines)', '+2%'],
      ['Volume', '?'],
      ['Total revenue growth', '+12%'],
    ],
    question: 'Roughly how much did volume grow?',
    options: ['About 6%', 'About 12%', 'About 8%', 'Volume fell'],
    correct: 0,
    explanation:
      'Growth drivers add roughly: 12 - 4 - 2 = 6% volume. Half of the headline growth is price and mix, which do not repeat the way volume does.',
    skill: 'compute',
  },
];

/**
 * The exhibit with its options in a random order and `correct` remapped, so
 * the right answer never sits in the same slot. Call once per draw.
 */
export function withShuffledExhibitOptions(
  exhibit: CaseExhibit,
  random: () => number = Math.random,
): CaseExhibit {
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const options = order.map((source) => exhibit.options[source]) as CaseExhibit['options'];
  return { ...exhibit, options, correct: order.indexOf(exhibit.correct) };
}

/** `count` distinct exhibits, shuffled, each with its options shuffled. */
export function drawCaseExhibits(
  count: number = CASE_EXHIBIT_QUESTIONS,
  random: () => number = Math.random,
): CaseExhibit[] {
  const pool = [...CASE_EXHIBITS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool
    .slice(0, Math.min(count, pool.length))
    .map((e) => withShuffledExhibitOptions(e, random));
}
