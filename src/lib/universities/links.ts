/**
 * Where a link on the university guides goes in the app. The website links to its own
 * paths; here each one becomes the native screen that replaces it, the simplytk.com page
 * in a web view, or an official page in the in-app browser.
 */

export type GuideTarget =
  /** A native screen of the app, pushed onto the stack. */
  | { kind: 'app'; href: string }
  /** A simplytk.com path that the app resolves itself: a drill, a tab or a web view. */
  | { kind: 'site'; path: string; title: string }
  /** A simplytk.com page that stays a web page in the app. */
  | { kind: 'web'; path: string; title: string }
  /** An official page outside simplytk (Imperial, UAT-UK, UCAS). */
  | { kind: 'external'; url: string };

/** The website's paths in this section and the app's native screens for them. */
export const GUIDE_APP_PATHS: Record<string, string> = {
  '/universities': '/universities',
  '/admissions-tests': '/universities/admissions-tests',
  '/interview-method': '/universities/interview-method',
  '/personal-statement-guide': '/universities/personal-statement-guide',
  '/admissions-questions': '/admissions',
  '/admissions-timed': '/admissions/timed',
  '/admissions-plan': '/admissions/plan',
  '/tmua-logic': '/tmua-logic',
  '/efds-interview': '/efds-interview',
  '/engineering-interview': '/engineering-interview',
  '/ps-builder': '/ps-builder',
};

/** Website pages the app keeps as web pages: the spoken mock needs the browser's speech. */
const WEB_ONLY = new Set(['/efds-mock']);

/** How the app opens a simplytk.com path that one of the guides links to. */
export function guideTarget(path: string, title: string): GuideTarget {
  if (WEB_ONLY.has(path)) return { kind: 'web', path, title };
  const href = GUIDE_APP_PATHS[path];
  if (href) return { kind: 'app', href };
  return { kind: 'site', path, title };
}

/** An official page, opened in the in-app browser. */
export function officialTarget(url: string): GuideTarget {
  return { kind: 'external', url };
}

/** Whether a link leaves the app (no chevron on its row, an arrow instead). */
export function leavesApp(target: GuideTarget): boolean {
  return target.kind === 'external';
}
