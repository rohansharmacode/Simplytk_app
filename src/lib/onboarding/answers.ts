import { SECTOR_LABELS } from '@/lib/tracker/site/tracker';

/**
 * The app's first-launch questions: what the student is aiming for, which sectors and which
 * year they are in. The wording and values follow simplytk.com's own onboarding
 * (src/lib/onboarding.ts on the website) and its tracker, so a student reads the same words
 * in both. The answers are kept on the phone, one copy per account; everything here is pure.
 */

/** What a student can be aiming for. Several can be picked. */
export const AIMS = ['spring_week', 'summer_internship', 'graduate', 'pre_uni', 'university'] as const;
export type Aim = (typeof AIMS)[number];

export const AIM_OPTIONS: readonly { value: Aim; label: string; hint: string }[] = [
  { value: 'spring_week', label: 'Spring weeks', hint: 'Spring weeks and insight days' },
  { value: 'summer_internship', label: 'Summer internships', hint: 'Internships, placements and off-cycle roles' },
  { value: 'graduate', label: 'Graduate roles', hint: 'Graduate schemes for final years and graduates' },
  { value: 'pre_uni', label: 'Insight days and pre-uni programmes', hint: 'Work experience, summer schools and access programmes' },
  { value: 'university', label: 'University applications', hint: 'UCAS, ESAT, TMUA and interviews' },
];

/** The aims that lead to openings on the tracker, which is when sectors are worth asking about. */
const CAREER_AIMS: readonly Aim[] = ['spring_week', 'summer_internship', 'graduate'];

export function wantsCareers(answers: Pick<Answers, 'aims'>): boolean {
  return answers.aims.some((aim) => CAREER_AIMS.includes(aim));
}

/** The sectors the website asks about up front (its ONBOARDING_SECTORS); the rest stay in the tracker's filter. */
export const SECTORS = [
  'investment_banking',
  'quant_trading',
  'asset_management',
  'consulting',
  'professional_services',
  'law',
  'engineering',
  'tech',
] as const;

export const SECTOR_OPTIONS: readonly { value: string; label: string }[] = SECTORS.map((value) => ({
  value,
  label: SECTOR_LABELS[value] ?? value,
}));

/** School years and degree stages, as the website's onboarding and tracker name them. */
export const YEARS = [
  'year_10',
  'year_11',
  'year_12',
  'year_13',
  'first_year',
  'penultimate',
  'final_year',
  'postgraduate',
  'graduated',
] as const;
export type Year = (typeof YEARS)[number];

export type YearOption = { value: Year; label: string; hint?: string };

export const YEAR_GROUPS: readonly { title: string; options: readonly YearOption[] }[] = [
  {
    title: 'At school or sixth form',
    options: [
      { value: 'year_10', label: 'Year 10' },
      { value: 'year_11', label: 'Year 11' },
      { value: 'year_12', label: 'Year 12' },
      { value: 'year_13', label: 'Year 13' },
    ],
  },
  {
    title: 'At university',
    options: [
      { value: 'first_year', label: 'First year', hint: 'Spring weeks and insight days' },
      { value: 'penultimate', label: 'Penultimate year', hint: 'Second year of three, or third of four' },
      { value: 'final_year', label: 'Final year', hint: 'Graduate schemes' },
      { value: 'postgraduate', label: 'Masters or PhD' },
    ],
  },
  { title: 'Finished', options: [{ value: 'graduated', label: 'Graduated' }] },
];

export function isSchoolYear(year: Year | null): boolean {
  return year === 'year_10' || year === 'year_11' || year === 'year_12' || year === 'year_13';
}

export type Answers = { aims: Aim[]; sectors: string[]; year: Year | null };

export const EMPTY_ANSWERS: Answers = { aims: [], sectors: [], year: null };

/**
 * The screens, in order. Sectors are left out once the aims picked have none that lead to the
 * tracker; before anything is picked the count assumes they will be asked.
 */
export type Step = 'aims' | 'sectors' | 'year' | 'home';

export function stepsFor(answers: Pick<Answers, 'aims'>): Step[] {
  const sectors = answers.aims.length === 0 || wantsCareers(answers);
  return sectors ? ['aims', 'sectors', 'year', 'home'] : ['aims', 'year', 'home'];
}

/** The given values that are in `allowed`, once each, in the order given. */
function only<T extends string>(values: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.filter((value): value is T => (allowed as readonly unknown[]).includes(value)))];
}

