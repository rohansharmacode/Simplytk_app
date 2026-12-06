/**
 * Structuring drill: the two minutes at the start of a case where the
 * candidate lays out how they will attack the problem. The prompts live here
 * (copied from simplytk.com's src/lib/case-structure.ts). The website's AI
 * marker and its model structures stay on the server: the app has no route for
 * them yet, so the app offers a self-check and the AI marking on the website.
 *
 * The marking deliberately never compares a structure against one stored
 * answer: the complaint students make about every structuring tool is that
 * a valid but different tree gets marked down. The rubric asks whether the
 * tree is tailored, MECE, prioritised and hypothesis-led, and the model
 * structures are shown as two of several valid ways in.
 */

export type CaseType =
  | 'profitability'
  | 'market_entry'
  | 'market_sizing'
  | 'growth'
  | 'pricing'
  | 'new_product'
  | 'ma'
  | 'pe_due_diligence'
  | 'operations'
  | 'competitive_response'
  | 'public_sector';

export const CASE_TYPE_LABELS: Record<CaseType, string> = {
  profitability: 'Profitability',
  market_entry: 'Market entry',
  market_sizing: 'Market sizing',
  growth: 'Growth strategy',
  pricing: 'Pricing',
  new_product: 'New product',
  ma: 'M&A',
  pe_due_diligence: 'PE due diligence',
  operations: 'Operations',
  competitive_response: 'Competitive response',
  public_sector: 'Public sector',
};

export const CASE_TYPES = Object.keys(CASE_TYPE_LABELS) as CaseType[];

/** Where the client sits; the prompt's numbers and vocabulary follow. */
export type CaseRegion = 'uk' | 'hk' | 'sg' | 'global';

export const CASE_REGION_LABELS: Record<CaseRegion, string> = {
  uk: 'UK',
  hk: 'Hong Kong',
  sg: 'Singapore',
  global: 'Global',
};

export interface StructurePrompt {
  id: string;
  type: CaseType;
  region: CaseRegion;
  /** The case opening, as the interviewer reads it. */
  prompt: string;
  /** Answers to the clarifying questions a candidate usually asks, shown on request. */
  clarifications: string[];
}

export const STRUCTURE_SECONDS = 120;

