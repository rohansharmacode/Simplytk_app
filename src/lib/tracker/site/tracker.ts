/**
 * The website's tracker vocabulary and its duplicate rule, copied verbatim from
 * simplytk.com (github.com/txnujk09/simplytk-mentor-hub at 1d7f9df): src/lib/tracker.ts,
 * the DIVISIONS and DEGREE_LEVELS lists from scraper/normalise.ts and canonicalUrl from
 * scraper/identity.ts. The app's tracker offers exactly these options and applies exactly
 * these conditions, so copy a change over rather than editing here.
 */

import type { Region } from "../openings";

/** scraper/normalise.ts */
export const DEGREE_LEVELS = ["first_year", "penultimate", "final_year", "masters", "phd"] as const;
export const DIVISIONS = [
  "Investment Banking",
  "Markets & Trading",
  "Quantitative Research",
  "Software Engineering",
  "Hardware & Mechanical Engineering",
  "Asset & Wealth Management",
  "Risk",
  "Operations",
  "Compliance & Legal",
  "Finance",
  "Consulting",
  "Research",
  "Human Resources",
] as const;

/** src/lib/tracker.ts */
export type ProgrammeType =
  | "spring_week"
  | "summer_internship"
  | "off_cycle"
  | "industrial_placement"
  | "graduate"
  | "vacation_scheme"
  | "thesis"
  | "work_experience"
  | "apprenticeship"
  | "summer_school"
  | "access_programme";

/** School-age programmes shown on the dedicated pre-university tracker. */
export const PRE_UNI_PROGRAMMES: ProgrammeType[] = [
  "work_experience",
  "summer_school",
  "access_programme",
  "apprenticeship",
];

/**
 * The school years a pre-university listing is open to, stored in the same
 * degree_levels column as the university stages so the badges and the
 * "any of these" filter work unchanged.
 */
export const SCHOOL_YEARS = ["year_10", "year_11", "year_12", "year_13"] as const;
export type SchoolYear = (typeof SCHOOL_YEARS)[number];
export const SCHOOL_YEAR_LABELS: Record<SchoolYear, string> = {
  year_10: "Year 10",
  year_11: "Year 11",
  year_12: "Year 12",
  year_13: "Year 13",
};

/** Who runs a pre-university programme, as a filter over the organiser's sector. */
export const ORGANISER_KINDS = ["employers", "universities", "charities"] as const;
export type OrganiserKind = (typeof ORGANISER_KINDS)[number];
export const ORGANISER_KIND_LABELS: Record<OrganiserKind, string> = {
  employers: "Firms",
  universities: "Universities",
  charities: "Charities & access schemes",
};

/** A jobs row, loosely typed as on the site (`Record<string, any>` there). */
export type JobRow = { [column: string]: any };

export const PAGE_SIZE = 25;

/**
 * Ids per `in` filter on a GET. Each uuid costs 37 characters of query
 * string, so this keeps a URL comfortably under the 8 KB proxies allow.
 */
export const IDS_PER_GET = 150;

/** The most rows one read returns: the API's cap. */
export const READ_CAP = 1000;

/** How many capped reads the board makes to place its firms: far past any market's board. */
export const MAX_KEY_READS = 5;

/**
 * One programme posted once per office. The board shows the oldest posting
 * and lists the other offices on it; each office keeps its own apply link.
 */
export type JobVariant = {
  id: string;
  title: string;
  location: string | null;
  city: string | null;
  apply_url: string;
};

export const PROGRAMME_TYPE_LABELS: Record<string, string> = {
  spring_week: "Spring week",
  summer_internship: "Summer internship",
  off_cycle: "Off-cycle",
  industrial_placement: "Industrial placement",
  graduate: "Graduate",
  vacation_scheme: "Vacation scheme",
  thesis: "Thesis with a firm",
  work_experience: "Work experience",
  apprenticeship: "Apprenticeship",
  summer_school: "Summer school / residential",
  access_programme: "Access programme",
};

