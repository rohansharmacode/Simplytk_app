/**
 * The website's labels for programme types and sectors, in its own order
 * (PROGRAMME_TYPE_LABELS and SECTOR_LABELS in src/lib/tracker.ts on the site). The alert
 * filters and the season report use these keys.
 */
export const PROGRAMME_TYPE_LABELS: Record<string, string> = {
  spring_week: 'Spring week',
  summer_internship: 'Summer internship',
  off_cycle: 'Off-cycle',
  industrial_placement: 'Industrial placement',
  graduate: 'Graduate',
  vacation_scheme: 'Vacation scheme',
  thesis: 'Thesis with a firm',
  work_experience: 'Work experience',
  apprenticeship: 'Apprenticeship',
  summer_school: 'Summer school / residential',
  access_programme: 'Access programme',
};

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

/** A label for a stored key, or the key with spaces when it is not one of ours. */
export function labelFor(labels: Record<string, string>, key: string): string {
  return Object.prototype.hasOwnProperty.call(labels, key) ? labels[key] : key.replace(/_/g, ' ');
}
