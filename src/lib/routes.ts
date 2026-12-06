import { nativeDrillForPath } from './drills/catalogue';
import { isOAuthReturn } from './google';
import { isTrackId, trackOfLesson } from './learn';
import { sitePathFromUrl } from './site';
import { guideBySlug } from './guides/data';
import { isOpeningId, openingIdFromSlug } from './tracker/openings';
import { trackerPageHref } from './tracker/seo-pages';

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
  ['/pre-uni-tracker', '/pre-uni-tracker'],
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
  ['/written-answers', '/written-answers'],
  ['/outreach', '/outreach'],
  ['/dashboard/outreach', '/outreach?view=queue'],
  ['/likely-questions', '/likely-questions'],
  ['/ai-interviewer', '/ai-interviewer'],
  ['/quant-interview', '/quant-interview'],
  ['/case-prep', '/case-prep'],
  ['/case-interview', '/case-interview'],
  ['/case-structure', '/case-structure'],
  ['/cv-template', '/cv-template'],
  ['/daily', '/daily'],
  ['/deck', '/deck'],
  ['/league', '/ranks?board=league'],
  ['/community', '/community'],
  ['/clans', '/clans'],
  ['/oa-leaderboard', '/oa-leaderboard'],
  ['/dashboard/friends', '/friends'],
  ['/dashboard/settings', '/account'],
  ['/delete-account', '/account'],
  // Interviews: the hub's own pages (src/app/interviews). Case prep and case structure are
  // the top-level screens above.
  ['/case-maths', '/interviews/case-maths'],
  ['/case-exhibits', '/interviews/case-exhibits'],
  ['/interview-method', '/interviews/method'],
  ['/engineering-interview', '/interviews/engineering'],
  ['/efds-interview', '/interviews/efds'],
  // Universities: the site's university pages, under the app's Universities hub.
  ['/universities', '/universities/imperial'],
  ['/admissions-tests', '/universities/tests'],
  ['/admissions-questions', '/universities/questions'],
  ['/admissions-timed', '/universities/timed'],
  ['/admissions-plan', '/universities/plan'],
  ['/grades', '/universities/grades'],
  ['/personal-statement-guide', '/universities/ps-guide'],
  ['/personal-statement-review', '/universities/ps-review'],
  ['/programme-builder', '/universities/programme'],
  ['/parents', '/universities/parents'],
  ['/pre-uni-tracker/degree-apprenticeships', '/universities/apprenticeships'],
  // Academics
  ['/learn', '/learn'],
  ['/flashcards', '/flashcards'],
  ['/a-level-computer-science-flashcards', '/a-level-computer-science-flashcards'],
  ['/periodic-table', '/periodic-table'],
  ['/tmua-logic', '/tmua-logic'],
  ['/physics-equations', '/physics-equations'],
  // The dashboard's tabs and the pages around Progress.
  ['/dashboard/deadlines', '/deadlines'],
  ['/dashboard/alerts', '/alerts'],
  ['/dashboard/documents', '/documents'],
  ['/dashboard/events', '/applications?kind=event'],
  ['/dashboard/stats', '/my-stats'],
  ['/stats', '/detection'],
  ['/season', '/season'],
  ['/rewards', '/rewards'],
  ['/oa', '/oa-prep'],
  // Health & Fitness and Self-improvement: native screens of the same name.
  ['/health-fitness', '/health-fitness'],
  ['/body-fat-calculator', '/body-fat-calculator'],
  ['/tdee-calculator', '/tdee-calculator'],
  ['/one-rep-max', '/one-rep-max'],
  ['/plate-calculator', '/plate-calculator'],
  ['/cut-or-bulk', '/cut-or-bulk'],
  ['/lift-log', '/lift-log'],
  ['/strength-score', '/strength-score'],
  ['/self-improvement', '/self-improvement'],
  ['/habit-tracker', '/habit-tracker'],
  ['/diary', '/diary'],
  ['/stacks', '/stacks'],
  ['/focus', '/focus'],
];

/** Native screens that read the site page's query string (module, topic and set). */
const KEEPS_QUERY = ['/universities/questions', '/universities/timed', '/tmua-logic'];

