import { router, type Href } from 'expo-router';

import { hrefForSitePath, TAB_ROOTS } from '@/lib/routes';
import { sitePathFromUrl } from '@/lib/site';

/** Open a simplytk.com page in a web view over the tabs. */
export function openWebPage(path: string, title: string) {
  router.push({ pathname: '/page', params: { path, title } });
}

/**
 * Open a simplytk.com path the best way the app can: its native screen or drill if there
 * is one, else the page in a web view.
 */
export function openSitePath(path: string, title: string) {
  const href = hrefForSitePath(path);
  if (href.startsWith('/page?')) openWebPage(path, title);
  // A tab is switched to, not stacked on top of itself.
  else if (TAB_ROOTS.includes(href.split(/[?#]/, 1)[0])) router.navigate(href as Href);
  else router.push(href as Href);
}

/**
 * Where a simplytk.com link that would have gone to a Safari sheet opens on iOS instead:
 * the path to load in the app's web view, or null to leave the link alone.
 *
 * The iOS app sells nothing. The site hides every purchase only when the request carries
 * the app's user agent token, which the web view sends and a Safari sheet cannot (and the
 * site reads no query flag for it). So on iOS the site never opens in Safari: the web view
 * shows it with Pricing, checkout and Stripe hidden.
 */
export function iosInAppSitePath(url: string, os: string): string | null {
  return os === 'ios' ? sitePathFromUrl(url) : null;
}
