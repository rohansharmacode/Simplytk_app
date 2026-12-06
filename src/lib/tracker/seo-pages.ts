import { isRegion, TYPES, type Filters, type OpeningType, type Region } from './openings';
import { isSector } from './site/tracker';

/**
 * The website's tracker landing pages (/internship-tracker/us, /internship-tracker/sector/law,
 * /internship-tracker/spring-weeks, ...) are the tracker with one filter set. The app opens its
 * own Tracker tab with that filter instead (src/lib/tracker-seo.ts on the website).
 */

/** /internship-tracker/<market> pages and the region each one shows. */
export const REGION_PAGES: Record<string, Region> = {
  us: 'us',
  india: 'in',
  switzerland: 'ch',
  gulf: 'gcc',
  australia: 'au',
  germany: 'de',
  netherlands: 'nl',
  singapore: 'sg',
  'hong-kong': 'hk',
};

/** /internship-tracker/sector/<slug> and the `companies.sector` value it shows. */
export const SECTOR_SLUGS: Record<string, string> = {
  'investment-banking': 'investment_banking',
  'quant-trading': 'quant_trading',
  'asset-management': 'asset_management',
  consulting: 'consulting',
  'professional-services': 'professional_services',
  law: 'law',
  engineering: 'engineering',
  tech: 'tech',
  startups: 'startup',
};

export const SECTOR_NAMES: Record<string, string> = {
  investment_banking: 'Investment banking',
  quant_trading: 'Quant & trading',
  asset_management: 'Asset management',
  consulting: 'Consulting',
  professional_services: 'Professional services',
  law: 'Law',
  engineering: 'Engineering',
  tech: 'Tech',
  startup: 'Startups',
};

const PROGRAMME_PAGES: Record<string, OpeningType> = {
  'spring-weeks': 'spring_week',
  'summer-internships': 'summer_internship',
};

/** A firm's slug as the site writes it. */
const FIRM_SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/i;

/**
 * The app href for a /internship-tracker/<...> or /companies/<slug> page, or null when the
 * path isn't one of them.
 */
export function trackerPageHref(pathname: string): string | null {
  const company = /^\/companies\/([^/]+)$/.exec(pathname) ?? /^\/internship-tracker\/firm\/([^/]+)$/.exec(pathname);
  if (company) return FIRM_SLUG.test(company[1]) ? `/company/${company[1].toLowerCase()}` : null;
  const sector = /^\/internship-tracker\/sector\/([^/]+)$/.exec(pathname);
  if (sector) return SECTOR_SLUGS[sector[1]] ? `/tracker?sector=${SECTOR_SLUGS[sector[1]]}` : '/tracker';
  const page = /^\/internship-tracker\/([^/]+)$/.exec(pathname);
  if (!page) return null;
  if (REGION_PAGES[page[1]]) return `/tracker?region=${REGION_PAGES[page[1]]}`;
  if (PROGRAMME_PAGES[page[1]]) return `/tracker?type=${PROGRAMME_PAGES[page[1]]}`;
  // /internship-tracker/2027 and anything else under it is the whole board.
  return '/tracker';
}

/** Tracker params a link can carry. */
export type TrackerLink = { region?: string; type?: string; sector?: string; firm?: string };

/** True when a link asks for any of the filters below. */
export function hasTrackerLink(link: TrackerLink): boolean {
  return !!(link.region || link.type || link.sector || link.firm);
}

/**
 * The filters a tracker link opens with: the stage and region kept unless the link names a
 * region, everything else from the link. Unknown values are ignored.
 */
export function filtersFromLink(link: TrackerLink, current: Filters): Filters {
  const region = isRegion(link.region) ? link.region : current.region;
  const type = (TYPES as readonly string[]).includes(link.type ?? '') ? (link.type as OpeningType) : null;
  const sector = isSector(link.sector) ? link.sector : undefined;
  return {
    stage: 'uni',
    region,
    types: type ? [type] : [],
    // A firm link searches the board for the firm, as the site's search box does.
    q: typeof link.firm === 'string' ? link.firm.slice(0, 60) : '',
    ...(sector ? { sectors: [sector] } : {}),
  };
}