export const STRUCTURE_PROMPTS: StructurePrompt[] = [
  {
    id: 'coffee-profit',
    type: 'profitability',
    region: 'uk',
    prompt:
      'Our client is a chain of 120 coffee shops across the UK. Revenue has grown 5% a year for three years, but profit has fallen by a third over the same period. The CEO has asked us to find out why and what to do about it.',
    clarifications: [
      'Profit means operating profit; it fell from £18m to £12m.',
      'No major acquisitions or store closures in the period.',
      "Competitors' margins appear stable, as far as the client knows.",
    ],
  },
  {
    id: 'hk-wealth-profit',
    type: 'profitability',
    region: 'hk',
    prompt:
      "Our client is the Hong Kong private banking arm of a European bank. Assets under management have grown 20% in two years, yet the division's profit before tax is flat. The regional head wants to know why and what levers exist.",
    clarifications: [
      'Fee revenue grew 8%; staff and compliance costs grew faster.',
      'Client numbers grew mainly in the lower wealth tiers.',
      "The bank's other Asian booking centre is Singapore.",
    ],
  },
  {
    id: 'sg-ev-entry',
    type: 'market_entry',
    region: 'sg',
    prompt:
      'Our client is a Chinese electric vehicle maker considering entering the Singapore passenger car market. Should it enter, and if so how?',
    clarifications: [
      'Singapore sells about 35,000 new cars a year under its certificate of entitlement quota.',
      'The client sells in Europe and Southeast Asia already but has no Singapore presence.',
      'Success means a profitable 10% share within five years.',
    ],
  },
  {
    id: 'uk-gym-entry',
    type: 'market_entry',
    region: 'uk',
    prompt:
      'Our client is a US budget gym chain with 600 sites at home and none abroad. It is considering the UK as its first international market. How should it decide?',
    clarifications: [
      "The client's model is £20 a month, no contract, 24-hour access, minimal staff.",
      'The UK already has two large budget chains.',
      'The board wants a recommendation on whether to enter and the entry route.',
    ],
  },
  {
    id: 'hk-coffee-sizing',
    type: 'market_sizing',
    region: 'hk',
    prompt:
      'Estimate the annual revenue of takeaway coffee sold in Hong Kong. Walk me through your approach before you put numbers in.',
    clarifications: [
      'Takeaway means bought from a cafe or kiosk to drink elsewhere, not supermarket coffee.',
      "Hong Kong's population is about 7.5 million.",
      'Use round numbers and say where you would check them.',
    ],
  },
  {
    id: 'uk-ev-chargers',
    type: 'market_sizing',
    region: 'uk',
    prompt:
      'How many public electric vehicle charging points will the UK need by 2030? Set out how you would estimate it.',
    clarifications: [
      'Public means on-street, car park and forecourt chargers, not home chargers.',
      'The UK has around 33 million cars today.',
      "Assume the government's target that most new cars are electric by 2030.",
    ],
  },
  {
    id: 'sg-bank-growth',
    type: 'growth',
    region: 'sg',
    prompt:
      "Our client is one of Singapore's three local banks. Its retail division has grown 3% a year while the market grew 6%. The CEO wants a plan to double the division's growth rate within three years.",
    clarifications: [
      'The division covers deposits, cards, mortgages and wealth for mass and mass-affluent customers.',
      'Digital-only competitors have taken share in cards and deposits.',
      'The bank can invest, but wants the plan to be profitable by year three.',
    ],
  },
  {
    id: 'uk-saas-growth',
    type: 'growth',
    region: 'uk',
    prompt:
      'Our client is a UK software company selling accounting tools to small businesses. Growth has slowed from 40% to 15% a year. Where should it look for its next phase of growth?',
    clarifications: [
      'The client has 200,000 subscribers at £25 a month and a 12% annual churn rate.',
      'It sells only in the UK and only to businesses under 50 staff.',
      'Its investors expect a return to 30% growth.',
    ],
  },
  {
    id: 'hk-airline-pricing',
    type: 'pricing',
    region: 'hk',
    prompt:
      'Our client is a Hong Kong airline launching a premium economy cabin on its long-haul routes. How should it price the new cabin?',
    clarifications: [
      'Economy fares average HK$6,000 return and business HK$30,000 on the routes in question.',
      'Premium economy will take 24 seats from the economy cabin.',
      'Competitors on the routes already sell premium economy.',
    ],
  },
  {
    id: 'uk-pharma-pricing',
    type: 'pricing',
    region: 'uk',
    prompt:
      'Our client is a pharmaceutical company launching a new migraine treatment in the UK. What price should it set?',
    clarifications: [
      'The drug prevents migraines in about 40% of patients who do not respond to existing treatment.',
      'The NHS will be the main buyer and assesses cost per quality-adjusted life year.',
      'Existing treatments cost £500 to £1,500 a year per patient.',
    ],
  },
  {
    id: 'sg-super-app',
    type: 'new_product',
    region: 'sg',
    prompt:
      'Our client is a Singapore ride-hailing and delivery platform considering launching a digital bank for its drivers and merchants. Should it, and what would the product need to look like?',
    clarifications: [
      'The platform has 10 million users and 300,000 drivers and merchants in Singapore and the region.',
      'A digital bank licence has already been granted.',
      'The board wants the bank to break even within four years.',
    ],
  },
  {
    id: 'uk-supermarket-product',
    type: 'new_product',
    region: 'uk',
    prompt:
      'Our client is a UK supermarket considering a paid loyalty subscription offering free delivery and member prices for £8 a month. Should it launch?',
    clarifications: [
      'The client has 12 million loyalty card holders and 25% of grocery sales are online.',
      'Rivals have launched similar subscriptions in the last two years.',
      'Delivery currently costs the client about £6 an order.',
    ],
  },
  {
    id: 'hk-insurer-ma',
    type: 'ma',
    region: 'hk',
    prompt:
      'Our client is a Hong Kong life insurer considering acquiring a smaller rival with a strong agency force in the mainland visitor segment. Should it go ahead?',
    clarifications: [
      "The target would add 15% to the client's premiums and is priced at 1.2 times embedded value.",
      'Mainland visitor sales swing with border policy and have been volatile.',
      'The client has the capital and no competing bidder is known.',
    ],
  },
  {
    id: 'uk-brewer-ma',
    type: 'ma',
    region: 'uk',
    prompt:
      'Our client is a large brewer considering acquiring a fast-growing UK craft beer brand. How should it evaluate the deal?',
    clarifications: [
      'The target has £40m of revenue growing 30% a year and is loss-making.',
      'The asking price is £200m.',
      "The client's own brands are losing share to craft.",
    ],
  },
  {
    id: 'sg-pe-logistics',
    type: 'pe_due_diligence',
    region: 'sg',
    prompt:
      'Our client is a private equity fund looking at a Singapore-based cold chain logistics company serving Southeast Asia. What would you want to know before the fund bids?',
    clarifications: [
      'The company has S$300m of revenue, 15% EBITDA margins and warehouses in four countries.',
      'The fund targets a 2.5 times return over five years.',
      'The seller is a founder looking to retire.',
    ],
  },
  {
    id: 'uk-pe-dental',
    type: 'pe_due_diligence',
    region: 'uk',
    prompt:
      'A private equity client is considering buying a chain of 80 UK dental practices. How would you assess whether it is a good investment?',
    clarifications: [
      'Half of revenue is NHS contracts, half private treatment.',
      'The chain has grown by buying practices from retiring dentists.',
      'The fund would plan to double the chain and sell in five years.',
    ],
  },
  {
    id: 'hk-port-ops',
    type: 'operations',
    region: 'hk',
    prompt:
      'Our client operates container terminals in Hong Kong. Throughput has fallen 10% in three years as shipping lines move volume to Shenzhen. The client wants to cut unit costs by 20% without losing more volume. Where should it look?',
    clarifications: [
      'Costs are mainly labour, equipment, energy and land leases.',
      'Berth utilisation is around 60%.',
      'Automation has been studied but not implemented.',
    ],
  },
  {
    id: 'uk-rail-ops',
    type: 'operations',
    region: 'uk',
    prompt:
      'Our client is a UK train operator. Punctuality has dropped below its target and penalty payments are mounting. Diagnose the problem and set out what to fix.',
    clarifications: [
      'Delays are measured at arrival; the operator is penalised for delays it causes, not infrastructure faults.',
      'Fleet, crew rostering and station dwell times are all in scope.',
      'The target is 90% of trains within five minutes.',
    ],
  },
  {
    id: 'sg-telco-response',
    type: 'competitive_response',
    region: 'sg',
    prompt:
      "Our client is Singapore's largest mobile operator. A new entrant has launched unlimited data plans at half the client's price. How should the client respond?",
    clarifications: [
      'The client has 45% share and the highest network quality scores.',
      "The entrant rents capacity on a rival's network.",
      'The client has lost 2% of customers in six months.',
    ],
  },
  {
    id: 'uk-bank-response',
    type: 'competitive_response',
    region: 'uk',
    prompt:
      'Our client is a UK high street bank. Digital banks now open more current accounts than it does among under-30s. The board asks what to do.',
    clarifications: [
      'The client still holds 20% of all UK current accounts and most of its customers are over 40.',
      'Its app scores below the digital banks on reviews.',
      'Branch costs are a third of the retail cost base.',
    ],
  },
  {
    id: 'hk-housing-public',
    type: 'public_sector',
    region: 'hk',
    prompt:
      'The Hong Kong government has asked us how to shorten the waiting time for public rental housing, currently over five years, within a fixed budget. How would you approach it?',
    clarifications: [
      'Around 130,000 households are on the list.',
      'Land supply and construction time are the stated constraints.',
      'Success is a waiting time under four years in five years.',
    ],
  },
  {
    id: 'uk-nhs-public',
    type: 'public_sector',
    region: 'uk',
    prompt:
      'An NHS hospital trust has asked us to reduce the number of patients who miss outpatient appointments, currently 12% of bookings. Structure the problem.',
    clarifications: [
      'Each missed appointment costs the trust about £160.',
      'The trust books 800,000 outpatient appointments a year.',
      'Reminders are sent by letter and, for some clinics, by text.',
    ],
  },
];

