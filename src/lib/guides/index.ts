import { GUIDES } from './data';
import type { Guide, GuideGroup } from './types';

export { GUIDES } from './data';
export type { Guide, GuideGroup, GuideLink } from './types';

/** The groups on the guides screen, in the website's order. */
export const GUIDE_GROUPS: { id: GuideGroup; heading: string }[] = [
  { id: 'internships', heading: 'Spring weeks and internships' },
  { id: 'school', heading: 'Sixth form and UCAS' },
];

export const GUIDES_INTRO = 'When programmes open, how to get through each stage, and the free tools for each step.';

export function guideBySlug(slug: string | undefined): Guide | undefined {
  return slug ? GUIDES.find((guide) => guide.slug === slug) : undefined;
}

export function guidesInGroup(group: GuideGroup): Guide[] {
  return GUIDES.filter((guide) => guide.group === group);
}

/** "22 October 2026" for an ISO date, as the website shows it. */
export function formatGuideDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${day} ${months[month - 1]} ${year}`;
}
