/**
 * Verbal Statements: six tabs of prose about one company, and a run of
 * statements each judged true, false or cannot say.
 *
 * This is the format of Aon's scales verbal (formerly cut-e), the verbal
 * reasoning test in the same family as the scales numerical that Nomura, UBS,
 * Morgan Stanley and BNP Paribas send for spring weeks and internships. Prep
 * sites and candidates describe it the same way: information about a
 * fictional company spread across six tabs (Structure, Strategy, Principles,
 * Products and services, Locations, Executive board), a statement below them,
 * and the candidate finds the tab that settles it and answers true, false or
 * cannot say. The clock is most consistently reported at 49 statements in 12
 * minutes, about fifteen seconds each. Candidates who sat it in the 2026/27
 * cycle put the share of cannot say statements at about a fifth, which is
 * what the split here follows.
 *
 * What the drill has to get right is not the reading, it is ambiguity. A true
 * statement has to be entailed by a tab, a false one contradicted by it, and
 * a cannot say statement has to be one the six tabs, read together, neither
 * confirm nor deny. So the tabs are written from a structured brief, every
 * statement is built from a structured claim the module evaluates against
 * that brief, and every cannot say claim names the fact it pretends to be
 * about so a guard can scan the rendered text and confirm the fact is not
 * there.
 *
 * Pure, and rand is injectable, so the server and the page generate the same
 * session from the same seed and the tests can reproduce any statement. See
 * docs/verbal-statements.md for where the format came from and which parts
 * are reported rather than published.
 */