export function findStructurePrompt(id: string): StructurePrompt | null {
  return STRUCTURE_PROMPTS.find((p) => p.id === id) ?? null;
}

/** Marks on the four things a structure is judged for, 1 to 5 each. */
export interface StructureScores {
  tailored: number;
  mece: number;
  prioritised: number;
  hypothesis: number;
}

export const STRUCTURE_SCORE_LABELS: Record<keyof StructureScores, string> = {
  tailored: 'Tailored to the case',
  mece: 'MECE buckets',
  prioritised: 'Prioritised',
  hypothesis: 'Hypothesis-led',
};

/** What each of the four marks asks, as the website's marker puts it, for the self-check. */
export const STRUCTURE_CHECKS: Record<keyof StructureScores, string> = {
  tailored: 'It uses the facts of this case, not a generic framework (profitability tree, 3Cs, 4Ps).',
  mece: 'The buckets do not overlap and leave no obvious gap.',
  prioritised: 'I said which branch matters most, and why.',
  hypothesis: 'I gave a view on where the answer probably lies, or the question that would settle it first.',
};

export const STRUCTURE_CHECK_KEYS = Object.keys(STRUCTURE_CHECKS) as (keyof StructureScores)[];

/** The website only marks a structure of at least this many characters. */
export const STRUCTURE_MIN_CHARS = 40;

/** A self-check band from 1 to 5: one for turning up, one more for each check met. */
export function selfCheckBand(checked: number): number {
  return Math.max(1, Math.min(5, 1 + Math.round(checked)));
}

/** The prompts that match the filters, as the website's type and market pickers do. */
export function filterStructurePrompts(type: CaseType | 'any', region: CaseRegion | 'any'): StructurePrompt[] {
  return STRUCTURE_PROMPTS.filter(
    (p) => (type === 'any' || p.type === type) && (region === 'any' || p.region === region),
  );
}

/** A prompt from the pool, preferring ones not done this visit; null for an empty pool. */
export function drawStructurePrompt(
  pool: StructurePrompt[],
  done: ReadonlySet<string>,
  rand: () => number = Math.random,
): StructurePrompt | null {
  const fresh = pool.filter((p) => !done.has(p.id));
  const from = fresh.length > 0 ? fresh : pool;
  if (from.length === 0) return null;
  return from[Math.floor(rand() * from.length)];
}
