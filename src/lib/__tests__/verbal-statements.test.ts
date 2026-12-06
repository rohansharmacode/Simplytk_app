/* eslint-disable @typescript-eslint/no-unused-vars -- copied from the site's tests (vitest), where the unused names labelled failures. */

import {
  ABSENT_FACT_GUARDS,
  assessClaim,
  claimKey,
  factIsAbsent,
  generateCompanyBrief,
  generateVerbalStatementsSession,
  isCompanyBrief,
  isVerbalAnswer,
  isVerbalStatementsProblem,
  isVerbalStatementsSession,
  sessionBrief,
  tabText,
  thousands,
  VERBAL_ANSWERS,
  VERBAL_CANNOT_SAY_COUNT,
  VERBAL_CANNOT_SAY_TEMPLATES,
  VERBAL_STATEMENTS_COUNT,
  VERBAL_STATEMENTS_DURATION,
  VERBAL_STATEMENTS_MAX_SCORE,
  VERBAL_TABS,
  writeClaim,
  type CompanyBrief,
  type VerbalClaim,
  type VerbalStatementsProblem,
} from "../drills/verbal-statements";

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 17);

/* -------------------------------------------------------------------------
 * An independent evaluator, written the plain way over the brief's fields,
 * so the module's verdicts are checked against something that shares none
 * of its code.
 * ---------------------------------------------------------------------- */