/** Answers from anything: unknown values and repeats are dropped. */
export function cleanAnswers(raw: unknown): Answers {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_ANSWERS };
  const { aims, sectors, year } = raw as Record<string, unknown>;
  return {
    aims: only(aims, AIMS),
    sectors: only(sectors, SECTORS),
    year: (YEARS as readonly unknown[]).includes(year) ? (year as Year) : null,
  };
}

/** Adds the value when missing and takes it out when there. */
export function toggled<T extends string>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

// The saved copy.

/** Bump when the saved shape changes; `parseRecord` reads older copies. */
export const ONBOARDING_VERSION = 1;

/** Finished (the layout was written) or skipped (Home kept its default). */
export type Status = 'done' | 'skipped';

export type OnboardingRecord = { version: typeof ONBOARDING_VERSION; status: Status; answers: Answers; at: string };

/** One account's answers on this phone, beside its Home layout (`home-layout:<id>`). */
export function onboardingKeyFor(userId: string | null | undefined): string {
  return `onboarding:${userId ?? 'guest'}`;
}

export function makeRecord(status: Status, answers: Answers, now: Date): OnboardingRecord {
  return { version: ONBOARDING_VERSION, status, answers: cleanAnswers(answers), at: now.toISOString() };
}

export function serialiseRecord(record: OnboardingRecord): string {
  return JSON.stringify(record);
}

/**
 * Reads a saved copy. Nothing saved is null: the questions have never been seen. Anything else
 * counts as seen, so the questions never come back by surprise: a damaged copy or one from
 * another version keeps what it can read and falls back to "skipped" with no answers.
 */
export function parseRecord(raw: unknown): OnboardingRecord | null {
  if (raw === null || raw === undefined) return null;
  let value: unknown = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      value = null;
    }
  }
  const seen: OnboardingRecord = { version: ONBOARDING_VERSION, status: 'skipped', answers: { ...EMPTY_ANSWERS }, at: '' };
  if (!value || typeof value !== 'object') return seen;
  const { version, status, answers, at } = value as Record<string, unknown>;
  const known = status === 'done' || status === 'skipped' ? status : 'skipped';
  if (version !== ONBOARDING_VERSION) return { ...seen, status: known };
  return {
    version: ONBOARDING_VERSION,
    status: known,
    answers: cleanAnswers(answers),
    at: typeof at === 'string' ? at : '',
  };
}

// The website's answers.

const SITE_PROGRAMME_AIMS: Record<string, Aim> = {
  spring_week: 'spring_week',
  summer_internship: 'summer_internship',
  off_cycle: 'summer_internship',
  industrial_placement: 'summer_internship',
  graduate: 'graduate',
  work_experience: 'pre_uni',
  summer_school: 'pre_uni',
  access_programme: 'pre_uni',
  insight_scheme: 'pre_uni',
};

/**
 * A first guess from the answers the student gave simplytk.com's own questions, which live on
 * the account (`user_metadata.onboarding`, read from the session the app already has). Only
 * values the app asks about come through.
 */
export function answersFromSite(metadata: unknown): Answers {
  const site = metadata && typeof metadata === 'object' ? (metadata as Record<string, unknown>).onboarding : null;
  if (!site || typeof site !== 'object') return { ...EMPTY_ANSWERS };
  const { programmes, sectors, stage, year, degree, next } = site as Record<string, unknown>;
  const aims: Aim[] = [];
  for (const programme of Array.isArray(programmes) ? programmes : []) {
    const aim = typeof programme === 'string' ? SITE_PROGRAMME_AIMS[programme] : undefined;
    if (aim) aims.push(aim);
  }
  if (stage === 'school' && next === 'university') aims.push('university');
  let picked: Year | null = null;
  if (stage === 'graduated') picked = 'graduated';
  else if (degree === 'masters' || degree === 'mba' || degree === 'phd') picked = 'postgraduate';
  else if ((YEARS as readonly unknown[]).includes(year)) picked = year as Year;
  return cleanAnswers({ aims, sectors, year: picked });
}

/** Where the questions open: this phone's answers, else the website's, else blank. */
export function startingAnswers(saved: OnboardingRecord | null, siteMetadata: unknown): Answers {
  if (saved && (saved.answers.aims.length || saved.answers.sectors.length || saved.answers.year)) return saved.answers;
  return answersFromSite(siteMetadata);
}