/** 12345 as "12,345". Copied from the site's data-statements.ts, the only thing used from it. */
export function thousands(value: number): string {
  const sign = value < 0 ? "-" : "";
  const [whole, fraction] = Math.abs(value).toString().split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${grouped}${fraction ? `.${fraction}` : ""}`;
}

/** Seconds per run: 49 statements in 12 minutes, the most reported clock. */
export const VERBAL_STATEMENTS_DURATION = 720;

/** Statements per run. The most consistently reported count. */
export const VERBAL_STATEMENTS_COUNT = 49;

/**
 * Cannot say statements per run: about a fifth, the share candidates report.
 * Ten of forty nine.
 */
export const VERBAL_CANNOT_SAY_COUNT = 10;

/**
 * The most a run can be worth: one point per statement, nothing deducted.
 * Prep sites report a deduction on the real test; Aon does not publish one,
 * so this is our choice and the page says so.
 */
export const VERBAL_STATEMENTS_MAX_SCORE = VERBAL_STATEMENTS_COUNT;

export type VerbalAnswer = "true" | "false" | "cannot_say";

export const VERBAL_ANSWERS: readonly VerbalAnswer[] = ["true", "false", "cannot_say"];

export const VERBAL_ANSWER_LABELS: Record<VerbalAnswer, string> = {
  true: "True",
  false: "False",
  cannot_say: "Cannot say",
};

export function isVerbalAnswer(value: unknown): value is VerbalAnswer {
  return typeof value === "string" && (VERBAL_ANSWERS as readonly string[]).includes(value);
}

export type VerbalTabKey =
  | "structure"
  | "strategy"
  | "principles"
  | "products"
  | "locations"
  | "board";

/** The six tabs, in the order the real test is reported to show them. */
export const VERBAL_TABS: readonly VerbalTabKey[] = [
  "structure",
  "strategy",
  "principles",
  "products",
  "locations",
  "board",
];

export const VERBAL_TAB_NAMES: Record<VerbalTabKey, string> = {
  structure: "Structure",
  strategy: "Strategy",
  principles: "Principles",
  products: "Products and services",
  locations: "Locations",
  board: "Executive board",
};

export function isVerbalTabKey(value: unknown): value is VerbalTabKey {
  return typeof value === "string" && (VERBAL_TABS as readonly string[]).includes(value);
}

/* -------------------------------------------------------------------------
 * The brief: everything the tabs say, as data.
 * ---------------------------------------------------------------------- */

export interface Division {
  name: string;
  head: string;
  staff: number;
}

export type ProductModel = "subscription" | "one-off";

export interface Product {
  name: string;
  division: string;
  launched: number;
  model: ProductModel;
}

export interface Site {
  city: string;
  country: string;
  /** "office", or the industry's facility ("warehouse", "data centre"). */
  kind: string;
  opened: number;
}

export interface BoardMember {
  name: string;
  /** "chair", "chief executive", "chief financial officer", and so on. */
  role: string;
  joined: number;
  previously: string;
  /** A division this member also leads, for exactly one member. */
  leads?: string;
}

export interface CompanyBrief {
  company: string;
  /** "a logistics group": the noun phrase the Structure tab opens with. */
  industry: string;
  founded: number;
  founder: string;
  headOffice: { city: string; country: string };
  divisions: Division[];
  totalStaff: number;
  /** Central services run under the chief operating officer. */
  centralServices: string[];
  strategy: {
    horizon: number;
    /** Percentage points of growth a year. */
    growthTarget: number;
    newMarket: { city: string; country: string; year: number };
    investment: { amount: number; area: string; division: string };
    headcount: { direction: "rise" | "fall" | "hold"; change: number };
    /** The sector of a planned acquisition, or null when none is planned. */
    acquisition: string | null;
  };
  principles: {
    values: string[];
    volunteeringDays: number;
    trainingDays: number;
    pensionMatch: number;
    netZeroYear: number;
  };
  products: Product[];
  bestSeller: string;
  withdrawn: { name: string; division: string; year: number };
  warrantyMonths: number;
  /** Every site other than the head office. */
  sites: Site[];
  board: BoardMember[];
  /** The rendered prose, one array of paragraphs per tab. */
  tabs: Record<VerbalTabKey, string[]>;
}

/* -------------------------------------------------------------------------
 * Claims.
 * ---------------------------------------------------------------------- */

export type Comparator = "more" | "fewer";

/**
 * What a statement asserts, in a form the module can evaluate. The statement
 * text is written from the claim, never the other way round, so the words on
 * screen and the answer the server holds can never drift apart.
 */
export type VerbalClaim =
  | { kind: "foundedYear"; year: number }
  | { kind: "foundedRelative"; relation: "before" | "after"; year: number }
  | { kind: "founder"; name: string }
  | { kind: "ceoFounded" }
  | { kind: "headOfficeCity"; city: string }
  | { kind: "divisionCount"; count: number }
  | { kind: "divisionHead"; division: string; head: string }
  | { kind: "divisionStaff"; division: string; comparator: Comparator; threshold: number }
  | { kind: "divisionRank"; division: string; position: "largest" | "smallest" }
  | { kind: "totalStaff"; comparator: Comparator; threshold: number }
  | { kind: "centralService"; service: string; present: boolean }
  | { kind: "serviceUnder"; service: string; role: string }
  | { kind: "growthTarget"; comparator: Comparator; threshold: number }
  | { kind: "newMarketCountry"; country: string }
  | { kind: "newMarketYear"; year: number }
  | { kind: "firstAbroad" }
  | { kind: "investmentAmount"; comparator: Comparator; threshold: number }
  | { kind: "investmentArea"; area: string }
  | { kind: "investmentDivision"; division: string }
  | { kind: "headcountPlan"; direction: "rise" | "fall" | "hold" }
  | { kind: "acquisitionPlanned"; planned: boolean }
  | { kind: "acquisitionSector"; sector: string }
  | { kind: "value"; value: string }
  | { kind: "valueCount"; count: number }
  | { kind: "volunteeringDays"; days: number }
  | { kind: "trainingDays"; comparator: Comparator; threshold: number }
  | { kind: "pensionMatch"; percent: number }
  | { kind: "netZero"; relation: "by" | "before"; year: number }
  | { kind: "vacanciesInternalFirst"; internalFirst: boolean }
  | { kind: "supplierAudit"; before: boolean }
  | { kind: "productDivision"; product: string; division: string }
  | { kind: "productLaunched"; product: string; year: number }
  | { kind: "productOlder"; product: string; other: string }
  | { kind: "productModel"; product: string; model: ProductModel }
  | { kind: "bestSeller"; product: string }
  | { kind: "bestSellerDivision"; division: string }
  | { kind: "withdrawnYear"; year: number }
  | { kind: "onSale"; product: string }
  | { kind: "warranty"; comparator: Comparator; months: number }
  | { kind: "productCount"; division: string; count: number }
  | { kind: "siteInCity"; city: string }
  | { kind: "siteCount"; count: number }
  | { kind: "siteOpened"; city: string; year: number }
  | { kind: "siteOlder"; city: string; other: string }
  | { kind: "siteKind"; city: string; siteKind: string }
  | { kind: "siteCountry"; city: string; country: string }
  | { kind: "boardRole"; name: string; role: string }
  | { kind: "boardJoined"; name: string; year: number }
  | { kind: "boardEarlier"; name: string; other: string }
  | { kind: "boardSize"; count: number }
  | { kind: "boardPrevious"; name: string; employer: string }
  | { kind: "longestServing"; name: string }
  | { kind: "boardLeads"; name: string; division: string }
  | { kind: "headOnBoard"; division: string }
  /**
   * A fact the tabs do not hold. `fact` names a guard in ABSENT_FACT_GUARDS,
   * so the checker can prove the rendered text is silent on it.
   */
  | { kind: "cannotSay"; fact: string };

export interface VerbalStatementsProblem {
  statement: string;
  /**
   * Where the evidence lives, or for a cannot say statement the tab it
   * pretends to be about. Recorded against the tab the player had open for
   * the readout; it never affects the score.
   */
  tab: VerbalTabKey;
  /** What the server checks the submitted answer against. */
  answer: VerbalAnswer;
  /** Shown in the review, quoting what settles the statement. */
  explanation: string;
  /** The structured claim the statement was written from. */
  claim: VerbalClaim;
  /**
   * The brief, carried on the first problem of a session only, so a stored
   * session holds one copy of the tabs rather than forty nine. The page reads
   * it through `sessionBrief`, and the verifier reads only `answer`.
   */
  data?: CompanyBrief;
}

/* -------------------------------------------------------------------------
 * Random helpers.
 * ---------------------------------------------------------------------- */

function randInt(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** "1 day", "3 days". */
function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function joinWithAnd(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/* -------------------------------------------------------------------------
 * Pools.
 * ---------------------------------------------------------------------- */

interface Industry {
  company: string[];
  industry: string;
  divisions: { name: string; products: [string, string] }[];
  /** The kind of site the company has besides offices. */
  facility: string;
  investmentAreas: string[];
  acquisitionSectors: string[];
}

const INDUSTRIES: readonly Industry[] = [
  {
    company: ["Harbourline Group", "Meridian Freight", "Castlebridge Logistics"],
    industry: "a logistics group",
    divisions: [
      { name: "Freight", products: ["RoadLink", "SeaLane"] },
      { name: "Parcels", products: ["NextDay", "LockerDrop"] },
      { name: "Warehousing", products: ["StockHold", "ColdStore"] },
      { name: "Customs", products: ["ClearPass", "TariffDesk"] },
    ],
    facility: "warehouse",
    investmentAreas: ["electric vehicles", "route planning software", "sorting equipment"],
    acquisitionSectors: ["courier services", "cold storage", "customs brokerage"],
  },
  {
    company: ["Ashgrove Software", "Kestrel Systems", "Tallow Digital"],
    industry: "a software company",
    divisions: [
      { name: "Payments", products: ["PayFlow", "Ledgerly"] },
      { name: "Analytics", products: ["Insight", "Panorama"] },
      { name: "Security", products: ["Sentinel", "Keyring"] },
      { name: "Workflow", products: ["Runway", "Queue"] },
    ],
    facility: "data centre",
    investmentAreas: ["machine learning", "data centre capacity", "developer tooling"],
    acquisitionSectors: ["identity verification", "fraud detection", "document automation"],
  },
  {
    company: ["Orchard Foods", "Beckwith and Sons", "Fennel Street Foods"],
    industry: "a food retailer",
    divisions: [
      { name: "Stores", products: ["Everyday", "Finest"] },
      { name: "Online", products: ["Doorstep", "Weekly Box"] },
      { name: "Wholesale", products: ["Trade Supply", "Bulk Fresh"] },
      { name: "Cafes", products: ["Corner Cafe", "Grab and Go"] },
    ],
    facility: "distribution centre",
    investmentAreas: ["store refits", "the online platform", "refrigeration"],
    acquisitionSectors: ["bakery chains", "meal kit delivery", "convenience stores"],
  },
  {
    company: ["Ridgeway Engineering", "Thornton Vale", "Lambert and Frost"],
    industry: "an engineering firm",
    divisions: [
      { name: "Rail", products: ["TrackSense", "SignalOne"] },
      { name: "Water", products: ["FlowGuard", "PipeScan"] },
      { name: "Energy", products: ["GridWatch", "TurbineCare"] },
      { name: "Buildings", products: ["SiteView", "StructaCheck"] },
    ],
    facility: "workshop",
    investmentAreas: ["inspection drones", "apprenticeships", "testing laboratories"],
    acquisitionSectors: ["surveying", "tunnelling", "renewable maintenance"],
  },
  {
    company: ["Bramwell Press", "Quillon Publishing", "Northlight Media"],
    industry: "a publisher",
    divisions: [
      { name: "Books", products: ["Bramble Classics", "Field Guides"] },
      { name: "Journals", products: ["Review Quarterly", "Open Archive"] },
      { name: "Learning", products: ["StudyPath", "ExamReady"] },
      { name: "Events", products: ["Summit Series", "Author Live"] },
    ],
    facility: "distribution centre",
    investmentAreas: ["audio production", "the learning platform", "printing equipment"],
    acquisitionSectors: ["podcast networks", "language courses", "academic journals"],
  },
];

const FIRST_NAMES = [
  "Amara",
  "Bilal",
  "Chloe",
  "Daniel",
  "Elena",
  "Farah",
  "George",
  "Hannah",
  "Idris",
  "Jasmine",
  "Kwame",
  "Leila",
  "Marcus",
  "Nadia",
  "Oliver",
  "Priya",
  "Rafael",
  "Sofia",
  "Tomas",
  "Yusuf",
];

const SURNAMES = [
  "Adeyemi",
  "Brennan",
  "Castellano",
  "Dubois",
  "Eriksen",
  "Fitzgerald",
  "Grant",
  "Hussain",
  "Ivanova",
  "Jensen",
  "Khan",
  "Lindqvist",
  "Moreau",
  "Nakamura",
  "Okafor",
  "Patel",
  "Quinn",
  "Rossi",
  "Sharma",
  "Walsh",
];

const PLACES: readonly { city: string; country: string }[] = [
  { city: "London", country: "the United Kingdom" },
  { city: "Manchester", country: "the United Kingdom" },
  { city: "Edinburgh", country: "the United Kingdom" },
  { city: "Birmingham", country: "the United Kingdom" },
  { city: "Leeds", country: "the United Kingdom" },
  { city: "Glasgow", country: "the United Kingdom" },
  { city: "Bristol", country: "the United Kingdom" },
  { city: "Cardiff", country: "the United Kingdom" },
  { city: "New York", country: "the United States" },
  { city: "Boston", country: "the United States" },
  { city: "Denver", country: "the United States" },
  { city: "Seattle", country: "the United States" },
  { city: "Dublin", country: "Ireland" },
  { city: "Amsterdam", country: "the Netherlands" },
  { city: "Rotterdam", country: "the Netherlands" },
  { city: "Lisbon", country: "Portugal" },
  { city: "Madrid", country: "Spain" },
  { city: "Milan", country: "Italy" },
  { city: "Munich", country: "Germany" },
  { city: "Frankfurt", country: "Germany" },
  { city: "Warsaw", country: "Poland" },
  { city: "Stockholm", country: "Sweden" },
  { city: "Copenhagen", country: "Denmark" },
  { city: "Singapore", country: "Singapore" },
  { city: "Toronto", country: "Canada" },
  { city: "Sydney", country: "Australia" },
  { city: "Cape Town", country: "South Africa" },
  { city: "Tokyo", country: "Japan" },
  { city: "Mumbai", country: "India" },
  { city: "Chicago", country: "the United States" },
  { city: "Austin", country: "the United States" },
];

/** Countries with enough cities in PLACES for a head office and five sites. */
const DOMESTIC_COUNTRIES = ["the United Kingdom", "the United States"];

const VALUES = [
  "candour",
  "craft",
  "thrift",
  "service",
  "curiosity",
  "care",
  "pace",
  "rigour",
  "openness",
  "patience",
];

const CENTRAL_SERVICES = ["Finance", "Legal", "People", "Technology", "Procurement", "Facilities"];

const EMPLOYERS = [
  "Harwell and Co",
  "Northgate Partners",
  "Brightwater",
  "Calder Industries",
  "Sefton Bank",
  "Ostrander",
  "Pinewood Holdings",
  "Greyfriars Consulting",
  "Vantage Retail",
  "Halcyon Energy",
];

const BOARD_ROLES = [
  "chief financial officer",
  "chief operating officer",
  "chief technology officer",
  "general counsel",
  "people director",
  "chief commercial officer",
];

/* -------------------------------------------------------------------------
 * The brief.
 * ---------------------------------------------------------------------- */

/**
 * Staff counts that read as distinct: every pair at least eight percent
 * apart, so "the largest division" and every threshold has a clear answer.
 */
function distinctStaff(count: number, rand: () => number): number[] {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const staff = Array.from({ length: count }, () => randInt(rand, 12, 240) * 10);
    let clear = true;
    for (let i = 0; i < staff.length && clear; i += 1) {
      for (let j = i + 1; j < staff.length && clear; j += 1) {
        if (Math.abs(staff[i] - staff[j]) < 0.08 * Math.max(staff[i], staff[j])) clear = false;
      }
    }
    if (clear) return staff;
  }
  return Array.from({ length: count }, (_, index) => 400 + index * 300);
}

function distinctYears(count: number, min: number, max: number, rand: () => number): number[] {
  const years = new Set<number>();
  let guard = 0;
  while (years.size < count && guard < 500) {
    years.add(randInt(rand, min, max));
    guard += 1;
  }
  let fill = min;
  while (years.size < count) {
    years.add(fill);
    fill += 1;
  }
  return [...years];
}

/**
 * One fictional company: an industry profile, then every fact the tabs will
 * state, then the tabs rendered from those facts.
 */
export function generateCompanyBrief(rand: () => number): CompanyBrief {
  const profile = pick(INDUSTRIES, rand);
  const company = pick(profile.company, rand);
  const founded = randInt(rand, 1978, 2012);

  // People: enough distinct names for the founder, the board and the
  // division heads, with no first name or surname used twice, so a statement
  // about "Priya" can only ever mean one person.
  const firsts = shuffle(FIRST_NAMES, rand);
  const lasts = shuffle(SURNAMES, rand);
  const names = firsts.map((first, index) => `${first} ${lasts[index]}`);
  let nameAt = 0;
  const nextName = () => names[nameAt++];

  const divisionCount = randInt(rand, 3, 4);
  const chosen = shuffle(profile.divisions, rand).slice(0, divisionCount);
  const staff = distinctStaff(divisionCount, rand);
  const divisions: Division[] = chosen.map((division, index) => ({
    name: division.name,
    head: nextName(),
    staff: staff[index],
  }));
  const totalStaff = divisions.reduce((sum, division) => sum + division.staff, 0);
  const centralServices = shuffle(CENTRAL_SERVICES, rand).slice(0, 3);

  // Places: a head office, three to five other sites, one of them the
  // industry's facility, and a new market in a country the company is not
  // in. A quarter of companies are domestic, every site in the head office's
  // country, so "the first site abroad" can be true as well as false.
  const home = rand() < 0.25 ? pick(DOMESTIC_COUNTRIES, rand) : null;
  const places = shuffle(home ? PLACES.filter((place) => place.country === home) : PLACES, rand);
  const headOffice = places[0];
  const siteCount = Math.min(randInt(rand, 3, 5), places.length - 1);
  const siteYears = distinctYears(siteCount, founded + 1, 2024, rand);
  const facilityAt = randInt(rand, 0, siteCount - 1);
  const sites: Site[] = places.slice(1, 1 + siteCount).map((place, index) => ({
    city: place.city,
    country: place.country,
    kind: index === facilityAt ? profile.facility : "office",
    opened: siteYears[index],
  }));
  const usedCountries = new Set([headOffice.country, ...sites.map((site) => site.country)]);
  const newPlace = shuffle(PLACES, rand).find((place) => !usedCountries.has(place.country))!;
  const horizon = randInt(rand, 2028, 2030);

  // Products: two per division, one withdrawn, one best seller.
  const productYears = distinctYears(divisionCount * 2, founded + 1, 2025, rand);
  const products: Product[] = chosen.flatMap((division, index) =>
    division.products.map((name, at) => ({
      name,
      division: division.name,
      launched: productYears[index * 2 + at],
      model: rand() < 0.5 ? ("subscription" as const) : ("one-off" as const),
    })),
  );
  const bestSeller = pick(products, rand).name;
  const withdrawnDivision = pick(divisions, rand);
  const withdrawnPool = profile.divisions.find((d) => d.name === withdrawnDivision.name)!;
  const withdrawn = {
    name: `${withdrawnPool.products[0]} Classic`,
    division: withdrawnDivision.name,
    year: randInt(rand, 2019, 2025),
  };

  // The board: a chair, a chief executive, and four to five more roles. One
  // of the others also leads a division, so the Structure tab names them.
  const roles = [
    "chair",
    "chief executive",
    ...shuffle(BOARD_ROLES, rand).slice(0, randInt(rand, 3, 4)),
  ];
  const joinYears = distinctYears(roles.length, founded + 1, 2025, rand);
  const employers = shuffle(EMPLOYERS, rand);
  const board: BoardMember[] = roles.map((role, index) => ({
    name: nextName(),
    role,
    joined: joinYears[index],
    previously: employers[index],
  }));
  const leader = board[randInt(rand, 2, board.length - 1)];
  const led = pick(divisions, rand);
  leader.leads = led.name;
  led.head = leader.name;
  // Sometimes the founder still sits on the board, as chair or chief
  // executive, which is what makes "the chief executive founded the company"
  // a fair statement either way.
  const founderOnBoard = rand() < 0.5;
  const founder = founderOnBoard ? board[randInt(rand, 0, 1)].name : nextName();

  const investmentDivision = pick(divisions, rand).name;
  const headcountRoll = rand();
  const headcount =
    headcountRoll < 0.5
      ? { direction: "rise" as const, change: randInt(rand, 5, 40) * 10 }
      : headcountRoll < 0.8
        ? { direction: "fall" as const, change: randInt(rand, 3, 15) * 10 }
        : { direction: "hold" as const, change: 0 };

  const brief: CompanyBrief = {
    company,
    industry: profile.industry,
    founded,
    founder,
    headOffice,
    divisions,
    totalStaff,
    centralServices,
    strategy: {
      horizon,
      growthTarget: randInt(rand, 4, 12),
      newMarket: {
        city: newPlace.city,
        country: newPlace.country,
        year: randInt(rand, 2027, horizon),
      },
      investment: {
        amount: randInt(rand, 3, 60),
        area: pick(profile.investmentAreas, rand),
        division: investmentDivision,
      },
      headcount,
      acquisition: rand() < 0.6 ? pick(profile.acquisitionSectors, rand) : null,
    },
    principles: {
      values: shuffle(VALUES, rand).slice(0, 3),
      volunteeringDays: randInt(rand, 2, 6),
      trainingDays: randInt(rand, 3, 10),
      pensionMatch: randInt(rand, 3, 8),
      netZeroYear: pick([2030, 2035, 2040, 2045], rand),
    },
    products,
    bestSeller,
    withdrawn,
    warrantyMonths: pick([12, 18, 24, 36], rand),
    sites,
    board,
    tabs: { structure: [], strategy: [], principles: [], products: [], locations: [], board: [] },
  };
  brief.tabs = renderTabs(brief);
  return brief;
}

/** The prose the player reads, written from the brief and nothing else. */
export function renderTabs(brief: CompanyBrief): Record<VerbalTabKey, string[]> {
  const s = brief.strategy;
  const p = brief.principles;
  const headcount =
    s.headcount.direction === "hold"
      ? `Headcount will stay at its current level until ${s.horizon}.`
      : `Headcount will ${s.headcount.direction} by ${thousands(s.headcount.change)} by ${s.horizon}.`;
  const acquisition = s.acquisition
    ? `The plan includes one acquisition, a business in ${s.acquisition}.`
    : "No acquisitions are planned.";
  const byDivision = brief.divisions.map((division) => {
    const own = brief.products.filter((product) => product.division === division.name);
    const described = own.map(
      (product) =>
        `${product.name}, launched in ${product.launched}, is sold ${
          product.model === "subscription" ? "as a subscription" : "as a one-off purchase"
        }`,
    );
    return `The ${division.name} division sells ${joinWithAnd(own.map((product) => product.name))}. ${capitalise(described.join("; "))}.`;
  });
  const siteList = brief.sites.map(
    (site) =>
      `${site.kind === "office" ? "an office" : `a ${site.kind}`} in ${site.city} (${site.country}) opened in ${site.opened}`,
  );
  const chair = brief.board.find((member) => member.role === "chair")!;
  const others = brief.board.filter((member) => member.role !== "chair");
  return {
    structure: [
      `${brief.company} is ${brief.industry} founded in ${brief.founded} by ${brief.founder}. It is organised into ${brief.divisions.length} divisions: ${joinWithAnd(brief.divisions.map((d) => d.name))}.`,
      brief.divisions
        .map(
          (division) =>
            `The ${division.name} division, led by ${division.head}, employs ${thousands(division.staff)} people.`,
        )
        .join(" "),
      `In total the company employs ${thousands(brief.totalStaff)} people. Each division head reports to the chief executive. The company's central services are ${joinWithAnd(brief.centralServices)}, run from head office under the chief operating officer.`,
    ],
    strategy: [
      `The board has set out a plan running to ${s.horizon}. The company aims to grow by ${s.growthTarget}% a year over that period.`,
      `It will open its first site in ${s.newMarket.country}, an office in ${s.newMarket.city}, in ${s.newMarket.year}. £${s.investment.amount}m will be invested in ${s.investment.area} over the plan, most of it in the ${s.investment.division} division.`,
      `${headcount} ${acquisition}`,
    ],
    principles: [
      `The company has three stated values: ${joinWithAnd(p.values)}.`,
      `Staff may take ${p.volunteeringDays} days of volunteering leave a year, and every employee receives ${p.trainingDays} days of training a year. The company matches pension contributions up to ${p.pensionMatch}% of salary.`,
      `Every supplier is audited before its first order. Vacancies are advertised inside the company before they are advertised outside it. The company has committed to net zero emissions by ${p.netZeroYear}.`,
    ],
    products: [
      ...byDivision,
      `${brief.bestSeller} is the company's best-selling product. ${brief.withdrawn.name}, formerly sold by the ${brief.withdrawn.division} division, was withdrawn from sale in ${brief.withdrawn.year}. Every product carries a ${brief.warrantyMonths}-month warranty.`,
    ],
    locations: [
      `The company's head office is in ${brief.headOffice.city}, ${brief.headOffice.country}.`,
      `It has ${brief.sites.length} other sites: ${joinWithAnd(siteList)}.`,
    ],
    board: [
      `The executive board has ${brief.board.length} members. ${chair.name} chairs it, has been on the board since ${chair.joined} and joined from ${chair.previously}.`,
      others
        .map(
          (member) =>
            `${member.name}, the ${member.role}, has been on the board since ${member.joined} and joined from ${member.previously}${
              member.leads ? `; ${member.name} also leads the ${member.leads} division` : ""
            }.`,
        )
        .join(" "),
    ],
  };
}

