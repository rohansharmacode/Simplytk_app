/**
 * What a failed action says to the student. A raw error ("/api/app/clans/join is not on
 * simplytk.com yet", "Network request failed", "Request failed (500)") means nothing to
 * them, so every action's Alert and inline error goes through `describeFailure`.
 *
 * Pure: it reads the error's name rather than importing the classes in site-api.ts.
 */

export type FailureText = {
  /** One plain sentence or two, ready for an Alert's body or a line under a button. */
  text: string;
  /**
   * The app's endpoint isn't on the live site yet (SiteApiMissing). The screen offers its
   * simplytk.com page ("Open on simplytk.com"), where the same thing already works.
   */
  missing: boolean;
};

export const MISSING_TEXT = 'This needs a website update before it works in the app. Until then, it works on simplytk.com.';
export const OFFLINE_TEXT = 'Couldn’t reach simplytk.com. Check your connection and try again.';
export const SERVER_TEXT = 'simplytk.com had a problem with that. Try again in a moment.';
export const SIGNED_OUT_TEXT = 'Your sign-in has expired. Sign out and back in, then try again.';
/** A 403: signed in, but this account may not do it (a clan rule, someone else's post). */
export const FORBIDDEN_TEXT = 'Your account can’t do that.';
export const GENERIC_TEXT = 'Something went wrong. Try again in a moment.';

/** The label of the button that opens the screen's page on the website. */
export const OPEN_ON_SITE = 'Open on simplytk.com';

const OFFLINE = /network request failed|failed to fetch|network ?error|internet connection|timed? ?out|aborted|load failed/i;
const STATUS_ONLY = /^Request failed \((\d{3})\)$/;

/**
 * True for a message that reads as a sentence meant for people: the site's own refusals
 * ("Keep the title under 140 characters.") and the app's ("Type a bit more."), not a
 * program's ("undefined is not an object", "JSON Parse error: ...").
 */
function readsAsSentence(message: string): boolean {
  const text = message.trim();
  if (!text || text.length > 240) return false;
  if (!/^[A-Z]/.test(text)) return false;
  if (!/[.!?)]$/.test(text)) return false;
  if (/\/api\/|https?:\/\/|\bat \w+ \(|\bundefined\b|\bnull is not\b|^[A-Za-z]*Error\b|\w+Error:/.test(text)) return false;
  return true;
}

/** A bare refusal word ("Forbidden") says nothing the fixed sentence doesn't. */
const BARE_REFUSAL = /^(forbidden|unauthori[sz]ed|access denied|not allowed|permission denied)\.?$/i;

function fromStatus(status: number): string {
  // Only 401 means the sign-in is gone; 403 is a refusal for a signed-in student.
  if (status === 401) return SIGNED_OUT_TEXT;
  if (status === 403) return FORBIDDEN_TEXT;
  if (status >= 500) return SERVER_TEXT;
  return GENERIC_TEXT;
}

export function describeFailure(failure: unknown): FailureText {
  const name = failure instanceof Error ? failure.name : '';
  const message = failure instanceof Error ? failure.message : typeof failure === 'string' ? failure : '';
  if (name === 'SiteApiMissing') return { text: MISSING_TEXT, missing: true };
  // A page instead of data: a Wi-Fi login page or a bot check stood in front of the site.
  if (name === 'SiteApiUnreadable') return { text: OFFLINE_TEXT, missing: false };
  if (name === 'TypeError' && OFFLINE.test(message)) return { text: OFFLINE_TEXT, missing: false };
  if (OFFLINE.test(message) && !readsAsSentence(message)) return { text: OFFLINE_TEXT, missing: false };
  // The site's own refusal: its words are written for students ("Username taken"), so show
  // them unless they are a status line or point at an API path.
  if (name === 'SiteApiError') {
    const code = failure instanceof Error && 'status' in failure ? Number(failure.status) : 0;
    if (code === 401) return { text: SIGNED_OUT_TEXT, missing: false };
    if (
      code >= 500 ||
      STATUS_ONLY.test(message.trim()) ||
      /\/api\//.test(message) ||
      !message.trim() ||
      (code === 403 && BARE_REFUSAL.test(message.trim()))
    ) {
      return { text: fromStatus(code), missing: false };
    }
    return { text: message.trim(), missing: false };
  }
  const status = STATUS_ONLY.exec(message.trim());
  if (status) return { text: fromStatus(Number(status[1])), missing: false };
  if (name !== 'TypeError' && readsAsSentence(message)) return { text: message.trim(), missing: false };
  return { text: GENERIC_TEXT, missing: false };
}