function slowTruth(b: CompanyBrief, claim: VerbalClaim): boolean | null {
  const div = (name: string) => b.divisions.find((d) => d.name === name)!;
  const prod = (name: string) => b.products.find((p) => p.name === name)!;
  const site = (city: string) => b.sites.find((s) => s.city === city)!;
  const mem = (name: string) => b.board.find((m) => m.name === name)!;
  const ceoName = b.board.find((m) => m.role === "chief executive")!.name;
  const byStaff = [...b.divisions].sort((x, y) => x.staff - y.staff);
  const earliest = [...b.board].sort((x, y) => x.joined - y.joined)[0];
  switch (claim.kind) {
    case "foundedYear":
      return claim.year === b.founded;
    case "foundedRelative":
      return claim.relation === "before" ? b.founded < claim.year : b.founded > claim.year;
    case "founder":
      return claim.name === b.founder;
    case "ceoFounded":
      return ceoName === b.founder;
    case "headOfficeCity":
      return claim.city === b.headOffice.city;
    case "divisionCount":
      return claim.count === b.divisions.length;
    case "divisionHead":
      return div(claim.division).head === claim.head;
    case "divisionStaff":
      return claim.comparator === "more"
        ? div(claim.division).staff > claim.threshold
        : div(claim.division).staff < claim.threshold;
    case "divisionRank":
      return claim.position === "largest"
        ? byStaff[byStaff.length - 1].name === claim.division
        : byStaff[0].name === claim.division;
    case "totalStaff":
      return claim.comparator === "more"
        ? b.totalStaff > claim.threshold
        : b.totalStaff < claim.threshold;
    case "centralService":
      return b.centralServices.includes(claim.service) === claim.present;
    case "serviceUnder":
      return claim.role === "chief operating officer";
    case "growthTarget":
      return claim.comparator === "more"
        ? b.strategy.growthTarget > claim.threshold
        : b.strategy.growthTarget < claim.threshold;
    case "newMarketCountry":
      return claim.country === b.strategy.newMarket.country;
    case "newMarketYear":
      return claim.year === b.strategy.newMarket.year;
    case "firstAbroad":
      return !b.sites.some((s) => s.country !== b.headOffice.country);
    case "investmentAmount":
      return claim.comparator === "more"
        ? b.strategy.investment.amount > claim.threshold
        : b.strategy.investment.amount < claim.threshold;
    case "investmentArea":
      return claim.area === b.strategy.investment.area;
    case "investmentDivision":
      return claim.division === b.strategy.investment.division;
    case "headcountPlan":
      return claim.direction === b.strategy.headcount.direction;
    case "acquisitionPlanned":
      return claim.planned === (b.strategy.acquisition !== null);
    case "acquisitionSector":
      return claim.sector === b.strategy.acquisition;
    case "value":
      return b.principles.values.includes(claim.value);
    case "valueCount":
      return claim.count === b.principles.values.length;
    case "volunteeringDays":
      return claim.days === b.principles.volunteeringDays;
    case "trainingDays":
      return claim.comparator === "more"
        ? b.principles.trainingDays > claim.threshold
        : b.principles.trainingDays < claim.threshold;
    case "pensionMatch":
      return claim.percent === b.principles.pensionMatch;
    case "netZero":
      return claim.relation === "by"
        ? claim.year === b.principles.netZeroYear
        : b.principles.netZeroYear < claim.year;
    case "vacanciesInternalFirst":
      return claim.internalFirst;
    case "supplierAudit":
      return claim.before;
    case "productDivision":
      return prod(claim.product).division === claim.division;
    case "productLaunched":
      return prod(claim.product).launched === claim.year;
    case "productOlder":
      return prod(claim.product).launched < prod(claim.other).launched;
    case "productModel":
      return prod(claim.product).model === claim.model;
    case "bestSeller":
      return claim.product === b.bestSeller;
    case "bestSellerDivision":
      return prod(b.bestSeller).division === claim.division;
    case "withdrawnYear":
      return claim.year === b.withdrawn.year;
    case "onSale":
      return claim.product !== b.withdrawn.name;
    case "warranty":
      return claim.comparator === "more"
        ? b.warrantyMonths > claim.months
        : b.warrantyMonths < claim.months;
    case "productCount":
      return b.products.filter((p) => p.division === claim.division).length === claim.count;
    case "siteInCity":
      return claim.city === b.headOffice.city || b.sites.some((s) => s.city === claim.city);
    case "siteCount":
      return claim.count === b.sites.length + 1;
    case "siteOpened":
      return site(claim.city).opened === claim.year;
    case "siteOlder":
      return site(claim.city).opened < site(claim.other).opened;
    case "siteKind":
      return site(claim.city).kind === claim.siteKind;
    case "siteCountry":
      return site(claim.city).country === claim.country;
    case "boardRole":
      return mem(claim.name).role === claim.role;
    case "boardJoined":
      return mem(claim.name).joined === claim.year;
    case "boardEarlier":
      return mem(claim.name).joined < mem(claim.other).joined;
    case "boardSize":
      return claim.count === b.board.length;
    case "boardPrevious":
      return mem(claim.name).previously === claim.employer;
    case "longestServing":
      return earliest.name === claim.name;
    case "boardLeads":
      return mem(claim.name).leads === claim.division;
    case "headOnBoard":
      return b.board.some((m) => m.name === div(claim.division).head);
    case "cannotSay":
      return null;
  }
}

function sessions(): { seed: number; problems: VerbalStatementsProblem[]; brief: CompanyBrief }[] {
  return SEEDS.map((seed) => {
    const problems = generateVerbalStatementsSession(seeded(seed));
    return { seed, problems, brief: sessionBrief(problems)! };
  });
}

