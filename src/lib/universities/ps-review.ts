/**
 * simplytk.com/personal-statement-review's words, without its prices: the app sells
 * nothing on iOS, and on Android the order and the payment stay on the website.
 */
export const PS_REVIEW_TURNAROUND = '72-hour turnaround';
export const REVIEW_FAST_TRACK_TURNAROUND = '24-hour turnaround';

export const PS_REVIEW_INCLUDED = [
  'Read as one statement, the way a tutor receives it',
  'Judged on voice: whether it sounds like you, or like everyone else applying',
  'Weighed against the courses and universities you name',
  'Line-by-line annotations on the version you send',
  'Structural rewrite suggestions, with a stronger opener and close',
  `${PS_REVIEW_TURNAROUND} from payment confirmation`,
  'British English throughout · UCAS 2026 format-aware',
] as const;

/** What the iOS app shows in place of anything that takes money (the site's lib/ios-app.ts). */
export function notInAppMessage(what = 'Passes, credits and reviews'): string {
  return `${what} are not available in the iOS app. Everything free works here as it does on the web.`;
}