export const SECTOR_LABELS: Record<string, string> = {
  investment_banking: "Investment banking",
  quant_trading: "Quant & trading",
  asset_management: "Asset management",
  consulting: "Consulting",
  professional_services: "Professional services",
  law: "Law",
  engineering: "Engineering",
  tech: "Tech",
  startup: "Startups",
  // Learned societies and research institutes, which run the summer
  // research studentships (scraper/research-registry.ts).
  research: "Research institutes & societies",
  university: "Universities",
  charity: "Charities & access schemes",
  other: "Other employers",
};

/**
 * Whether a value is one of the sector keys above. An own key only:
 * "constructor" and "__proto__" are members of every object, so a plain
 * lookup finds something for them.
 */
export function isSector(value: unknown): value is string {
  return typeof value === "string" && Object.hasOwn(SECTOR_LABELS, value);
}

/**
 * The label for a sector that was stored as text, or the text itself when it
 * is not one of ours. A plain lookup would hand React a member of
 * Object.prototype for "__proto__", which it cannot render.
 */
export function sectorLabel(sector: string): string {
  return isSector(sector) ? SECTOR_LABELS[sector] : sector;
}

/** The employer sectors: everything that is not a university, a charity or a research body. */
export const EMPLOYER_SECTORS = Object.keys(SECTOR_LABELS).filter(
  (sector) => sector !== "university" && sector !== "charity" && sector !== "research",
);

/** The sectors an organiser-kind chip stands for. */
export function sectorsForOrganiserKind(kind: OrganiserKind): string[] {
  if (kind === "universities") return ["university"];
  if (kind === "charities") return ["charity"];
  return EMPLOYER_SECTORS;
}

/**
 * The same programme types, in each market's own words. The US calls a
 * first-year taster a sophomore or early insight programme and a placement
 * a co-op; India calls a six-month internship exactly that and a graduate
 * hire a campus placement. The types do not change, only what they are
 * called.
 */
export function programmeLabelsFor(region: Region): Record<string, string> {
  if (region === "us") {
    return {
      ...PROGRAMME_TYPE_LABELS,
      spring_week: "Early insight / explore program",
      summer_internship: "Summer analyst / internship",
      industrial_placement: "Co-op",
      graduate: "New grad / full-time",
    };
  }
  if (region === "in") {
    return {
      ...PROGRAMME_TYPE_LABELS,
      spring_week: "Insight programme",
      off_cycle: "Six-month internship",
      graduate: "Graduate / campus placement",
    };
  }
  if (region === "au") {
    return {
      ...PROGRAMME_TYPE_LABELS,
      spring_week: "Insight program",
      summer_internship: "Vacation program",
      industrial_placement: "Cadetship / placement",
      vacation_scheme: "Clerkship",
      graduate: "Graduate program",
    };
  }
  if (region === "de") {
    // The German market runs on the Praktikum (three to six months, any
    // start date) and the Werkstudent job alongside the degree; the Anglo
    // summer analyst programme exists only at the Frankfurt banks and the
    // consultancies, and a thesis written at the firm is a route of its own.
    return {
      ...PROGRAMME_TYPE_LABELS,
      spring_week: "Insight day / workshop",
      summer_internship: "Summer internship (Sommerpraktikum)",
      off_cycle: "Praktikum (3 to 6 months)",
      industrial_placement: "Werkstudent",
      graduate: "Trainee / Direkteinstieg",
      thesis: "Abschlussarbeit (thesis)",
      apprenticeship: "Duales Studium / Ausbildung",
    };
  }
  if (region === "nl") {
    // Dutch students do a stage of five or six months and finish with an
    // afstudeerstage; the Amsterdam trading firms run summer internships and
    // graduate trader intakes; a firm's inhousedag or business course is
    // the one-day look inside.
    return {
      ...PROGRAMME_TYPE_LABELS,
      spring_week: "Inhousedag / business course",
      summer_internship: "Summer internship",
      off_cycle: "Stage (internship, 3 to 6 months)",
      industrial_placement: "Werkstudent / part-time student job",
      graduate: "Traineeship / graduate",
      thesis: "Afstudeerstage (thesis)",
    };
  }
  if (region === "sg") {
    // Singapore's universities break from early May to early August, so the
    // summer internship is one route and the credit-bearing six-month
    // internship (NUS Industrial Attachment, NTU Professional Internship, a
    // bank's semester or off-cycle internship) the other; the local banks
    // hire graduates into Management Associate programmes; SIT's IWSP and
    // NTU's enhanced internship run eight months to a year.
    return {
      ...PROGRAMME_TYPE_LABELS,
      spring_week: "Insight programme",
      summer_internship: "Summer internship / summer analyst",
      off_cycle: "Off-cycle / semester internship (IA, PI)",
      industrial_placement: "Year-long attachment (IWSP)",
      graduate: "Graduate / Management Associate programme",
      vacation_scheme: "Law internship",
    };
  }
  if (region === "hk") {
    // Hong Kong's universities break from mid May to the end of August, so
    // the global banks' summer analyst class is the main route in; the
    // banks and insurers also run part-time and winter internships through
    // the semester; the local banks, insurers and conglomerates hire
    // graduates into Management Trainee programmes; HKUST's Industrial
    // Training and PolyU's Work-Integrated Education are credit-bearing
    // placements.
    return {
      ...PROGRAMME_TYPE_LABELS,
      spring_week: "Insight programme",
      summer_internship: "Summer internship / summer analyst",
      off_cycle: "Off-cycle / part-time / winter internship",
      industrial_placement: "Placement year (Industrial Training, WIE)",
      graduate: "Graduate / Management Trainee programme",
      vacation_scheme: "Law internship / vacation scheme",
    };
  }
  return PROGRAMME_TYPE_LABELS;
}