describe("generateCompanyBrief", () => {
  it("builds a consistent company, across many seeds", () => {
    for (const seed of SEEDS) {
      const b = generateCompanyBrief(seeded(seed));
      const label = `seed ${seed}`;
      // Nobody shares a first name or a surname, so every statement about a
      // person can only mean one person.
      const people = [b.founder, ...b.board.map((m) => m.name), ...b.divisions.map((d) => d.head)];
      const distinct = [...new Set(people)];
      expect(new Set(distinct.map((n) => n.split(" ")[0])).size).toBe(distinct.length);
      expect(new Set(distinct.map((n) => n.split(" ")[1])).size).toBe(distinct.length);
      // The totals add up and every division is clearly apart from the next.
      expect(
        b.divisions.reduce((sum, d) => sum + d.staff, 0)).toBe(b.totalStaff);
      const staff = [...b.divisions].sort((x, y) => x.staff - y.staff);
      for (let i = 1; i < staff.length; i += 1) {
        expect(staff[i].staff - staff[i - 1].staff).toBeGreaterThanOrEqual(
          0.08 * staff[i].staff,
        );
      }
      // Exactly one board member leads a division, and Structure names them.
      const leaders = b.board.filter((m) => m.leads);
      expect(leaders).toHaveLength(1);
      expect(b.divisions.find((d) => d.name === leaders[0].leads)?.head).toBe(
        leaders[0].name,
      );
      // Years are distinct where an order is asked about, and after founding.
      const launches = b.products.map((p) => p.launched);
      expect(new Set(launches).size).toBe(launches.length);
      const opened = b.sites.map((s) => s.opened);
      expect(new Set(opened).size).toBe(opened.length);
      const joined = b.board.map((m) => m.joined);
      expect(new Set(joined).size).toBe(joined.length);
      for (const year of [...launches, ...opened, ...joined]) {
        expect(year).toBeGreaterThan(b.founded);
      }
      // The new market is somewhere the company is not, and the withdrawn
      // product belongs to a division that exists.
      const countries = new Set([b.headOffice.country, ...b.sites.map((s) => s.country)]);
      expect(countries.has(b.strategy.newMarket.country)).toBe(false);
      expect(
        b.divisions.some((d) => d.name === b.withdrawn.division)).toBe(true);
      expect(
        b.products.some((p) => p.name === b.bestSeller)).toBe(true);
      expect(b.principles.values).toHaveLength(3);
      // Six tabs of prose that mention every named thing.
      const text = tabText(b);
      for (const name of [
        ...people,
        ...b.products.map((p) => p.name),
        ...b.sites.map((s) => s.city),
      ]) {
        expect(text.includes(name)).toBe(true);
      }
      expect(isCompanyBrief(b)).toBe(true);
    }
  });
});