/** Every tab's text in one string, for the cannot say guards. */
export function tabText(brief: CompanyBrief): string {
  return VERBAL_TABS.map((tab) => brief.tabs[tab].join(" ")).join(" ");
}

/* -------------------------------------------------------------------------
 * Evaluating claims.
 * ---------------------------------------------------------------------- */

function division(brief: CompanyBrief, name: string): Division | undefined {
  return brief.divisions.find((d) => d.name === name);
}

function product(brief: CompanyBrief, name: string): Product | undefined {
  return brief.products.find((p) => p.name === name);
}

function site(brief: CompanyBrief, city: string): Site | undefined {
  return brief.sites.find((s) => s.city === city);
}

function member(brief: CompanyBrief, name: string): BoardMember | undefined {
  return brief.board.find((m) => m.name === name);
}

function ceo(brief: CompanyBrief): BoardMember {
  return brief.board.find((m) => m.role === "chief executive")!;
}

function compare(value: number, comparator: Comparator, threshold: number): boolean {
  return comparator === "more" ? value > threshold : value < threshold;
}

/**
 * Whether the brief makes a claim true. Null for a cannot say claim, which
 * the brief by construction does not settle, and for a claim that names
 * something the brief does not hold, which the generator never issues.
 */
export function assessClaim(brief: CompanyBrief, claim: VerbalClaim): boolean | null {
  switch (claim.kind) {
    case "foundedYear":
      return brief.founded === claim.year;
    case "foundedRelative":
      return claim.relation === "before" ? brief.founded < claim.year : brief.founded > claim.year;
    case "founder":
      return brief.founder === claim.name;
    case "ceoFounded":
      return ceo(brief).name === brief.founder;
    case "headOfficeCity":
      return brief.headOffice.city === claim.city;
    case "divisionCount":
      return brief.divisions.length === claim.count;
    case "divisionHead": {
      const d = division(brief, claim.division);
      return d ? d.head === claim.head : null;
    }
    case "divisionStaff": {
      const d = division(brief, claim.division);
      return d ? compare(d.staff, claim.comparator, claim.threshold) : null;
    }
    case "divisionRank": {
      const d = division(brief, claim.division);
      if (!d) return null;
      const sorted = [...brief.divisions].sort((a, b) => b.staff - a.staff);
      return claim.position === "largest"
        ? sorted[0].name === d.name
        : sorted[sorted.length - 1].name === d.name;
    }
    case "totalStaff":
      return compare(brief.totalStaff, claim.comparator, claim.threshold);
    case "centralService":
      return brief.centralServices.includes(claim.service) === claim.present;
    case "serviceUnder":
      return brief.centralServices.includes(claim.service)
        ? claim.role === "chief operating officer"
        : null;
    case "growthTarget":
      return compare(brief.strategy.growthTarget, claim.comparator, claim.threshold);
    case "newMarketCountry":
      return brief.strategy.newMarket.country === claim.country;
    case "newMarketYear":
      return brief.strategy.newMarket.year === claim.year;
    case "firstAbroad":
      return brief.sites.every((s) => s.country === brief.headOffice.country);
    case "investmentAmount":
      return compare(brief.strategy.investment.amount, claim.comparator, claim.threshold);
    case "investmentArea":
      return brief.strategy.investment.area === claim.area;
    case "investmentDivision":
      return brief.strategy.investment.division === claim.division;
    case "headcountPlan":
      return brief.strategy.headcount.direction === claim.direction;
    case "acquisitionPlanned":
      return (brief.strategy.acquisition !== null) === claim.planned;
    case "acquisitionSector":
      return brief.strategy.acquisition === claim.sector;
    case "value":
      return brief.principles.values.includes(claim.value);
    case "valueCount":
      return brief.principles.values.length === claim.count;
    case "volunteeringDays":
      return brief.principles.volunteeringDays === claim.days;
    case "trainingDays":
      return compare(brief.principles.trainingDays, claim.comparator, claim.threshold);
    case "pensionMatch":
      return brief.principles.pensionMatch === claim.percent;
    case "netZero":
      return claim.relation === "by"
        ? brief.principles.netZeroYear === claim.year
        : brief.principles.netZeroYear < claim.year;
    case "vacanciesInternalFirst":
      return claim.internalFirst;
    case "supplierAudit":
      return claim.before;
    case "productDivision": {
      const p = product(brief, claim.product);
      return p ? p.division === claim.division : null;
    }
    case "productLaunched": {
      const p = product(brief, claim.product);
      return p ? p.launched === claim.year : null;
    }
    case "productOlder": {
      const p = product(brief, claim.product);
      const o = product(brief, claim.other);
      return p && o ? p.launched < o.launched : null;
    }
    case "productModel": {
      const p = product(brief, claim.product);
      return p ? p.model === claim.model : null;
    }
    case "bestSeller":
      return brief.bestSeller === claim.product;
    case "bestSellerDivision": {
      const p = product(brief, brief.bestSeller);
      return p ? p.division === claim.division : null;
    }
    case "withdrawnYear":
      return brief.withdrawn.year === claim.year;
    case "onSale":
      if (claim.product === brief.withdrawn.name) return false;
      return product(brief, claim.product) ? true : null;
    case "warranty":
      return compare(brief.warrantyMonths, claim.comparator, claim.months);
    case "productCount": {
      const d = division(brief, claim.division);
      if (!d) return null;
      return brief.products.filter((p) => p.division === d.name).length === claim.count;
    }
    case "siteInCity":
      return brief.headOffice.city === claim.city || site(brief, claim.city) !== undefined;
    case "siteCount":
      return brief.sites.length + 1 === claim.count;
    case "siteOpened": {
      const s = site(brief, claim.city);
      return s ? s.opened === claim.year : null;
    }
    case "siteOlder": {
      const s = site(brief, claim.city);
      const o = site(brief, claim.other);
      return s && o ? s.opened < o.opened : null;
    }
    case "siteKind": {
      const s = site(brief, claim.city);
      return s ? s.kind === claim.siteKind : null;
    }
    case "siteCountry": {
      const s = site(brief, claim.city);
      return s ? s.country === claim.country : null;
    }
    case "boardRole": {
      const m = member(brief, claim.name);
      return m ? m.role === claim.role : null;
    }
    case "boardJoined": {
      const m = member(brief, claim.name);
      return m ? m.joined === claim.year : null;
    }
    case "boardEarlier": {
      const m = member(brief, claim.name);
      const o = member(brief, claim.other);
      return m && o ? m.joined < o.joined : null;
    }
    case "boardSize":
      return brief.board.length === claim.count;
    case "boardPrevious": {
      const m = member(brief, claim.name);
      return m ? m.previously === claim.employer : null;
    }
    case "longestServing": {
      const m = member(brief, claim.name);
      if (!m) return null;
      return brief.board.every((other) => other.joined >= m.joined);
    }
    case "boardLeads": {
      const m = member(brief, claim.name);
      return m ? m.leads === claim.division : null;
    }
    case "headOnBoard": {
      const d = division(brief, claim.division);
      return d ? member(brief, d.head) !== undefined : null;
    }
    case "cannotSay":
      return null;
  }
}

