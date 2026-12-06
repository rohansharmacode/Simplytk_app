import { nativeDrillForPath } from './drills/catalogue';
import { sitePathFromUrl } from './site';
import { isOpeningId, openingIdFromSlug } from './tracker/openings';

/**
 * The app's tabs are native: Home, Tracker, Community, Progress and More. A simplytk.com
 * link opens the native screen that shows the same thing where there is one, and the page
 * in a web view otherwise.
 */

/** The tabs' root routes. Going to one switches tabs instead of stacking a copy. */
export const TAB_ROOTS = ['/', '/tracker', '/community', '/progress', '/more'];

/** Site sections that have a native screen. Longest prefix wins. */
const NATIVE_SECTIONS: [prefix: string, href: string][] = [
  ['/dashboard', '/'],
  ['/dashboard/applications', '/applications'],
  ['/internship-tracker', '/tracker'],
  ['/pre-uni-tracker', '/tracker?stage=preuni'],
  ['/expected-openings', '/opening-soon'],
  ['/live', '/live'],
  ['/opportunities', '/opportunities'],
  ['/progress', '/progress'],
  ['/1v1', '/duels'],
  ['/oa-prep', '/oa-prep'],
  ['/interview-course', '/course'],
  ['/interview-prep', '/interview-prep'],
  ['/mock-interview', '/mock-interview'],
  ['/cv-rater', '/cv-rater'],
  ['/cover-letter', '/cover-letter'],
  ['/ps-builder', '/ps-builder'],
  ['/study-coach', '/study-coach'],
  ['/daily', '/daily'],
  ['/deck', '/deck'],
  ['/oa-leaderboard', '/ranks'],
  ['/league', '/ranks?board=league'],
  ['/community', '/community'],
  ['/clans', '/clans'],
  ['/dashboard/friends', '/friends'],
  ['/dashboard/settings', '/account'],
  ['/delete-account', '/account'],
  ['/universities', '/universities'],
  ['/admissions-tests', '/universities/admissions-tests'],
  ['/interview-method', '/universities/interview-method'],
  ['/personal-statement-guide', '/universities/personal-statement-guide'],
  ['/admissions-questions', '/admissions'],
  ['/admissions-timed', '/admissions/timed'],
  ['/admissions-plan', '/admissions/plan'],
  ['/tmua-logic', '/tmua-logic'],
  ['/efds-interview', '/efds-interview'],
  ['/engineering-interview', '/engineering-interview'],
  ['/grades', '/grades'],
  ['/focus', '/focus'],
  ['/periodic-table', '/periodic-table'],
  ['/physics-equations', '/physics-equations'],
];

/**
 * Pages under a native section that are still web pages, e.g. the dashboard's alerts, and any
 * /community/<x> that isn't a post id.
 */
const WEB_UNDER_NATIVE = ['/dashboard/', '/community/'];

/** Native sections that win over WEB_UNDER_NATIVE. */
const NATIVE_UNDER_WEB = ['/dashboard/applications', '/dashboard/friends', '/dashboard/settings'];

/** Routes that exist in the app itself (src/app). */
const APP_ROUTES = [
  '/',
  '/tracker',
  '/daily',
  '/ranks',
  '/community',
  '/deck',
  '/more',
  '/drills',
  '/page',
  '/challenge',
  '/sign-in',
  '/applications',
  '/opening-soon',
  '/live',
  '/opportunities',
  '/progress',
  '/duels',
  '/oa-prep',
  '/course',
  '/interview-prep',
  '/mock-interview',
  '/cv-rater',
  '/cover-letter',
  '/ps-builder',
  '/study-coach',
  '/clans',
  '/friends',
  '/account',
  '/new-post',
  '/universities',
  '/universities/admissions-tests',
  '/universities/interview-method',
  '/universities/personal-statement-guide',
  '/admissions',
  '/admissions/timed',
  '/admissions/plan',
  '/tmua-logic',
  '/efds-interview',
  '/engineering-interview',
  '/grades',
  '/focus',
  '/periodic-table',
  '/physics-equations',
];

/** Site paths whose native screen reads the same query string (filters, focus topic, set). */
const KEEP_QUERY = ['/admissions-questions', '/admissions-timed', '/admissions-plan', '/tmua-logic'];

/** A community post's id, as in simplytk.com/community/<id>. */
const POST_ID = /^[0-9a-f-]{36}$/i;
/** A username, as in simplytk.com/u/<username>. */
const USERNAME = /^[A-Za-z0-9_]{3,20}$/;