describe("generateVerbalStatementsSession", () => {
  const runs = sessions();

  it("issues forty nine well formed statements about one company", () => {
    for (const { seed, problems, brief } of runs) {
      const label = `seed ${seed}`;
      expect(problems).toHaveLength(VERBAL_STATEMENTS_COUNT);
      expect(isVerbalStatementsSession(problems)).toBe(true);
      expect(problems.filter((p) => p.data).length).toBe(1);
      expect(brief).not.toBeNull();
      for (const problem of problems) {
        expect(isVerbalStatementsProblem(problem)).toBe(true);
        expect(problem.statement.endsWith(".")).toBe(true);
        expect(problem.explanation.length).toBeGreaterThan(20);
      }
    }
  });

  it("makes a fifth of the statements cannot say and splits the rest evenly", () => {
    for (const { seed, problems } of runs) {
      const label = `seed ${seed}`;
      const count = (answer: string) => problems.filter((p) => p.answer === answer).length;
      expect(count("cannot_say")).toBe(VERBAL_CANNOT_SAY_COUNT);
      expect(Math.abs(count("true") - count("false"))).toBeLessThanOrEqual(1);
      expect(count("true") + count("false") + count("cannot_say")).toBe(
        VERBAL_STATEMENTS_COUNT,
      );
    }
    expect(VERBAL_CANNOT_SAY_COUNT / VERBAL_STATEMENTS_COUNT).toBeCloseTo(0.2, 1);
  });

  it("does not sort the answers, and spreads the statements across the tabs", () => {
    for (const { seed, problems } of runs) {
      const label = `seed ${seed}`;
      const answers = problems.map((p) => p.answer);
      expect(answers).not.toEqual([...answers].sort());
      const tabs = new Set(problems.map((p) => p.tab));
      expect(tabs.size).toBe(VERBAL_TABS.length);
    }
  });

  it("has every true or false verdict agree with an independent recomputation", () => {
    for (const { seed, problems, brief } of runs) {
      for (const problem of problems) {
        const label = `seed ${seed}: ${problem.statement}`;
        const slow = slowTruth(brief, problem.claim);
        const fast = assessClaim(brief, problem.claim);
        expect(fast).toBe(slow);
        if (problem.answer === "cannot_say") {
          expect(slow).toBeNull();
          expect(problem.claim.kind).toBe("cannotSay");
        } else {
          expect(slow).toBe(problem.answer === "true");
          expect(problem.claim.kind).not.toBe("cannotSay");
          // The words and the tab on screen came from the same claim.
          const written = writeClaim(brief, problem.claim)!;
          expect(written.statement).toBe(problem.statement);
          expect(written.tab).toBe(problem.tab);
        }
      }
    }
  });

  it("has every cannot say statement guarded against the rendered text", () => {
    for (const { seed, problems, brief } of runs) {
      const text = tabText(brief);
      for (const problem of problems) {
        if (problem.claim.kind !== "cannotSay") continue;
        const label = `seed ${seed}: ${problem.statement}`;
        const guards = ABSENT_FACT_GUARDS[problem.claim.fact];
        expect(guards).toBeDefined();
        for (const pattern of guards)
          expect(pattern.test(text)).toBe(false);
        expect(factIsAbsent(brief, problem.claim.fact)).toBe(true);
        // The statement names the tab it pretends to be about.
        expect(VERBAL_TABS.includes(problem.tab)).toBe(true);
      }
      // The guard that is dynamic: a country the statement names must not
      // be one the tabs mention anywhere.
      const next = problems.find(
        (p) => p.claim.kind === "cannotSay" && p.claim.fact === "nextCountry",
      );
      if (next) {
        const country = /open a site in (.+)\.$/.exec(next.statement)![1].replace(/^the /, "");
        expect(text.includes(country)).toBe(false);
      }
    }
    // The dynamic guard has no fixed patterns, and an unknown fact is never absent.
    expect(ABSENT_FACT_GUARDS.nextCountry).toEqual([]);
    expect(factIsAbsent(runs[0].brief, "nonsense")).toBe(false);
  });

  it("never repeats a statement or asks the same question twice", () => {
    for (const { seed, problems } of runs) {
      const label = `seed ${seed}`;
      const texts = problems.map((p) => p.statement);
      expect(new Set(texts).size).toBe(texts.length);
      const keys = problems.map((p) => claimKey(p.claim));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("is reproducible from a seed", () => {
    expect(generateVerbalStatementsSession(seeded(5))).toEqual(
      generateVerbalStatementsSession(seeded(5)),
    );
    expect(generateVerbalStatementsSession(seeded(5))).not.toEqual(
      generateVerbalStatementsSession(seeded(6)),
    );
  });

  it("uses every claim family and every cannot say family somewhere across the seeds", () => {
    const kinds = new Set<string>();
    const facts = new Set<string>();
    for (const { problems } of runs) {
      for (const problem of problems) {
        kinds.add(problem.claim.kind);
        if (problem.claim.kind === "cannotSay") facts.add(problem.claim.fact);
      }
    }
    // Every kind the union type names, less the ones that depend on the
    // draw (an acquisition has to be planned for its sector to be asked).
    const expected: VerbalClaim["kind"][] = [
      "foundedYear",
      "foundedRelative",
      "founder",
      "ceoFounded",
      "headOfficeCity",
      "divisionCount",
      "divisionHead",
      "divisionStaff",
      "divisionRank",
      "totalStaff",
      "centralService",
      "serviceUnder",
      "growthTarget",
      "newMarketCountry",
      "newMarketYear",
      "firstAbroad",
      "investmentAmount",
      "investmentArea",
      "investmentDivision",
      "headcountPlan",
      "acquisitionPlanned",
      "value",
      "valueCount",
      "volunteeringDays",
      "trainingDays",
      "pensionMatch",
      "netZero",
      "vacanciesInternalFirst",
      "supplierAudit",
      "productDivision",
      "productLaunched",
      "productOlder",
      "productModel",
      "bestSeller",
      "bestSellerDivision",
      "withdrawnYear",
      "onSale",
      "warranty",
      "productCount",
      "siteInCity",
      "siteCount",
      "siteOpened",
      "siteOlder",
      "siteKind",
      "siteCountry",
      "boardRole",
      "boardJoined",
      "boardEarlier",
      "boardSize",
      "boardPrevious",
      "longestServing",
      "boardLeads",
      "headOnBoard",
      "cannotSay",
    ];
    for (const kind of expected) expect(kinds.has(kind)).toBe(true);
    expect(facts.size).toBeGreaterThanOrEqual(VERBAL_CANNOT_SAY_TEMPLATES - 2);
  });

  it("gives every family a reachable true and a reachable false, so none is a free point", () => {
    const seen = new Map<string, Set<string>>();
    for (const { problems } of runs) {
      for (const problem of problems) {
        if (problem.claim.kind === "cannotSay") continue;
        const answers = seen.get(problem.claim.kind) ?? new Set<string>();
        answers.add(problem.answer);
        seen.set(problem.claim.kind, answers);
      }
    }
    for (const [kind, answers] of seen) {
      expect([...answers].sort()).toEqual(["false", "true"]);
    }
  });

  it("writes every statement as English: no bare '1 products' or '1 days'", () => {
    for (const { seed, problems } of runs) {
      for (const problem of problems) {
        expect(problem.statement).not.toMatch(/\b1 (products|days|months|sites)\b/);
      }
    }
  });

  it("weights a focused run toward the focus answer and keeps it whole", () => {
    for (const focus of VERBAL_ANSWERS) {
      const problems = generateVerbalStatementsSession(seeded(9), focus);
      expect(problems).toHaveLength(VERBAL_STATEMENTS_COUNT);
      expect(isVerbalStatementsSession(problems)).toBe(true);
      const count = problems.filter((p) => p.answer === focus).length;
      expect(count).toBeGreaterThanOrEqual(focus === "cannot_say" ? 20 : 22);
    }
  });
});

describe("constants and helpers", () => {
  it("exposes the reported clock and count", () => {
    expect(VERBAL_STATEMENTS_DURATION).toBe(720);
    expect(VERBAL_STATEMENTS_COUNT).toBe(49);
    expect(VERBAL_STATEMENTS_MAX_SCORE).toBe(49);
    expect(VERBAL_CANNOT_SAY_TEMPLATES).toBeGreaterThanOrEqual(2 * VERBAL_CANNOT_SAY_COUNT + 2);
  });

  it("formats and recognises what the page and the verifier read", () => {
    expect(thousands(1234567)).toBe("1,234,567");
    expect(thousands(460)).toBe("460");
    expect(isVerbalAnswer("cannot_say")).toBe(true);
    expect(isVerbalAnswer("maybe")).toBe(false);
    expect(isVerbalStatementsProblem(null)).toBe(false);
    expect(
      isVerbalStatementsProblem({
        statement: "x.",
        tab: "structure",
        answer: "true",
        explanation: "y",
      })).toBe(true);
    expect(
      isVerbalStatementsProblem({
        statement: "x.",
        tab: "nowhere",
        answer: "true",
        explanation: "y",
      })).toBe(false);
    expect(isVerbalStatementsSession([])).toBe(false);
    expect(
      isVerbalStatementsSession([
        { statement: "x.", tab: "structure", answer: "true", explanation: "y" },
      ])).toBe(false);
    expect(isCompanyBrief({ company: "X", tabs: { structure: [] } })).toBe(false);
  });

  it("returns null for a claim the brief cannot settle", () => {
    const brief = generateCompanyBrief(seeded(3));
    expect(assessClaim(brief, { kind: "divisionHead", division: "Nowhere", head: "X" })).toBeNull();
    expect(assessClaim(brief, { kind: "boardRole", name: "Nobody", role: "chair" })).toBeNull();
    expect(assessClaim(brief, { kind: "cannotSay", fact: "profit" })).toBeNull();
    expect(writeClaim(brief, { kind: "cannotSay", fact: "profit" })).toBeNull();
    expect(writeClaim(brief, { kind: "siteOpened", city: "Nowhere", year: 2000 })).toBeNull();
  });
});