/**
 * One key per question asked, so a run never asks the same thing twice in
 * different words: the head of one division, the launch year of one product,
 * one office's age against another's.
 */
export function claimKey(claim: VerbalClaim): string {
  switch (claim.kind) {
    case "divisionHead":
    case "divisionStaff":
    case "divisionRank":
    case "investmentDivision":
    case "productCount":
    case "headOnBoard":
    case "bestSellerDivision":
      return `${claim.kind}|${claim.division}`;
    case "centralService":
    case "serviceUnder":
      return `service|${claim.service}`;
    case "productDivision":
    case "productLaunched":
    case "productModel":
    case "onSale":
      return `${claim.kind}|${claim.product}`;
    case "productOlder":
      return `productOlder|${[claim.product, claim.other].sort().join("+")}`;
    case "siteOpened":
    case "siteKind":
    case "siteCountry":
      return `${claim.kind}|${claim.city}`;
    case "siteInCity":
      return `siteInCity|${claim.city}`;
    case "siteOlder":
      return `siteOlder|${[claim.city, claim.other].sort().join("+")}`;
    case "boardRole":
    case "boardJoined":
    case "boardPrevious":
    case "boardLeads":
      return `${claim.kind}|${claim.name}`;
    case "boardEarlier":
      return `boardEarlier|${[claim.name, claim.other].sort().join("+")}`;
    case "value":
      return `value|${claim.value}`;
    case "cannotSay":
      return `cannotSay|${claim.fact}`;
    case "foundedYear":
    case "foundedRelative":
      return "founded";
    case "netZero":
      return "netZero";
    case "acquisitionPlanned":
    case "acquisitionSector":
      return "acquisition";
    case "newMarketCountry":
    case "newMarketYear":
      return claim.kind;
    default:
      return claim.kind;
  }
}

/* -------------------------------------------------------------------------
 * Writing claims.
 * ---------------------------------------------------------------------- */

interface Written {
  statement: string;
  tab: VerbalTabKey;
  explanation: string;
}

function roleWithArticle(role: string): string {
  return role === "chair" ? "the chair" : `the ${role}`;
}

function moreOrFewer(
  comparator: Comparator,
  noun: "people" | "points" | "pounds" | "days" | "months",
): string {
  if (noun === "pounds") return comparator === "more" ? "more than" : "less than";
  return comparator === "more" ? "more than" : "fewer than";
}