/**
 * The programme types the filter offers in each market, most common first.
 * A US student is looking for a summer internship or a co-op and has never
 * heard of a vacation scheme; a UK first year starts with spring weeks. The
 * list is also what the filter shows, so a type a market never posts does
 * not sit in the menu returning nothing.
 */
export function programmeOptionsFor(region: Region): ProgrammeType[] {
  if (region === "us") {
    return ["summer_internship", "industrial_placement", "graduate", "off_cycle", "spring_week"];
  }
  if (region === "in" || region === "ch" || region === "gcc") {
    return ["summer_internship", "off_cycle", "graduate", "industrial_placement", "spring_week"];
  }
  if (region === "au") {
    return [
      "summer_internship",
      "vacation_scheme",
      "graduate",
      "industrial_placement",
      "spring_week",
      "off_cycle",
    ];
  }
  if (region === "de") {
    return [
      "off_cycle",
      "industrial_placement",
      "summer_internship",
      "graduate",
      "thesis",
      "spring_week",
    ];
  }
  if (region === "nl") {
    return [
      "off_cycle",
      "summer_internship",
      "graduate",
      "thesis",
      "spring_week",
      "industrial_placement",
    ];
  }
  if (region === "sg" || region === "hk") {
    return [
      "summer_internship",
      "off_cycle",
      "graduate",
      "spring_week",
      "industrial_placement",
      "vacation_scheme",
    ];
  }
  return [
    "spring_week",
    "summer_internship",
    "off_cycle",
    "industrial_placement",
    "graduate",
    "vacation_scheme",
  ];
}

export const DEGREE_LEVEL_LABELS: Record<string, string> = {
  first_year: "First years",
  penultimate: "Penultimate year",
  final_year: "Final year / grads",
  masters: "Masters",
  phd: "PhD",
  ...SCHOOL_YEAR_LABELS,
};

/** The degree stages the university tracker filters on, in order; school years belong to the pre-uni view. */
export const UNI_DEGREE_LEVELS = DEGREE_LEVELS;