/**
 * Pages under a native section that are still web pages, e.g. the dashboard's alerts, and any
 * /community/<x> that isn't a post id.
 */
const WEB_UNDER_NATIVE = ['/dashboard/', '/community/', '/flashcards/shared/'];

/** Native sections that win over WEB_UNDER_NATIVE. */
const NATIVE_UNDER_WEB = [
  '/dashboard/applications',
  '/dashboard/friends',
  '/dashboard/settings',
  '/dashboard/deadlines',
  '/dashboard/alerts',
  '/dashboard/documents',
  '/dashboard/events',
  '/dashboard/stats',
  '/dashboard/outreach',
];

/** Native screens that read the site page's query string as it is (?topic=, ?job=). */
const KEEPS_QUERY_FROM_SITE: [pathname: string, href: string][] = [
  ['/practice', '/practice'],
  ['/track', '/track'],
];

/** Site pages whose native screen reads the link's query (a firm, a view, a role). */
const KEEPS_SITE_QUERY = ['/mock-interview', '/written-answers', '/outreach'];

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
  '/oa-leaderboard',
  '/quest',
  '/friends',
  '/account',
  '/new-post',
  '/interviews',
  '/universities',
  '/universities/imperial',
  '/universities/tests',
  '/universities/questions',
  '/universities/timed',
  '/universities/plan',
  '/universities/grades',
  '/universities/ps-guide',
  '/universities/ps-review',
  '/universities/programme',
  '/universities/parents',
  '/universities/apprenticeships',
  '/academics',
  '/learn',
  '/flashcards',
  '/a-level-computer-science-flashcards',
  '/periodic-table',
  '/tmua-logic',
  '/physics-equations',
  '/deadlines',
  '/alerts',
  '/documents',
  '/my-stats',
  '/detection',
  '/season',
  '/rewards',
  '/practice',
  '/track',
  // Health & Fitness and Self-improvement.
  '/health-fitness',
  '/body-fat-calculator',
  '/tdee-calculator',
  '/one-rep-max',
  '/plate-calculator',
  '/cut-or-bulk',
  '/lift-log',
  '/strength-score',
  '/self-improvement',
  '/habit-tracker',
  '/diary',
  '/stacks',
  '/focus',
  '/study',
  // The interview and CV tools.
  '/written-answers',
  '/outreach',
  '/likely-questions',
  '/ai-interviewer',
  '/quant-interview',
  '/case-prep',
  '/case-interview',
  '/case-structure',
  '/cv-template',
  '/cv-rating',
];

/** The Interviews hub's native screens. */
const INTERVIEW_SCREENS = NATIVE_SECTIONS.map(([, href]) => href).filter((href) => href.startsWith('/interviews/'));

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
  if (INTERVIEW_SCREENS.includes(pathname)) return true;
  const lesson = /^\/learn\/lesson\/([^/]+)$/.exec(pathname);
  if (lesson) return !!trackOfLesson(lesson[1]);
  const review = /^\/learn\/review\/([^/]+)$/.exec(pathname);
  if (review) return isTrackId(review[1]);
  if (/^\/flashcards\/[a-z0-9-]{1,64}$/i.test(pathname)) return true;
  if (/^\/likely-questions\/[0-9a-f-]{36}$/i.test(pathname)) return true;
  const post = /^\/post\/([^/]+)$/.exec(pathname);
  if (post) return POST_ID.test(post[1]);
  const profile = /^\/profile\/([^/]+)$/.exec(pathname);
  if (profile) return USERNAME.test(profile[1]);
  if (isNativePageRoute(pathname)) return true;
  return APP_ROUTES.includes(pathname);
}

// ---- Guides, legal and info pages, firm pages and tracker landing pages (native) ----------
/** Site pages with a native screen of the same path. Exact match only. */
const NATIVE_PAGES: Record<string, string> = {
  '/guides': '/guides',
  '/resources': '/resources',
  '/spring-week-playbook/free': '/playbook-free',
  // The full playbook is paid, and the app sells nothing: its link opens the free edition.
  '/spring-week-playbook': '/playbook-free',
  '/privacy': '/privacy',
  '/terms': '/terms',
  '/how-we-list': '/how-we-list',
  '/why-simplytk': '/why-simplytk',
  '/contact': '/contact',
  '/societies': '/societies',
  '/submit-opening': '/submit-opening',
  '/leave-a-review': '/leave-a-review',
  '/explore': '/explore',
  '/research-internships': '/research-internships',
};