/** The sentence and the evidence for a claim the brief can settle. */
export function writeClaim(brief: CompanyBrief, claim: VerbalClaim): Written | null {
  const s = brief.strategy;
  const p = brief.principles;
  switch (claim.kind) {
    case "foundedYear":
      return {
        statement: `${brief.company} was founded in ${claim.year}.`,
        tab: "structure",
        explanation: `The Structure tab says the company was founded in ${brief.founded}.`,
      };
    case "foundedRelative":
      return {
        statement: `${brief.company} was founded ${claim.relation} ${claim.year}.`,
        tab: "structure",
        explanation: `The Structure tab says the company was founded in ${brief.founded}.`,
      };
    case "founder":
      return {
        statement: `${claim.name} founded ${brief.company}.`,
        tab: "structure",
        explanation: `The Structure tab says the company was founded by ${brief.founder}.`,
      };
    case "ceoFounded":
      return {
        statement: "The chief executive founded the company.",
        tab: "board",
        explanation: `The Executive board tab names ${ceo(brief).name} as chief executive and the Structure tab names ${brief.founder} as the founder.`,
      };
    case "headOfficeCity":
      return {
        statement: `The company's head office is in ${claim.city}.`,
        tab: "locations",
        explanation: `The Locations tab puts the head office in ${brief.headOffice.city}.`,
      };
    case "divisionCount":
      return {
        statement: `The company is organised into ${claim.count} divisions.`,
        tab: "structure",
        explanation: `The Structure tab lists ${brief.divisions.length} divisions: ${joinWithAnd(brief.divisions.map((d) => d.name))}.`,
      };
    case "divisionHead": {
      const d = division(brief, claim.division);
      if (!d) return null;
      return {
        statement: `${claim.head} leads the ${claim.division} division.`,
        tab: "structure",
        explanation: `The Structure tab says the ${d.name} division is led by ${d.head}.`,
      };
    }
    case "divisionStaff": {
      const d = division(brief, claim.division);
      if (!d) return null;
      return {
        statement: `The ${claim.division} division employs ${moreOrFewer(claim.comparator, "people")} ${thousands(claim.threshold)} people.`,
        tab: "structure",
        explanation: `The Structure tab says the ${d.name} division employs ${thousands(d.staff)} people.`,
      };
    }
    case "divisionRank": {
      const d = division(brief, claim.division);
      if (!d) return null;
      const sorted = [...brief.divisions].sort((a, b) => b.staff - a.staff);
      const actual = claim.position === "largest" ? sorted[0] : sorted[sorted.length - 1];
      return {
        statement: `${claim.division} is the company's ${claim.position} division by headcount.`,
        tab: "structure",
        explanation: `The Structure tab gives the headcount of every division; the ${claim.position} is ${actual.name} with ${thousands(actual.staff)} people.`,
      };
    }
    case "totalStaff":
      return {
        statement: `The company employs ${moreOrFewer(claim.comparator, "people")} ${thousands(claim.threshold)} people in total.`,
        tab: "structure",
        explanation: `The Structure tab says the company employs ${thousands(brief.totalStaff)} people in total.`,
      };
    case "centralService":
      return {
        statement: `${claim.service} is one of the company's central services.`,
        tab: "structure",
        explanation: `The Structure tab names the central services as ${joinWithAnd(brief.centralServices)}.`,
      };
    case "serviceUnder":
      return {
        statement: `The ${claim.service} team is run under ${roleWithArticle(claim.role)}.`,
        tab: "structure",
        explanation: `The Structure tab says the central services, ${claim.service} among them, are run under the chief operating officer.`,
      };
    case "growthTarget":
      return {
        statement: `The company aims to grow by ${moreOrFewer(claim.comparator, "points")} ${claim.threshold}% a year.`,
        tab: "strategy",
        explanation: `The Strategy tab gives a target of ${s.growthTarget}% a year.`,
      };
    case "newMarketCountry":
      return {
        statement: `The company plans to open its first site in ${claim.country}.`,
        tab: "strategy",
        explanation: `The Strategy tab says the first new site will be in ${s.newMarket.country}, in ${s.newMarket.city}.`,
      };
    case "newMarketYear":
      return {
        statement: `The ${s.newMarket.city} office will open in ${claim.year}.`,
        tab: "strategy",
        explanation: `The Strategy tab says the ${s.newMarket.city} office will open in ${s.newMarket.year}.`,
      };
    case "firstAbroad": {
      const abroad = brief.sites.filter((x) => x.country !== brief.headOffice.country);
      return {
        statement: `The ${s.newMarket.city} office will be the company's first site outside ${brief.headOffice.country}.`,
        tab: "locations",
        explanation:
          abroad.length === 0
            ? `The Locations tab lists every site in ${brief.headOffice.country}, and the Strategy tab says ${s.newMarket.city} will be the first site in ${s.newMarket.country}.`
            : `The Locations tab already lists ${joinWithAnd(abroad.map((x) => `${x.city} in ${x.country}`))}.`,
      };
    }
    case "investmentAmount":
      return {
        statement: `The company will invest ${moreOrFewer(claim.comparator, "pounds")} £${claim.threshold}m over the plan.`,
        tab: "strategy",
        explanation: `The Strategy tab says £${s.investment.amount}m will be invested over the plan.`,
      };
    case "investmentArea":
      return {
        statement: `The investment set out in the plan is going into ${claim.area}.`,
        tab: "strategy",
        explanation: `The Strategy tab says the investment is going into ${s.investment.area}.`,
      };
    case "investmentDivision":
      return {
        statement: `Most of the planned investment is going to the ${claim.division} division.`,
        tab: "strategy",
        explanation: `The Strategy tab says most of the investment goes to the ${s.investment.division} division.`,
      };
    case "headcountPlan": {
      const actual =
        s.headcount.direction === "hold"
          ? `stay at its current level until ${s.horizon}`
          : `${s.headcount.direction} by ${thousands(s.headcount.change)} by ${s.horizon}`;
      const claimed =
        claim.direction === "hold"
          ? `stay at its current level until ${s.horizon}`
          : `${claim.direction} by ${s.horizon}`;
      return {
        statement: `Headcount is planned to ${claimed}.`,
        tab: "strategy",
        explanation: `The Strategy tab says headcount will ${actual}.`,
      };
    }
    case "acquisitionPlanned":
      return {
        statement: claim.planned
          ? "The plan includes an acquisition."
          : "No acquisitions are planned.",
        tab: "strategy",
        explanation: s.acquisition
          ? `The Strategy tab says the plan includes one acquisition, a business in ${s.acquisition}.`
          : "The Strategy tab says no acquisitions are planned.",
      };
    case "acquisitionSector":
      return {
        statement: `The planned acquisition is a business in ${claim.sector}.`,
        tab: "strategy",
        explanation: s.acquisition
          ? `The Strategy tab says the one planned acquisition is a business in ${s.acquisition}.`
          : "The Strategy tab says no acquisitions are planned.",
      };
    case "value":
      return {
        statement: `${capitalise(claim.value)} is one of the company's stated values.`,
        tab: "principles",
        explanation: `The Principles tab names the three values as ${joinWithAnd(p.values)}.`,
      };
    case "valueCount":
      return {
        statement: `The company has ${claim.count} stated values.`,
        tab: "principles",
        explanation: `The Principles tab names ${p.values.length} values: ${joinWithAnd(p.values)}.`,
      };
    case "volunteeringDays":
      return {
        statement: `Staff may take ${plural(claim.days, "day")} of volunteering leave a year.`,
        tab: "principles",
        explanation: `The Principles tab gives ${p.volunteeringDays} days of volunteering leave a year.`,
      };
    case "trainingDays":
      return {
        statement: `Every employee receives ${moreOrFewer(claim.comparator, "days")} ${plural(claim.threshold, "day")} of training a year.`,
        tab: "principles",
        explanation: `The Principles tab gives ${p.trainingDays} days of training a year.`,
      };
    case "pensionMatch":
      return {
        statement: `The company matches pension contributions up to ${claim.percent}% of salary.`,
        tab: "principles",
        explanation: `The Principles tab says pension contributions are matched up to ${p.pensionMatch}%.`,
      };
    case "netZero":
      return {
        statement:
          claim.relation === "by"
            ? `The company has committed to net zero emissions by ${claim.year}.`
            : `The company has committed to reach net zero emissions before ${claim.year}.`,
        tab: "principles",
        explanation: `The Principles tab gives a net zero commitment for ${p.netZeroYear}.`,
      };
    case "vacanciesInternalFirst":
      return {
        statement: claim.internalFirst
          ? "Vacancies are advertised inside the company before they are advertised outside it."
          : "Vacancies are advertised outside the company before they are offered to existing staff.",
        tab: "principles",
        explanation:
          "The Principles tab says vacancies are advertised inside the company before they are advertised outside it.",
      };
    case "supplierAudit":
      return {
        statement: claim.before
          ? "Suppliers are audited before they receive their first order."
          : "Suppliers are audited only after their first order.",
        tab: "principles",
        explanation: "The Principles tab says every supplier is audited before its first order.",
      };
    case "productDivision": {
      const item = product(brief, claim.product);
      if (!item) return null;
      return {
        statement: `${claim.product} is sold by the ${claim.division} division.`,
        tab: "products",
        explanation: `The Products and services tab lists ${item.name} under the ${item.division} division.`,
      };
    }
    case "productLaunched": {
      const item = product(brief, claim.product);
      if (!item) return null;
      return {
        statement: `${claim.product} was launched in ${claim.year}.`,
        tab: "products",
        explanation: `The Products and services tab says ${item.name} was launched in ${item.launched}.`,
      };
    }
    case "productOlder": {
      const item = product(brief, claim.product);
      const other = product(brief, claim.other);
      if (!item || !other) return null;
      return {
        statement: `${claim.product} was launched before ${claim.other}.`,
        tab: "products",
        explanation: `The Products and services tab says ${item.name} was launched in ${item.launched} and ${other.name} in ${other.launched}.`,
      };
    }
    case "productModel": {
      const item = product(brief, claim.product);
      if (!item) return null;
      return {
        statement: `${claim.product} is sold ${claim.model === "subscription" ? "as a subscription" : "as a one-off purchase"}.`,
        tab: "products",
        explanation: `The Products and services tab says ${item.name} is sold ${item.model === "subscription" ? "as a subscription" : "as a one-off purchase"}.`,
      };
    }
    case "bestSeller":
      return {
        statement: `${claim.product} is the company's best-selling product.`,
        tab: "products",
        explanation: `The Products and services tab names ${brief.bestSeller} as the best-selling product.`,
      };
    case "bestSellerDivision": {
      const item = product(brief, brief.bestSeller);
      if (!item) return null;
      return {
        statement: `The company's best-selling product is sold by the ${claim.division} division.`,
        tab: "products",
        explanation: `The Products and services tab names ${item.name} as the best seller and lists it under the ${item.division} division.`,
      };
    }
    case "withdrawnYear":
      return {
        statement: `${brief.withdrawn.name} was withdrawn from sale in ${claim.year}.`,
        tab: "products",
        explanation: `The Products and services tab says ${brief.withdrawn.name} was withdrawn in ${brief.withdrawn.year}.`,
      };
    case "onSale":
      return {
        statement: `${claim.product} is still on sale.`,
        tab: "products",
        explanation:
          claim.product === brief.withdrawn.name
            ? `The Products and services tab says ${brief.withdrawn.name} was withdrawn from sale in ${brief.withdrawn.year}.`
            : `The Products and services tab lists ${claim.product} among the products the ${product(brief, claim.product)?.division} division sells.`,
      };
    case "warranty":
      return {
        statement: `Every product carries a warranty of ${moreOrFewer(claim.comparator, "months")} ${claim.months} months.`,
        tab: "products",
        explanation: `The Products and services tab gives a ${brief.warrantyMonths}-month warranty.`,
      };
    case "productCount": {
      const own = brief.products.filter((x) => x.division === claim.division);
      if (own.length === 0) return null;
      return {
        statement: `The ${claim.division} division sells ${plural(claim.count, "product")}.`,
        tab: "products",
        explanation: `The Products and services tab lists ${own.length} products for the ${claim.division} division: ${joinWithAnd(own.map((x) => x.name))}.`,
      };
    }
    case "siteInCity": {
      const found =
        brief.headOffice.city === claim.city ? "head office" : site(brief, claim.city)?.kind;
      return {
        statement: `The company has a site in ${claim.city}.`,
        tab: "locations",
        explanation: found
          ? `The Locations tab lists ${found === "head office" ? "the head office" : `a ${found}`} in ${claim.city}.`
          : `The Locations tab lists every site, and none is in ${claim.city}.`,
      };
    }
    case "siteCount":
      return {
        statement: `The company operates from ${claim.count} sites in total.`,
        tab: "locations",
        explanation: `The Locations tab lists the head office and ${brief.sites.length} other sites, ${brief.sites.length + 1} in total.`,
      };
    case "siteOpened": {
      const x = site(brief, claim.city);
      if (!x) return null;
      return {
        statement: `The ${claim.city} ${x.kind} opened in ${claim.year}.`,
        tab: "locations",
        explanation: `The Locations tab says the ${x.city} ${x.kind} opened in ${x.opened}.`,
      };
    }
    case "siteOlder": {
      const x = site(brief, claim.city);
      const y = site(brief, claim.other);
      if (!x || !y) return null;
      return {
        statement: `The ${claim.city} site opened before the ${claim.other} site.`,
        tab: "locations",
        explanation: `The Locations tab says ${x.city} opened in ${x.opened} and ${y.city} in ${y.opened}.`,
      };
    }
    case "siteKind": {
      const x = site(brief, claim.city);
      if (!x) return null;
      return {
        statement: `The company's ${claim.city} site is ${claim.siteKind === "office" ? "an office" : `a ${claim.siteKind}`}.`,
        tab: "locations",
        explanation: `The Locations tab lists ${x.kind === "office" ? "an office" : `a ${x.kind}`} in ${x.city}.`,
      };
    }
    case "siteCountry": {
      const x = site(brief, claim.city);
      if (!x) return null;
      return {
        statement: `The ${claim.city} site is in ${claim.country}.`,
        tab: "locations",
        explanation: `The Locations tab puts ${x.city} in ${x.country}.`,
      };
    }
    case "boardRole": {
      const m = member(brief, claim.name);
      if (!m) return null;
      return {
        statement: `${claim.name} is ${roleWithArticle(claim.role)}.`,
        tab: "board",
        explanation: `The Executive board tab says ${m.name} is ${roleWithArticle(m.role)}.`,
      };
    }
    case "boardJoined": {
      const m = member(brief, claim.name);
      if (!m) return null;
      return {
        statement: `${claim.name} joined the board in ${claim.year}.`,
        tab: "board",
        explanation: `The Executive board tab says ${m.name} has been on the board since ${m.joined}.`,
      };
    }
    case "boardEarlier": {
      const m = member(brief, claim.name);
      const o = member(brief, claim.other);
      if (!m || !o) return null;
      return {
        statement: `${claim.name} joined the board before ${claim.other}.`,
        tab: "board",
        explanation: `The Executive board tab says ${m.name} joined in ${m.joined} and ${o.name} in ${o.joined}.`,
      };
    }
    case "boardSize":
      return {
        statement: `The executive board has ${claim.count} members.`,
        tab: "board",
        explanation: `The Executive board tab says the board has ${brief.board.length} members.`,
      };
    case "boardPrevious": {
      const m = member(brief, claim.name);
      if (!m) return null;
      return {
        statement: `${claim.name} joined the board from ${claim.employer}.`,
        tab: "board",
        explanation: `The Executive board tab says ${m.name} joined from ${m.previously}.`,
      };
    }
    case "longestServing": {
      const first = [...brief.board].sort((a, b) => a.joined - b.joined)[0];
      return {
        statement: `${claim.name} is the longest-serving member of the board.`,
        tab: "board",
        explanation: `The Executive board tab gives every member's start year; the earliest is ${first.name}, ${first.joined}.`,
      };
    }
    case "boardLeads": {
      const m = member(brief, claim.name);
      const d = division(brief, claim.division);
      if (!m || !d) return null;
      return {
        statement: `${claim.name} also leads the ${claim.division} division.`,
        tab: "board",
        // A false form is settled by the Structure tab, which names one
        // head per division, rather than by the board tab's silence.
        explanation:
          d.head === m.name
            ? `The Executive board tab says ${m.name} also leads the ${d.name} division.`
            : `The Structure tab says the ${d.name} division is led by ${d.head}${
                m.leads
                  ? `, and the Executive board tab says ${m.name} leads the ${m.leads} division`
                  : ""
              }.`,
      };
    }
    case "headOnBoard": {
      const d = division(brief, claim.division);
      if (!d) return null;
      const m = member(brief, d.head);
      return {
        statement: `The head of the ${claim.division} division sits on the executive board.`,
        tab: "board",
        explanation: m
          ? `The Structure tab names ${d.head} as head of ${d.name}, and the Executive board tab lists ${d.head} as ${roleWithArticle(m.role)}.`
          : `The Structure tab names ${d.head} as head of ${d.name}, and the Executive board tab lists every member; ${d.head} is not among them.`,
      };
    }
    case "cannotSay":
      return null;
  }
}

/* -------------------------------------------------------------------------
 * Drawing true and false claims.
 * ---------------------------------------------------------------------- */

/**
 * A rounded threshold clearly on the wanted side of a figure: at least eight
 * percent away for counts and money, at least two points for percentages,
 * two days or six months for the small figures. Null when no round number in
 * the band clears the margin.
 */
function clearThreshold(
  value: number,
  want: boolean,
  comparator: Comparator,
  rand: () => number,
  step: number,
  margin: number,
): number | null {
  // "more than T" is true when value > T, so a true claim wants T below.
  const below = want === (comparator === "more");
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const factor = 1 + (0.1 + rand() * 0.3);
    const raw = below ? value / factor : value * factor;
    const threshold = Math.round(raw / step) * step;
    if (threshold <= 0) continue;
    if (Math.abs(threshold - value) >= margin && threshold < value === below) return threshold;
  }
  return null;
}

function comparatorFor(rand: () => number): Comparator {
  return rand() < 0.5 ? "more" : "fewer";
}

/** A year other than the real one, close enough to be plausible. */
function wrongYear(actual: number, rand: () => number, min: number, max: number): number {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const year = actual + (rand() < 0.5 ? -1 : 1) * randInt(rand, 1, 6);
    if (year !== actual && year >= min && year <= max) return year;
  }
  return actual + 1;
}

/** Something from a pool other than the value given. */
function other<T>(pool: readonly T[], not: T | readonly T[], rand: () => number): T | null {
  const exclude = Array.isArray(not) ? not : [not];
  const rest = pool.filter((item) => !exclude.includes(item));
  return rest.length ? pick(rest, rand) : null;
}

type Maker = (brief: CompanyBrief, rand: () => number, want: boolean) => VerbalClaim | null;