/** Degree stages in each market's own words: class years in the US, pre-final year in India. */
export function degreeLevelLabelsFor(region: Region): Record<string, string> {
  if (region === "us") {
    return {
      first_year: "Freshmen / sophomores",
      penultimate: "Juniors",
      final_year: "Seniors / new grads",
      masters: "Masters",
      phd: "PhD",
    };
  }
  if (region === "in") {
    return {
      first_year: "First and second years",
      penultimate: "Pre-final year",
      final_year: "Final year / graduates",
      masters: "Masters",
      phd: "PhD",
    };
  }
  if (region === "au") {
    return {
      first_year: "First and second years",
      penultimate: "Penultimate year",
      final_year: "Final year / graduates",
      masters: "Masters",
      phd: "PhD",
    };
  }
  if (region === "de") {
    // German postings count semesters, not years: "ab dem 3. Semester" is a
    // Bachelor student past the first year, a Bachelorand is finishing.
    return {
      first_year: "Bachelor, 1st and 2nd semester",
      penultimate: "Bachelor, 3rd semester onwards",
      final_year: "Final semester / Absolventen",
      masters: "Master",
      phd: "PhD / Doktoranden",
    };
  }
  if (region === "nl") {
    return {
      first_year: "Bachelor years 1 and 2",
      penultimate: "Bachelor year 3 / pre-master",
      final_year: "Final year / recent graduates",
      masters: "Master",
      phd: "PhD",
    };
  }
  if (region === "sg") {
    // NUS, NTU and SMU degrees run four years, so the penultimate year is
    // Year 3; NS men graduate two years later and the firms say "fresh
    // graduates" rather than final years.
    return {
      first_year: "Years 1 and 2",
      penultimate: "Penultimate year (Year 3)",
      final_year: "Final year / fresh graduates",
      masters: "Masters",
      phd: "PhD",
    };
  }
  if (region === "hk") {
    // HKU, CUHK and HKUST degrees have run four years since 2012, so the
    // penultimate year is Year 3 and the summer analyst class recruits it;
    // the Management Trainee programmes say "fresh graduates".
    return {
      first_year: "Years 1 and 2",
      penultimate: "Penultimate year (Year 3)",
      final_year: "Final year / fresh graduates",
      masters: "Masters",
      phd: "PhD",
    };
  }
  return DEGREE_LEVEL_LABELS;
}

/**
 * Last line of defence against the same opening being shown twice.
 *
 * The scraper resolves a posting back to the row it already has, so duplicates
 * should not reach the database at all. This catches whatever slipped in
 * before that landed, or arrived from two sources at once: rows for one
 * company sharing an ATS id, or an apply link and a programme type. The
 * longest-standing row wins, so a duplicate cannot push an opening back up the
 * board with a NEW badge.
 *
 * Only what is on the page can be collapsed, and the total comes from the
 * database, so a page may show fewer rows than the count implies.
 */
export function collapseDuplicateJobs(jobs: JobRow[]): JobRow[] {
  const byHandle = new Map<string, JobRow>();
  const order: JobRow[] = [];

  const handles = (job: JobRow): string[] => {
    const company = String(job.company_id ?? "");
    const keys: string[] = [];
    if (job.external_id) keys.push(`${company}|id:${job.external_id}`);
    const url = canonicalUrl(typeof job.apply_url === "string" ? job.apply_url : null);
    if (url)
      keys.push(
        `${company}|url:${url}|${job.programme_type ?? ""}|${job.normalised_title ?? job.title}`,
      );
    return keys;
  };

  const olderOf = (a: JobRow, b: JobRow): JobRow => {
    const first = new Date(a.first_seen_at ?? 0).getTime();
    const second = new Date(b.first_seen_at ?? 0).getTime();
    return second < first ? b : a;
  };

  for (const job of jobs) {
    const keys = handles(job);
    const seen = keys.map((key) => byHandle.get(key)).find(Boolean);
    if (seen) {
      const keep = olderOf(seen, job);
      // Keep the surviving row in the position the older of the two held.
      const at = order.indexOf(seen);
      if (at >= 0) order[at] = keep;
      for (const key of [...keys, ...handles(seen)]) byHandle.set(key, keep);
      continue;
    }
    order.push(job);
    for (const key of keys) byHandle.set(key, job);
  }
  return order;
}