/** The native screen for a guide, info page, firm page or tracker landing page, if any. */
function nativePageHref(pathname: string): string | null {
  if (NATIVE_PAGES[pathname]) return NATIVE_PAGES[pathname];
  const guide = /^\/guides\/([^/]+)$/.exec(pathname);
  if (guide) return guideBySlug(guide[1]) ? `/guides/${guide[1]}` : null;
  return trackerPageHref(pathname);
}

function isNativePageRoute(pathname: string): boolean {
  if (Object.values(NATIVE_PAGES).includes(pathname)) return true;
  const guide = /^\/guides\/([^/]+)$/.exec(pathname);
  if (guide) return !!guideBySlug(guide[1]);
  return /^\/company\/[a-z0-9][a-z0-9-]{0,80}$/.test(pathname);
}
// ---------------------------------------------------------------------------------------------

const SCHEME = 'simplytk:';

function pathnameOf(path: string) {
  return path.split(/[?#]/, 1)[0] || '/';
}

function nativeHrefFor(pathname: string): string | null {
  const nativePage = nativePageHref(pathname);
  if (nativePage) return nativePage;
  const opening = /^\/openings\/([^/]+)$/.exec(pathname);
  if (opening) {
    const id = openingIdFromSlug(opening[1]);
    if (id) return `/opening/${id}`;
  }
  const lesson = /^\/learn\/lesson\/([^/]+)$/.exec(pathname);
  if (lesson) return trackOfLesson(lesson[1]) ? `/learn/lesson/${lesson[1]}` : '/learn';
  const review = /^\/learn\/review\/([^/]+)$/.exec(pathname);
  if (review) return isTrackId(review[1]) ? `/learn/review/${review[1]}` : '/learn';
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
  // A link to one course track keeps it, e.g. the consulting course from Case Prep.
  const track = pathname === '/interview-course' ? /[?&]track=([a-z]+)/.exec(sitePath) : null;
  if (track) return `/course?track=${track[1]}`;
  // The learning path keeps its track.
  const learnTrack = pathname === '/learn' ? /[?&]track=([a-z]+)/.exec(sitePath) : null;
  if (learnTrack && isTrackId(learnTrack[1])) return `/learn?track=${learnTrack[1]}`;
  // The overall board's clan view (the Progress page's link) is the clans screen, which has
  // the student's own clan too. The board itself is native (/oa-leaderboard).
  if (pathname === '/oa-leaderboard' && /[?&]view=clans(?:&|#|$)/.test(sitePath)) return '/clans';
  const keeps = KEEPS_QUERY_FROM_SITE.find(([prefix]) => prefix === pathname);
  if (keeps) return `${keeps[1]}${sitePath.slice(pathname.length).split('#', 1)[0]}`;
  const native = nativeHrefFor(pathname);
  if (native && (KEEPS_QUERY.includes(native) || KEEPS_SITE_QUERY.includes(pathname))) {
    const query = /\?[^#]*/.exec(sitePath)?.[0] ?? '';
    // /dashboard/outreach already carries its own query.
    return query && !native.includes('?') ? native + query : native;
  }
  return native ?? `/page?path=${encodeURIComponent(sitePath)}`;
}

/**
 * Map anything the OS or a notification hands the app to an app href:
 *   https://simplytk.com/internship-tracker      -> /tracker
 *   https://simplytk.com/openings/gs-ib-<id>      -> /opening/<id>
 *   simplytk://cv-rater                           -> /page?path=%2Fcv-rater
 *   /more                                         -> /more (already an app route)
 * Unknown input falls back to Home rather than an unmatched-route screen. Google sign-in's
 * return (simplytk://auth-callback#access_token=...) is read by the sign-in sheet only; if
 * the OS ever hands it to the router, it goes Home so the tokens never reach a web view.
 */
export function hrefForIncomingUrl(input: string): string {
  const raw = input.trim();
  if (!raw || isOAuthReturn(raw)) return '/';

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
