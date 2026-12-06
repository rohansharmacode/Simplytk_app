import { CONTACT_EMAIL } from '@/lib/pages/contact';
import { SiteApiError, SiteApiMissing } from '@/lib/site-api';

/**
 * Reporting a bug or sending feedback (POST /api/app/feedback, docs/app-api.md). The site
 * keeps the report for the team with the app version, the device and an optional screenshot
 * (a JPEG of at most 1.5 MB). Its 400 messages are shown as they are; while the route is
 * missing the screen offers an email with the same text instead.
 */

export type FeedbackKind = 'bug' | 'idea' | 'other';

export const FEEDBACK_KINDS: readonly { kind: FeedbackKind; label: string; placeholder: string }[] = [
  { kind: 'bug', label: 'Bug', placeholder: 'What happened, and what did you expect?' },
  { kind: 'idea', label: 'Idea', placeholder: 'What would make simplytk better for you?' },
  { kind: 'other', label: 'Other', placeholder: 'Tell us anything' },
];

export const FEEDBACK_MESSAGE_MAX = 5000;
/** The site's limit on a screenshot, decoded. */
export const SCREENSHOT_MAX_BYTES = 1_572_864;
/** A screenshot's longest edge after scaling: sharp enough to read, small enough to send. */
export const SCREENSHOT_LONGEST_EDGE = 1600;

/** The box has something in it worth sending. The site does the real check. */
export function canSendFeedback(message: string): boolean {
  const text = message.trim();
  return text.length > 0 && text.length <= FEEDBACK_MESSAGE_MAX;
}

/** One line naming the phone: "Apple iPhone 15 Pro, iOS 19.1". Empty parts are left out. */
export function deviceLine(device: {
  brand?: string | null;
  modelName?: string | null;
  osName?: string | null;
  osVersion?: string | null;
}): string {
  const brand = device.brand?.trim() ?? '';
  const model = device.modelName?.trim() ?? '';
  // "Apple iPhone" reads fine; "Google Google Pixel" does not.
  const phone = brand && model && !model.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${model}` : model || brand;
  const os = [device.osName?.trim(), device.osVersion?.trim()].filter(Boolean).join(' ');
  return [phone, os].filter(Boolean).join(', ').slice(0, 200);
}

export type FeedbackBody = {
  kind: FeedbackKind;
  message: string;
  screen?: string;
  appVersion?: string;
  device?: string;
  screenshot?: string;
};

/** The fields as the route takes them: empty optional ones left out. */
export function feedbackBody(input: {
  kind: FeedbackKind;
  message: string;
  screen?: string | null;
  appVersion?: string | null;
  device?: string | null;
  screenshot?: string | null;
}): FeedbackBody {
  const optional = (key: 'screen' | 'appVersion' | 'device' | 'screenshot') => {
    const value = input[key]?.trim();
    return value ? { [key]: value } : {};
  };
  return {
    kind: input.kind,
    message: input.message.trim(),
    ...optional('screen'),
    ...optional('appVersion'),
    ...optional('device'),
    ...optional('screenshot'),
  };
}

/** How many bytes a base64 string decodes to. */
export function base64Bytes(base64: string): number {
  const clean = base64.replace(/\s+/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

/**
 * The size to scale a picked image to: its longest edge brought down to `edge`, never up.
 * Null when it is already small enough.
 */
export function screenshotResize(width: number, height: number, edge = SCREENSHOT_LONGEST_EDGE): { width: number } | { height: number } | null {
  if (!(width > 0 && height > 0) || Math.max(width, height) <= edge) return null;
  return width >= height ? { width: edge } : { height: edge };
}

/**
 * The passes the screen tries in turn until the JPEG fits under the site's limit: a gentle
 * compression first, then a smaller, harder one.
 */
export const SCREENSHOT_PASSES: readonly { edge: number; compress: number }[] = [
  { edge: SCREENSHOT_LONGEST_EDGE, compress: 0.7 },
  { edge: 1200, compress: 0.5 },
  { edge: 900, compress: 0.4 },
];

/** What a failed send shows: the email fallback while the route isn't live, else a message. */
export function feedbackFailure(error: unknown): { kind: 'missing' } | { kind: 'message'; text: string } {
  if (error instanceof SiteApiMissing) return { kind: 'missing' };
  if (error instanceof SiteApiError && error.status < 500) return { kind: 'message', text: error.message };
  return { kind: 'message', text: 'Something went wrong. Please try again.' };
}

const SUBJECTS: Record<FeedbackKind, string> = { bug: 'Bug report', idea: 'Idea', other: 'Feedback' };

/**
 * The same report as an email to the contact address, for when the route is missing. A
 * screenshot can't ride along in a mailto link, so the body asks for it to be attached.
 */
export function feedbackMailto(input: {
  kind: FeedbackKind;
  message: string;
  screen?: string | null;
  appVersion?: string | null;
  device?: string | null;
  hasScreenshot?: boolean;
}): string {
  const details = [
    input.screen ? `Screen: ${input.screen}` : '',
    input.appVersion ? `App version: ${input.appVersion}` : '',
    input.device ? `Device: ${input.device}` : '',
  ].filter(Boolean);
  const body = [
    input.message.trim(),
    details.length ? `\n${details.join('\n')}` : '',
    input.hasScreenshot ? '\n(Attach your screenshot to this email.)' : '',
  ]
    .filter(Boolean)
    .join('\n');
  const subject = encodeURIComponent(`simplytk: ${SUBJECTS[input.kind]}`);
  return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${encodeURIComponent(body)}`;
}