/** Enriched fields below this confidence render with an "unverified" marker. */
export const VERIFIED_CONFIDENCE = 0.7;

/** scraper/identity.ts */
const TRACKING_PARAM =
  /^(utm_|gh_src$|src$|source$|ref$|referrer$|fbclid$|gclid$|mc_|trk$|_ga$|campaign)/i;

/** Workday's two hosts: the tenant's own branded one, and the shared one. */
const WORKDAY_HOST = /(?:^|\.)myworkday(?:jobs|site)\.com$/i;

/**
 * The requisition a Workday link points at, as a handle.
 *
 * Workday serves one requisition under two URL shapes. The tenant's branded
 * host carries the office in the path; the shared host does not:
 *
 *   wf.wd1.myworkdayjobs.com/en-US/WellsFargoJobs/job/CITY-OF-LONDON/EMEA-Markets-Summer-Analyst_R-570663
 *   wd1.myworkdaysite.com/en-US/recruiting/wf/WellsFargoJobs/job/EMEA-Markets-Summer-Analyst_R-570663
 *
 * The first is what the Workday adapter builds from the board. The second is
 * where an aggregator redirect resolves to. Same posting, and the requisition
 * at the end of the slug is the same in both, so reducing both to it is what
 * lets a listing arriving by one shape resolve to the row the other made.
 *
 * This is the handle Wells Fargo needed. Its EMEA summer roles came in from
 * the board and from the aggregator with different ids ("R-570663" against
 * "trackr-vgoizstq6i"), different links (the two shapes above) and different
 * keys (the board said "CITY OF LONDON", the aggregator said "United
 * Kingdom"), so all three handles missed and each role was listed twice.
 *
 * Keyed on the requisition alone rather than on tenant and site too: handles
 * are already unique per company (idx_job_identities_unique), a firm's
 * requisition ids are unique within its own Workday, and a tenant that
 * publishes the same requisition under a second site name would otherwise
 * slip through. A trailing segment with no digit in it is not a requisition,
 * and returns null rather than merging on a word.
 */
export function workdayRequisition(url: URL): string | null {
  if (!WORKDAY_HOST.test(url.hostname)) return null;
  const segments = url.pathname.split("/").filter(Boolean);
  // A posting page. Anything else on these hosts (a search, a login, the
  // board index) has no requisition to name and is left to the generic form.
  const jobAt = segments.indexOf("job");
  if (jobAt === -1 || jobAt === segments.length - 1) return null;
  const slug = segments[segments.length - 1];
  const underscore = slug.lastIndexOf("_");
  if (underscore === -1) return null;
  const requisition = slug.slice(underscore + 1);
  if (!/\d/.test(requisition)) return null;
  return `workday/${requisition.toLowerCase()}`;
}

/**
 * Comparable form of an apply link: no scheme, no `www.`, no fragment, no
 * tracking parameters, remaining parameters sorted. Host is lowercased; the
 * path keeps its case because some ATS ids are case sensitive. Returns null
 * for anything that is not an http(s) URL, which is then simply not used as a
 * handle.
 *
 * A Workday posting reduces to its requisition instead, so the board's link
 * and the aggregator's resolve to one another. See workdayRequisition.
 */
export function canonicalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const workday = workdayRequisition(url);
  if (workday) return workday;
  const params = [...url.searchParams.entries()]
    .filter(([key]) => !TRACKING_PARAM.test(key))
    .sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const path = url.pathname.replace(/\/+$/, "");
  const query = params.map(([key, value]) => `${key}=${value}`).join("&");
  return `${host}${path}${query ? `?${query}` : ""}`;
}
