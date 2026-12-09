import { SiteApiError, SiteApiMissing } from '@/lib/site-api';

/**
 * Submitting an opening the tracker is missing (POST /api/app/contributions, the site's
 * /submit-opening form). The site checks the link and keeps the limit of five an hour; its
 * 400 messages ("Please enter a valid link.", "Too many submissions...") are shown as they are.
 */

/** The link box has something in it worth sending. The site does the real check. */
export function canSubmitOpening(url: string): boolean {
  return url.trim().length > 0;
}

/** The fields as the route takes them: empty optional ones left out. */
export function contributionBody(input: { url: string; notes: string; email: string }): { url: string; notes?: string; email?: string } {
  const notes = input.notes.trim();
  const email = input.email.trim();
  return { url: input.url.trim(), ...(notes ? { notes } : {}), ...(email ? { email } : {}) };
}

/** What a failed submit shows: the web form while the route isn't live, else a message. */
export function submitFailure(error: unknown): { kind: 'missing' } | { kind: 'message'; text: string } {
  if (error instanceof SiteApiMissing) return { kind: 'missing' };
  if (error instanceof SiteApiError && error.status < 500) return { kind: 'message', text: error.message };
  return { kind: 'message', text: 'Something went wrong. Please try again.' };
}