/** The true and false statement families. Each returns a claim whose truth is `want`. */
const MAKERS: readonly Maker[] = [
  (b, rand, want) => ({
    kind: "foundedYear",
    year: want ? b.founded : wrongYear(b.founded, rand, 1950, 2025),
  }),
  (b, rand, want) => {
    const relation = rand() < 0.5 ? "before" : "after";
    const gap = randInt(rand, 2, 9);
    // "before Y" is true when founded < Y, so a true claim puts Y above.
    const year = (relation === "before") === want ? b.founded + gap : b.founded - gap;
    return { kind: "foundedRelative", relation, year };
  },
  (b, rand, want) => {
    if (want) return { kind: "founder", name: b.founder };
    const name = other(
      [...b.board.map((m) => m.name), ...b.divisions.map((d) => d.head)],
      b.founder,
      rand,
    );
    return name ? { kind: "founder", name } : null;
  },
  (b, _rand, want) => ((ceo(b).name === b.founder) === want ? { kind: "ceoFounded" } : null),
  (b, rand, want) => {
    if (want) return { kind: "headOfficeCity", city: b.headOffice.city };
    const city = other(
      PLACES.map((x) => x.city),
      [b.headOffice.city, ...b.sites.map((x) => x.city), b.strategy.newMarket.city],
      rand,
    );
    return city ? { kind: "headOfficeCity", city } : null;
  },
  (b, rand, want) => ({
    kind: "divisionCount",
    count: want ? b.divisions.length : b.divisions.length + (rand() < 0.5 ? -1 : 1),
  }),
  (b, rand, want) => {
    const d = pick(b.divisions, rand);
    if (want) return { kind: "divisionHead", division: d.name, head: d.head };
    const head = other(
      [...b.divisions.map((x) => x.head), ...b.board.map((m) => m.name)],
      d.head,
      rand,
    );
    return head ? { kind: "divisionHead", division: d.name, head } : null;
  },
  (b, rand, want) => {
    const d = pick(b.divisions, rand);
    const comparator = comparatorFor(rand);
    const threshold = clearThreshold(d.staff, want, comparator, rand, 50, 0.08 * d.staff);
    return threshold ? { kind: "divisionStaff", division: d.name, comparator, threshold } : null;
  },
  (b, rand, want) => {
    const position = rand() < 0.5 ? "largest" : "smallest";
    const sorted = [...b.divisions].sort((x, y) => y.staff - x.staff);
    const actual = position === "largest" ? sorted[0] : sorted[sorted.length - 1];
    const name = want
      ? actual.name
      : other(
          b.divisions.map((d) => d.name),
          actual.name,
          rand,
        );
    return name ? { kind: "divisionRank", division: name, position } : null;
  },
  (b, rand, want) => {
    const comparator = comparatorFor(rand);
    const threshold = clearThreshold(
      b.totalStaff,
      want,
      comparator,
      rand,
      100,
      0.08 * b.totalStaff,
    );
    return threshold ? { kind: "totalStaff", comparator, threshold } : null;
  },
  (b, rand, want) => {
    if (want)
      return { kind: "centralService", service: pick(b.centralServices, rand), present: true };
    const service = other(CENTRAL_SERVICES, b.centralServices, rand);
    return service ? { kind: "centralService", service, present: true } : null;
  },
  (b, rand, want) => ({
    kind: "serviceUnder",
    service: pick(b.centralServices, rand),
    role: want
      ? "chief operating officer"
      : pick(["chief executive", "chief financial officer"], rand),
  }),
  (b, rand, want) => {
    const comparator = comparatorFor(rand);
    const threshold = clearThreshold(b.strategy.growthTarget, want, comparator, rand, 1, 2);
    return threshold ? { kind: "growthTarget", comparator, threshold } : null;
  },
  (b, rand, want) => {
    if (want) return { kind: "newMarketCountry", country: b.strategy.newMarket.country };
    const used = new Set([
      b.headOffice.country,
      b.strategy.newMarket.country,
      ...b.sites.map((x) => x.country),
    ]);
    const country = other(
      [...new Set(PLACES.map((x) => x.country))].filter((c) => !used.has(c)),
      [],
      rand,
    );
    return country ? { kind: "newMarketCountry", country } : null;
  },
  (b, rand, want) => ({
    kind: "newMarketYear",
    year: want ? b.strategy.newMarket.year : wrongYear(b.strategy.newMarket.year, rand, 2026, 2034),
  }),
  (b, _rand, want) => {
    // True only for a domestic company, so the maker delivers `want` or
    // nothing rather than a claim whose truth the draw decided.
    const claim: VerbalClaim = { kind: "firstAbroad" };
    return assessClaim(b, claim) === want ? claim : null;
  },
  (b, rand, want) => {
    const comparator = comparatorFor(rand);
    const amount = b.strategy.investment.amount;
    const threshold = clearThreshold(amount, want, comparator, rand, 1, Math.max(1, 0.15 * amount));
    return threshold ? { kind: "investmentAmount", comparator, threshold } : null;
  },
  (b, rand, want) => {
    if (want) return { kind: "investmentArea", area: b.strategy.investment.area };
    const profile = INDUSTRIES.find((x) => x.industry === b.industry)!;
    const area = other(profile.investmentAreas, b.strategy.investment.area, rand);
    return area ? { kind: "investmentArea", area } : null;
  },
  (b, rand, want) => {
    const actual = b.strategy.investment.division;
    const name = want
      ? actual
      : other(
          b.divisions.map((d) => d.name),
          actual,
          rand,
        );
    return name ? { kind: "investmentDivision", division: name } : null;
  },
  (b, rand, want) => {
    const actual = b.strategy.headcount.direction;
    const direction = want ? actual : other(["rise", "fall", "hold"] as const, actual, rand);
    return direction ? { kind: "headcountPlan", direction } : null;
  },
  (b, rand, want) => {
    const planned = b.strategy.acquisition !== null;
    if (rand() < 0.5 || !planned) return { kind: "acquisitionPlanned", planned: planned === want };
    const profile = INDUSTRIES.find((x) => x.industry === b.industry)!;
    const sector = want
      ? b.strategy.acquisition!
      : other(profile.acquisitionSectors, b.strategy.acquisition!, rand);
    return sector ? { kind: "acquisitionSector", sector } : null;
  },
  (b, rand, want) => {
    const value = want ? pick(b.principles.values, rand) : other(VALUES, b.principles.values, rand);
    return value ? { kind: "value", value } : null;
  },
  (b, rand, want) => ({
    kind: "valueCount",
    count: want ? b.principles.values.length : b.principles.values.length + (rand() < 0.5 ? -1 : 1),
  }),
  (b, rand, want) => {
    const days = b.principles.volunteeringDays;
    return {
      kind: "volunteeringDays",
      days: want ? days : days + (rand() < 0.5 && days > 1 ? -1 : 1),
    };
  },
  (b, rand, want) => {
    const comparator = comparatorFor(rand);
    const threshold = clearThreshold(b.principles.trainingDays, want, comparator, rand, 1, 2);
    return threshold ? { kind: "trainingDays", comparator, threshold } : null;
  },
  (b, rand, want) => {
    const percent = b.principles.pensionMatch;
    return {
      kind: "pensionMatch",
      percent: want ? percent : percent + (rand() < 0.5 && percent > 1 ? -1 : 1),
    };
  },
  (b, rand, want) => {
    const year = b.principles.netZeroYear;
    if (rand() < 0.5)
      return {
        kind: "netZero",
        relation: "by",
        year: want ? year : year + (rand() < 0.5 ? -5 : 5),
      };
    // "before Y" is true when the commitment year is under Y.
    return { kind: "netZero", relation: "before", year: want ? year + 5 : year - 5 };
  },
  (_b, _rand, want) => ({ kind: "vacanciesInternalFirst", internalFirst: want }),
  (_b, _rand, want) => ({ kind: "supplierAudit", before: want }),
  (b, rand, want) => {
    const item = pick(b.products, rand);
    const name = want
      ? item.division
      : other(
          b.divisions.map((d) => d.name),
          item.division,
          rand,
        );
    return name ? { kind: "productDivision", product: item.name, division: name } : null;
  },
  (b, rand, want) => {
    const item = pick(b.products, rand);
    return {
      kind: "productLaunched",
      product: item.name,
      year: want ? item.launched : wrongYear(item.launched, rand, b.founded, 2025),
    };
  },
  (b, rand, want) => {
    const [x, y] = shuffle(b.products, rand);
    if (!x || !y) return null;
    // Launch years are distinct, so exactly one order is true.
    const [older, newer] = x.launched < y.launched ? [x, y] : [y, x];
    return want
      ? { kind: "productOlder", product: older.name, other: newer.name }
      : { kind: "productOlder", product: newer.name, other: older.name };
  },
  (b, rand, want) => {
    const item = pick(b.products, rand);
    const model = want ? item.model : item.model === "subscription" ? "one-off" : "subscription";
    return { kind: "productModel", product: item.name, model };
  },
  (b, rand, want) => {
    const name = want
      ? b.bestSeller
      : other(
          b.products.map((x) => x.name),
          b.bestSeller,
          rand,
        );
    return name ? { kind: "bestSeller", product: name } : null;
  },
  (b, rand, want) => {
    const actual = product(b, b.bestSeller)!.division;
    const name = want
      ? actual
      : other(
          b.divisions.map((d) => d.name),
          actual,
          rand,
        );
    return name ? { kind: "bestSellerDivision", division: name } : null;
  },
  (b, rand, want) => ({
    kind: "withdrawnYear",
    year: want ? b.withdrawn.year : wrongYear(b.withdrawn.year, rand, 2015, 2026),
  }),
  (b, rand, want) => ({
    kind: "onSale",
    product: want ? pick(b.products, rand).name : b.withdrawn.name,
  }),
  (b, rand, want) => {
    const comparator = comparatorFor(rand);
    const months = clearThreshold(b.warrantyMonths, want, comparator, rand, 6, 6);
    return months ? { kind: "warranty", comparator, months } : null;
  },
  (b, rand, want) => {
    const d = pick(b.divisions, rand);
    const count = b.products.filter((x) => x.division === d.name).length;
    return {
      kind: "productCount",
      division: d.name,
      count: want ? count : count + (rand() < 0.5 ? -1 : 1),
    };
  },
  (b, rand, want) => {
    if (want)
      return {
        kind: "siteInCity",
        city: pick([b.headOffice.city, ...b.sites.map((x) => x.city)], rand),
      };
    const city = other(
      PLACES.map((x) => x.city),
      [b.headOffice.city, ...b.sites.map((x) => x.city), b.strategy.newMarket.city],
      rand,
    );
    return city ? { kind: "siteInCity", city } : null;
  },
  (b, rand, want) => {
    const count = b.sites.length + 1;
    return { kind: "siteCount", count: want ? count : count + (rand() < 0.5 ? -1 : 1) };
  },
  (b, rand, want) => {
    const x = pick(b.sites, rand);
    return {
      kind: "siteOpened",
      city: x.city,
      year: want ? x.opened : wrongYear(x.opened, rand, b.founded, 2025),
    };
  },
  (b, rand, want) => {
    const [x, y] = shuffle(b.sites, rand);
    if (!x || !y) return null;
    const [older, newer] = x.opened < y.opened ? [x, y] : [y, x];
    return want
      ? { kind: "siteOlder", city: older.city, other: newer.city }
      : { kind: "siteOlder", city: newer.city, other: older.city };
  },
  (b, rand, want) => {
    const x = pick(b.sites, rand);
    const profile = INDUSTRIES.find((p) => p.industry === b.industry)!;
    const siteKind = want ? x.kind : x.kind === "office" ? profile.facility : "office";
    return { kind: "siteKind", city: x.city, siteKind };
  },
  (b, rand, want) => {
    const x = pick(b.sites, rand);
    const country = want
      ? x.country
      : other([...new Set(PLACES.map((p) => p.country))], x.country, rand);
    return country ? { kind: "siteCountry", city: x.city, country } : null;
  },
  (b, rand, want) => {
    const m = pick(b.board, rand);
    const role = want
      ? m.role
      : other(
          b.board.map((x) => x.role),
          m.role,
          rand,
        );
    return role ? { kind: "boardRole", name: m.name, role } : null;
  },
  (b, rand, want) => {
    const m = pick(b.board, rand);
    return {
      kind: "boardJoined",
      name: m.name,
      year: want ? m.joined : wrongYear(m.joined, rand, b.founded, 2025),
    };
  },
  (b, rand, want) => {
    const [x, y] = shuffle(b.board, rand);
    const [earlier, later] = x.joined < y.joined ? [x, y] : [y, x];
    return want
      ? { kind: "boardEarlier", name: earlier.name, other: later.name }
      : { kind: "boardEarlier", name: later.name, other: earlier.name };
  },
  (b, rand, want) => ({
    kind: "boardSize",
    count: want ? b.board.length : b.board.length + (rand() < 0.5 ? -1 : 1),
  }),
  (b, rand, want) => {
    const m = pick(b.board, rand);
    const employer = want ? m.previously : other(EMPLOYERS, m.previously, rand);
    return employer ? { kind: "boardPrevious", name: m.name, employer } : null;
  },
  (b, rand, want) => {
    const first = [...b.board].sort((x, y) => x.joined - y.joined)[0];
    const name = want
      ? first.name
      : other(
          b.board.map((m) => m.name),
          first.name,
          rand,
        );
    return name ? { kind: "longestServing", name } : null;
  },
  (b, rand, want) => {
    const leader = b.board.find((m) => m.leads)!;
    if (want) return { kind: "boardLeads", name: leader.name, division: leader.leads! };
    // Either the wrong member for that division, or the right member and the
    // wrong division.
    if (rand() < 0.5) {
      const name = other(
        b.board.map((m) => m.name),
        leader.name,
        rand,
      );
      return name ? { kind: "boardLeads", name, division: leader.leads! } : null;
    }
    const name = other(
      b.divisions.map((d) => d.name),
      leader.leads!,
      rand,
    );
    return name ? { kind: "boardLeads", name: leader.name, division: name } : null;
  },
  (b, rand, want) => {
    const onBoard = b.divisions.filter((d) => member(b, d.head));
    const offBoard = b.divisions.filter((d) => !member(b, d.head));
    const pool = want ? onBoard : offBoard;
    return pool.length ? { kind: "headOnBoard", division: pick(pool, rand).name } : null;
  },
];