function isAppRoute(pathname: string) {
  const play = /^\/play\/([^/]+)$/.exec(pathname);
  if (play) return !!nativeDrillForPath(play[1]);
  const opening = /^\/opening\/([^/]+)$/.exec(pathname);
  if (opening) return isOpeningId(opening[1]);
  if (/^\/duels\/[a-z0-9]{6,12}$/i.test(pathname)) return true;
  if (/^\/course\/[a-z0-9-]+$/i.test(pathname)) return true;
  const post = /^\/post\/([^/]+)$/.exec(pathname);
  if (post) return POST_ID.test(post[1]);
  const profile = /^\/profile\/([^/]+)$/.exec(pathname);
  if (profile) return USERNAME.test(profile[1]);
  return APP_ROUTES.includes(pathname);
}

const SCHEME = 'simplytk:';

function pathnameOf(path: string) {
  return path.split(/[?#]/, 1)[0] || '/';
}

function nativeHrefFor(pathname: string): string | null {
  const opening = /^\/openings\/([^/]+)$/.exec(pathname);
  if (opening) {
    const id = openingIdFromSlug(opening[1]);
    if (id) return `/opening/${id}`;
  }
  const duel = /^\/1v1\/([a-z0-9]{6,12})$/i.exec(pathname);
  if (duel) return `/duels/${duel[1].toLowerCase()}`;
  const post = /^\/community\/([^/]+)$/.exec(pathname);
  if (post) return POST_ID.test(post[1]) ? `/post/${post[1].toLowerCase()}` : null;
  const profile = /^\/u\/([^/]+)$/.exec(pathname);
  if (profile) return USERNAME.test(profile[1]) ? `/profile/${profile[1]}` : null;
  const native = NATIVE_UNDER_WEB.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (!native && WEB_UNDER_NATIVE.some((prefix) => pathname.startsWith(prefix))) return null;
  // Longest prefix wins, so /dashboard/applications beats /dashboard.
  let best: [prefix: string, href: string] | null = null;
  for (const entry of NATIVE_SECTIONS) {
    const [prefix] = entry;
    if ((pathname === prefix || pathname.startsWith(`${prefix}/`)) && (!best || prefix.length > best[0].length)) best = entry;
  }
  return best ? best[1] : null;
}

/**
 * App href that shows a simplytk.com path: a native screen or drill if the app has one,
 * else the page in a web view.
 */
export function hrefForSitePath(path: string): string {
  const sitePath = path.startsWith('/') ? path : `/${path}`;
  const pathname = pathnameOf(sitePath);
  if (pathname === '/') return '/';
  const drill = nativeDrillForPath(pathname);
  if (drill) return `/play/${drill.slug}`;
  // A clan invite link keeps its code.
  const join = pathname === '/clans' ? /[?&]join=([^&#]+)/.exec(sitePath) : null;
  if (join) return `/clans?join=${join[1]}`;
  const native = nativeHrefFor(pathname);
  if (!native) return `/page?path=${encodeURIComponent(sitePath)}`;
  const query = /\?[^#]*/.exec(sitePath)?.[0];
  return query && query.length > 1 && KEEP_QUERY.includes(pathname) ? `${native}${query}` : native;
}

/**
 * Map anything the OS or a notification hands the app to an app href:
 *   https://simplytk.com/internship-tracker      -> /tracker
 *   https://simplytk.com/openings/gs-ib-<id>      -> /opening/<id>
 *   simplytk://cv-rater                           -> /page?path=%2Fcv-rater
 *   /more                                         -> /more (already an app route)
 * Unknown input falls back to Home rather than an unmatched-route screen.
 */
export function hrefForIncomingUrl(input: string): string {
  const raw = input.trim();
  if (!raw) return '/';

  if (/^https?:\/\//i.test(raw)) {
    const sitePath = sitePathFromUrl(raw);
    return sitePath ? hrefForSitePath(sitePath) : '/';
  }

  let path = raw;
  if (raw.toLowerCase().startsWith(SCHEME)) {
    // simplytk://cv-rater?x=1 and simplytk:///cv-rater both mean the path /cv-rater?x=1.
    path = `/${raw.slice(SCHEME.length).replace(/^\/+/, '')}`;
  }
  if (!path.startsWith('/')) return '/';

  if (isAppRoute(pathnameOf(path))) return path;
  return hrefForSitePath(path);
}

/**
 * Where a tapped notification goes. Opening alerts carry the opening's `jobId` and open it
 * with its apply link; anything else carries a simplytk.com `url` (or `path`). An alert
 * whose only link is a firm's own application page opens the tracker.
 */
export function hrefForNotificationData(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const { jobId, url, path } = data as { jobId?: unknown; url?: unknown; path?: unknown };
  if (typeof jobId === 'string' && isOpeningId(jobId)) return `/opening/${jobId.toLowerCase()}`;
  const target = typeof url === 'string' ? url : typeof path === 'string' ? path : null;
  if (!target) return null;
  if (/^https?:\/\//i.test(target) && !sitePathFromUrl(target)) return '/tracker';
  return hrefForIncomingUrl(target);
}
