import { REGION_LABELS, type Region } from '@/lib/tracker/openings';

/**
 * simplytk.com/societies (src/routes/societies.tsx on the website): the tracker embed and the
 * public JSON feed a student society can build on, with the same filters and links.
 */
const SITE = 'https://simplytk.com';

/** The website's `companies.sector` values and their labels (src/lib/tracker.ts). */
export const SECTOR_LABELS: Record<string, string> = {
  investment_banking: 'Investment banking',
  quant_trading: 'Quant & trading',
  asset_management: 'Asset management',
  consulting: 'Consulting',
  professional_services: 'Professional services',
  law: 'Law',
  engineering: 'Engineering',
  tech: 'Tech',
  startup: 'Startups',
  research: 'Research institutes & societies',
  university: 'Universities',
  charity: 'Charities & access schemes',
  other: 'Other employers',
};

/** The university programmes the embed can show (the site leaves the pre-uni ones out). */
export const EMBED_PROGRAMMES: Record<string, string> = {
  spring_week: 'Spring week',
  summer_internship: 'Summer internship',
  off_cycle: 'Off-cycle',
  industrial_placement: 'Industrial placement',
  graduate: 'Graduate',
  vacation_scheme: 'Vacation scheme',
  thesis: 'Thesis with a firm',
};

export const EMBED_LIMITS = [5, 10, 15, 25] as const;

export type EmbedOptions = { region: Region; sector: string; programme: string; limit: number };

export const DEFAULT_EMBED: EmbedOptions = { region: 'uk', sector: '', programme: '', limit: 10 };

function query(options: EmbedOptions): string {
  const params: string[] = [];
  if (options.region !== 'uk') params.push(`region=${options.region}`);
  if (options.sector) params.push(`sector=${encodeURIComponent(options.sector)}`);
  if (options.programme) params.push(`programme=${encodeURIComponent(options.programme)}`);
  params.push(`limit=${options.limit}`);
  return params.join('&');
}

export function embedUrl(options: EmbedOptions): string {
  return `${SITE}/embed/tracker?${query(options)}`;
}

export function feedUrl(options: EmbedOptions): string {
  return `${SITE}/api/public/feed?${query(options)}`;
}

/** The iframe a society pastes into its own site. */
export function embedSnippet(options: EmbedOptions): string {
  return `<iframe src="${embedUrl(options)}" title="Live internship openings from simplytk" width="100%" height="420" style="border:0;border-radius:12px" loading="lazy"></iframe>`;
}

export function regionLabel(region: Region): string {
  return REGION_LABELS[region];
}