/* -------------------------------------------------------------------------
 * Cannot say.
 * ---------------------------------------------------------------------- */

/**
 * What the tabs must not mention for each cannot say fact to be fair: a
 * cannot say statement is only served when none of its guard patterns
 * matches the rendered text of any tab. The tests scan every served run.
 */
export const ABSENT_FACT_GUARDS: Readonly<Record<string, readonly RegExp[]>> = {
  customers: [/customer/i, /client/i],
  profit: [/profit/i, /earnings/i, /margin/i],
  revenue: [/revenue/i, /turnover/i, /\bsales\b/i],
  pay: [/salar(y|ies) of/i, /\bpaid\b/i, /highest paid/i, /bonus/i, /remunerat/i, /earns/i],
  age: [/\bage\b/i, /\baged\b/i, /years old/i, /\bborn\b/i, /youngest/i],
  reason: [/because/i, /due to/i, /reason/i, /owing to/i],
  marketPosition: [/market/i, /competitor/i, /rival/i, /leading/i, /largest/i, /biggest/i],
  shares: [/\bshares?\b/i, /shareholder/i, /stock/i, /listed/i, /float/i, /dividend/i],
  supplierCount: [/\d[\d,]* suppliers/i, /suppliers?,? (of which|numbering)/i],
  price: [/price/i, /priced/i, /\bcosts?\b/i, /£[\d.,]+ (a|per) (month|year)/i],
  attrition: [/attrition/i, /turnover/i, /left the company/i, /resign/i, /leavers/i],
  ownership: [/\bstake\b/i, /\bowns?\b/i, /owner/i, /shareholder/i, /holds .* per ?cent/i],
  targetMet: [/grew by/i, /achieved/i, /hit its/i, /met its/i, /on track/i, /exceeded/i],
  siteStaff: [
    /\bwork(s|ing)? (at|in|from)\b/i,
    /based (at|in)/i,
    /(people|staff|employees) (at|in) (the )?[A-Z]/,
  ],
  education: [/universit/i, /studied/i, /degree/i, /graduat/i, /school/i],
  language: [/language/i, /english/i, /speak/i],
  awards: [/award/i, /prize/i, /\bwon\b/i, /winner/i],
  remote: [/remote/i, /hybrid/i, /from home/i],
  newHires: [/new staff/i, /hires/i, /recruit/i, /new roles/i, /new jobs/i],
  meetings: [/meets/i, /meeting/i, /monthly/i, /quarterly/i],
  valuesHistory: [/unchanged/i, /since (it was )?founded/i, /original values/i, /adopted/i],
  largestSite: [/largest site/i, /biggest/i, /square/i, /\bsq\b/i, /floor space/i, /capacity/i],
  closures: [/\bclos(e|ed|ing|ure)/i, /\bshut/i],
  soldWhere: [/sold in/i, /available in/i, /sells in/i, /export/i],
  units: [/units/i, /copies/i, /sold [\d,]+/i],
  premises: [/\bown(ed|s)?\b/i, /\brent/i, /lease/i],
  nextCountry: [],
};

/** Whether the rendered tabs are silent on a fact, by its guard patterns. */
export function factIsAbsent(
  brief: CompanyBrief,
  fact: string,
  extra: readonly RegExp[] = [],
): boolean {
  const guards = ABSENT_FACT_GUARDS[fact];
  if (!guards) return false;
  const text = tabText(brief);
  return [...guards, ...extra].every((pattern) => !pattern.test(text));
}

interface CannotSayDraw {
  statement: string;
  tab: VerbalTabKey;
  explanation: string;
  fact: string;
  /** Extra patterns for this draw, such as a country the tabs must not name. */
  extra?: RegExp[];
}

type CannotSayMaker = (brief: CompanyBrief, rand: () => number) => CannotSayDraw | null;

const SILENT = "The tabs say nothing about it, so the answer is cannot say.";

/**
 * The cannot say families. Each names a real thing from the tabs (a
 * product, a site, a division, a board member) and asserts something the
 * tabs never state about it, so the statement reads as if it could be
 * checked. The `fact` names the guard that proves it cannot.
 */
const CANNOT_SAY_MAKERS: readonly CannotSayMaker[] = [
  (b, rand) => ({
    statement: `${b.company} has more than ${thousands(randInt(rand, 5, 40) * 1000)} customers.`,
    tab: "structure",
    explanation: `The Structure tab gives headcounts, not customer numbers. ${SILENT}`,
    fact: "customers",
  }),
  (b, rand) => ({
    statement: `The ${pick(b.divisions, rand).name} division made a profit last year.`,
    tab: "structure",
    explanation: `No tab gives any division's profit or loss. ${SILENT}`,
    fact: "profit",
  }),
  (b, rand) => ({
    statement: `The company's revenue last year was more than £${randInt(rand, 5, 90) * 10}m.`,
    tab: "strategy",
    explanation: `The Strategy tab gives a growth target as a percentage and never a revenue figure. ${SILENT}`,
    fact: "revenue",
  }),
  (b) => ({
    statement: "The chief executive is the highest paid member of the board.",
    tab: "board",
    explanation: `The Executive board tab gives roles, start years and previous employers, and nothing about pay. ${SILENT}`,
    fact: "pay",
  }),
  (b, rand) => ({
    statement: `${pick(b.board, rand).name} is the youngest member of the board.`,
    tab: "board",
    explanation: `No tab gives anyone's age. Start years say when people joined, not how old they are. ${SILENT}`,
    fact: "age",
  }),
  (b) => ({
    statement: `${b.withdrawn.name} was withdrawn because it sold poorly.`,
    tab: "products",
    explanation: `The Products and services tab says ${b.withdrawn.name} was withdrawn in ${b.withdrawn.year} and gives no reason. ${SILENT}`,
    fact: "reason",
  }),
  (b) => ({
    statement: `${b.company} is the largest ${b.industry.replace(/^an? /, "")} in ${b.headOffice.country}.`,
    tab: "structure",
    explanation: `No tab compares the company with any other. ${SILENT}`,
    fact: "marketPosition",
  }),
  (b) => ({
    statement: `${b.company}'s shares are traded on a stock exchange.`,
    tab: "structure",
    explanation: `No tab says whether the company is listed or privately held. ${SILENT}`,
    fact: "shares",
  }),
  (b, rand) => ({
    statement: `The company uses more than ${randInt(rand, 1, 8) * 50} suppliers.`,
    tab: "principles",
    explanation: `The Principles tab says every supplier is audited and never says how many there are. ${SILENT}`,
    fact: "supplierCount",
  }),
  (b, rand) => {
    const item = pick(b.products, rand);
    return {
      statement: `${item.name} costs more than £${randInt(rand, 2, 40) * 25} a year.`,
      tab: "products",
      explanation: `The Products and services tab says how ${item.name} is sold, not what it costs. ${SILENT}`,
      fact: "price",
    };
  },
  (b, rand) => {
    const item = pick(b.products, rand);
    return {
      statement: `${item.name} is the company's most profitable product.`,
      tab: "products",
      explanation: `The Products and services tab names the best-selling product, which is not the same thing, and gives no profit figures. ${SILENT}`,
      fact: "profit",
    };
  },
  (b) => ({
    statement: "Staff turnover fell last year.",
    tab: "principles",
    explanation: `No tab says anything about staff leaving. ${SILENT}`,
    fact: "attrition",
  }),
  (b) => ({
    statement: `${b.founder} still holds a stake in the company.`,
    tab: "structure",
    explanation: `The Structure tab names ${b.founder} as the founder and says nothing about who holds a stake now. ${SILENT}`,
    fact: "ownership",
  }),
  (b) => ({
    statement: "The company met its growth target last year.",
    tab: "strategy",
    explanation: `The Strategy tab gives a target for the years ahead and nothing about past performance. ${SILENT}`,
    fact: "targetMet",
  }),
  (b, rand) => {
    const x = pick(b.sites, rand);
    return {
      statement: `More than ${randInt(rand, 1, 8) * 50} people work at the ${x.city} ${x.kind}.`,
      tab: "locations",
      explanation: `The Locations tab gives where each site is and when it opened, not how many people are there; the Structure tab counts staff by division, not by site. ${SILENT}`,
      fact: "siteStaff",
    };
  },
  (b, rand) => ({
    statement: `${pick(b.board, rand).name} has a degree in engineering.`,
    tab: "board",
    explanation: `The Executive board tab gives previous employers and nothing about education. ${SILENT}`,
    fact: "education",
  }),
  (b, rand) => {
    const x = pick(b.sites, rand);
    return {
      statement: `The ${x.city} ${x.kind} works in English.`,
      tab: "locations",
      explanation: `No tab says anything about the languages used at any site. ${SILENT}`,
      fact: "language",
    };
  },
  (b, rand) => ({
    statement: `The company has won an award for ${pick(b.principles.values, rand)}.`,
    tab: "principles",
    explanation: `The Principles tab lists the values and says nothing about awards. ${SILENT}`,
    fact: "awards",
  }),
  (b) => ({
    statement: "Staff may work from home two days a week.",
    tab: "principles",
    explanation: `The Principles tab covers volunteering, training, pensions, suppliers, vacancies and emissions, and says nothing about where staff work. ${SILENT}`,
    fact: "remote",
  }),
  (b, rand) => {
    if (b.strategy.headcount.direction !== "rise") return null;
    return {
      statement: `Most of the new staff will join the ${pick(b.divisions, rand).name} division.`,
      tab: "strategy",
      explanation: `The Strategy tab says headcount will rise and does not say where. ${SILENT}`,
      fact: "newHires",
    };
  },
  (b) => ({
    statement: "The executive board meets monthly.",
    tab: "board",
    explanation: `The Executive board tab says who is on the board and nothing about how often it meets. ${SILENT}`,
    fact: "meetings",
  }),
  (b) => ({
    statement: "The company's values have not changed since it was founded.",
    tab: "principles",
    explanation: `The Principles tab gives the values as they are now and nothing about their history. ${SILENT}`,
    fact: "valuesHistory",
  }),
  (b, rand) => {
    const x = pick(b.sites, rand);
    return {
      statement: `The ${x.city} ${x.kind} is the company's largest site.`,
      tab: "locations",
      explanation: `The Locations tab gives no size for any site. ${SILENT}`,
      fact: "largestSite",
    };
  },
  (b, rand) => {
    const x = pick(b.sites, rand);
    return {
      statement: `The company plans to close the ${x.city} ${x.kind} by ${b.strategy.horizon}.`,
      tab: "strategy",
      explanation: `The Strategy tab sets out openings and investment and says nothing about closures either way. ${SILENT}`,
      fact: "closures",
    };
  },
  (b, rand) => {
    const item = pick(b.products, rand);
    const place = pick(b.sites, rand);
    return {
      statement: `${item.name} is sold in ${place.country}.`,
      tab: "products",
      explanation: `The Products and services tab says which division sells ${item.name} and nothing about where it is sold; a site in a country is not a statement about sales there. ${SILENT}`,
      fact: "soldWhere",
    };
  },
  (b, rand) => ({
    statement: `More than ${thousands(randInt(rand, 2, 40) * 5000)} units of ${b.bestSeller} were sold last year.`,
    tab: "products",
    explanation: `The Products and services tab calls ${b.bestSeller} the best seller and gives no figures. ${SILENT}`,
    fact: "units",
  }),
  (b) => ({
    statement: `The company owns its head office in ${b.headOffice.city}.`,
    tab: "locations",
    explanation: `The Locations tab says where the head office is, not whether it is owned or rented. ${SILENT}`,
    fact: "premises",
  }),
  (b, rand) => {
    const used = new Set([
      b.headOffice.country,
      b.strategy.newMarket.country,
      ...b.sites.map((x) => x.country),
    ]);
    const country = other(
      [...new Set(PLACES.map((x) => x.country))].filter((c) => !used.has(c)),
      [],
      rand,
    );
    if (!country) return null;
    return {
      statement: `After ${b.strategy.newMarket.city}, the company intends to open a site in ${country}.`,
      tab: "strategy",
      explanation: `The Strategy tab names one new site, in ${b.strategy.newMarket.city}, and nothing after it. ${SILENT}`,
      fact: "nextCountry",
      extra: [new RegExp(country.replace(/^the /, ""), "i")],
    };
  },
];

/** How many cannot say families there are, for the focus counts. */
export const VERBAL_CANNOT_SAY_TEMPLATES = CANNOT_SAY_MAKERS.length;

/* -------------------------------------------------------------------------
 * The session.
 * ---------------------------------------------------------------------- */

/** Draws per session before the brief is thrown away and regenerated. */
const MAX_DRAWS = 6000;

/**
 * Ten cannot say, the rest split between true and false with the odd one
 * going to whichever the shuffle picks. A focused run doubles the focus
 * answer: cannot say to twenty, true or false to twenty two.
 */
function targetCounts(
  rand: () => number,
  focus: VerbalAnswer | null,
): Record<VerbalAnswer, number> {
  if (focus === "cannot_say") {
    const cannot = Math.min(2 * VERBAL_CANNOT_SAY_COUNT, VERBAL_CANNOT_SAY_TEMPLATES - 2);
    const rest = VERBAL_STATEMENTS_COUNT - cannot;
    return { true: Math.ceil(rest / 2), false: Math.floor(rest / 2), cannot_say: cannot };
  }
  if (focus) {
    const focused = 22;
    const rest = VERBAL_STATEMENTS_COUNT - VERBAL_CANNOT_SAY_COUNT - focused;
    return {
      true: focus === "true" ? focused : rest,
      false: focus === "false" ? focused : rest,
      cannot_say: VERBAL_CANNOT_SAY_COUNT,
    };
  }
  const rest = VERBAL_STATEMENTS_COUNT - VERBAL_CANNOT_SAY_COUNT;
  const [t, f] = shuffle([Math.ceil(rest / 2), Math.floor(rest / 2)], rand);
  return { true: t, false: f, cannot_say: VERBAL_CANNOT_SAY_COUNT };
}

/**
 * Forty nine statements about one company, or null when the draws ran out
 * before every bucket filled, which the caller treats as a reason to draw a
 * different company rather than serve a short run.
 */
function buildStatements(
  brief: CompanyBrief,
  rand: () => number,
  focus: VerbalAnswer | null,
): VerbalStatementsProblem[] | null {
  const targets = targetCounts(rand, focus);
  const counts: Record<VerbalAnswer, number> = { true: 0, false: 0, cannot_say: 0 };
  const seenKeys = new Set<string>();
  const seenText = new Set<string>();
  const usedTemplates = new Set<number>();
  const out: VerbalStatementsProblem[] = [];

  const accept = (problem: VerbalStatementsProblem): boolean => {
    const key = claimKey(problem.claim);
    if (seenKeys.has(key) || seenText.has(problem.statement)) return false;
    if (counts[problem.answer] >= targets[problem.answer]) return false;
    seenKeys.add(key);
    seenText.add(problem.statement);
    counts[problem.answer] += 1;
    out.push(problem);
    return true;
  };

  for (let draw = 0; draw < MAX_DRAWS && out.length < VERBAL_STATEMENTS_COUNT; draw += 1) {
    const needCannot = counts.cannot_say < targets.cannot_say;
    const needTrue = counts.true < targets.true;
    const needFalse = counts.false < targets.false;
    if (needCannot && (rand() < 0.25 || (!needTrue && !needFalse))) {
      const template = randInt(rand, 0, CANNOT_SAY_MAKERS.length - 1);
      if (usedTemplates.has(template)) continue;
      const drawn = CANNOT_SAY_MAKERS[template](brief, rand);
      if (!drawn || !factIsAbsent(brief, drawn.fact, drawn.extra ?? [])) continue;
      const accepted = accept({
        statement: drawn.statement,
        tab: drawn.tab,
        answer: "cannot_say",
        explanation: drawn.explanation,
        claim: { kind: "cannotSay", fact: drawn.fact },
      });
      if (accepted) usedTemplates.add(template);
      continue;
    }
    if (!needTrue && !needFalse) continue;
    const want = needTrue && needFalse ? rand() < 0.5 : needTrue;
    const claim = pick(MAKERS, rand)(brief, rand, want);
    if (!claim) continue;
    const verdict = assessClaim(brief, claim);
    // The maker promised `want`; a claim that does not deliver it is a bug
    // the tests would catch, and is thrown away here rather than served.
    if (verdict !== want) continue;
    const written = writeClaim(brief, claim);
    if (!written) continue;
    accept({
      statement: written.statement,
      tab: written.tab,
      answer: verdict ? "true" : "false",
      explanation: written.explanation,
      claim,
    });
  }

  if (out.length < VERBAL_STATEMENTS_COUNT) return null;
  const shuffled = shuffle(out, rand);
  // The brief rides on the first problem only. Every problem in a session is
  // about the same company, so one copy is all the page needs, and the
  // session the server stores and returns stays a few kilobytes.
  shuffled[0] = { ...shuffled[0], data: brief };
  return shuffled;
}

/** Companies to try before giving up, which the tests show never happens. */
const MAX_COMPANIES = 20;

/**
 * A whole run: one company, six tabs of prose, forty nine statements in a
 * shuffled order. The brief is attached to the first problem and read back
 * with `sessionBrief`, so the session carries it once.
 */
export function generateVerbalStatementsSession(
  rand: () => number = Math.random,
  focus: VerbalAnswer | null = null,
): VerbalStatementsProblem[] {
  const wanted = focus && isVerbalAnswer(focus) ? focus : null;
  for (let attempt = 0; attempt < MAX_COMPANIES; attempt += 1) {
    const brief = generateCompanyBrief(rand);
    const problems = buildStatements(brief, rand, wanted);
    if (problems) return problems;
  }
  throw new Error("Could not build a Verbal Statements session.");
}

/**
 * Whether a stored problem is one this module wrote. Sessions are written by
 * the server, so this is a shape check rather than a proof, but a page that
 * rendered a malformed row would show an empty tab rather than crash.
 */
export function isVerbalStatementsProblem(value: unknown): value is VerbalStatementsProblem {
  const problem = value as VerbalStatementsProblem | null;
  if (!problem || typeof problem !== "object") return false;
  if (typeof problem.statement !== "string" || !isVerbalTabKey(problem.tab)) return false;
  if (!isVerbalAnswer(problem.answer) || typeof problem.explanation !== "string") return false;
  return problem.data === undefined || isCompanyBrief(problem.data);
}

/** Whether a value has the six tabs the page draws, each with paragraphs. */
export function isCompanyBrief(value: unknown): value is CompanyBrief {
  const brief = value as CompanyBrief | null;
  if (!brief || typeof brief !== "object" || typeof brief.company !== "string") return false;
  if (!brief.tabs || typeof brief.tabs !== "object") return false;
  return VERBAL_TABS.every((tab) => {
    const paragraphs = brief.tabs[tab];
    return (
      Array.isArray(paragraphs) &&
      paragraphs.length > 0 &&
      paragraphs.every((paragraph) => typeof paragraph === "string" && paragraph.length > 0)
    );
  });
}

/**
 * The brief a session was written about: the one copy the generator attached
 * to the first problem, or null for a bank that carries none.
 */
export function sessionBrief(problems: readonly VerbalStatementsProblem[]): CompanyBrief | null {
  for (const problem of problems) {
    if (problem.data) return problem.data;
  }
  return null;
}

/**
 * Whether a server-issued bank is one the page can play: a non-empty list of
 * well formed problems with the brief on at least one of them.
 */
export function isVerbalStatementsSession(value: unknown): value is VerbalStatementsProblem[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  if (!value.every(isVerbalStatementsProblem)) return false;
  return sessionBrief(value) !== null;
}
