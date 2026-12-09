import type { OutreachStatus } from '@/lib/outreach';
import { call, type AiQuota, type AiTier, type Option, type UploadedFile } from '@/lib/site-api';

/**
 * Cold Email AI's calls to simplytk.com (`/api/app/outreach`, a thin wrapper over the site's
 * src/lib/outreach.functions.ts). Nothing is ever sent from the site or the app: the email
 * opens in the student's own mail app. Until the site serves the route, `call` throws
 * `SiteApiMissing` and the screen offers the web page.
 */

export type OutreachFollowUp = {
  /** Days after the first email. */
  dayOffset: number;
  tone: string;
  body: string;
};

/** Someone the student is writing to, with the draft written for them. */
export type OutreachContact = {
  id: string;
  name: string;
  role: string;
  company: string;
  email: string;
  linkedinUrl: string;
  intent: string;
  status: OutreachStatus;
  subject: string;
  body: string;
  followUps: OutreachFollowUp[];
  /** YYYY-MM-DD, or null before it's sent. */
  sentOn: string | null;
  nextFollowUpOn: string | null;
  followUpsSent: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

/** A CV the student has rated, to build the email from without uploading it again. */
export type OutreachCv = { id: string; fileName: string; targetRole: string; score: number; createdAt: string };

export type OutreachHome = {
  quota: AiQuota;
  intents: Option[];
  cvs: OutreachCv[];
  contacts: OutreachContact[];
};

export type OutreachDraft = {
  /** Three subject lines to choose from, shortest first. */
  subjects: string[];
  body: string;
  /** One sentence on what the opener references, so the student can check it is real. */
  personalisation: string;
  followUps: OutreachFollowUp[];
  usedFromCv: string[];
  gaps: string[];
  tier?: AiTier;
  /** The contact row the draft was saved to, so it can be marked sent. */
  contactId: string | null;
};

export type OutreachRequest = {
  company: string;
  recipientName: string;
  recipientRole: string;
  aboutThem: string;
  intent: string;
  notes: string;
  email: string;
  linkedinUrl: string;
  /** The contact being redrafted, so the draft lands on the same row. */
  contactId?: string;
};

/** A contact's fields to save. Left out, a field keeps what the site has. */
export type OutreachContactInput = {
  id?: string;
  name: string;
  company: string;
  role?: string;
  email?: string;
  linkedinUrl?: string;
  intent?: string;
  subject?: string;
  body?: string;
  followUps?: OutreachFollowUp[];
  notes?: string;
};

const PATH = '/api/app/outreach';

export const getOutreach = () => call<OutreachHome>('GET', PATH);

/** Where the credentials line comes from: a CV uploaded now, one already rated, or none. */
export type OutreachCvSource = UploadedFile | { cvRatingId: string } | null;

/** The first email and both follow-ups, in one run. */
export const draftOutreach = (input: OutreachRequest, cv: OutreachCvSource) =>
  call<OutreachDraft>('POST', PATH, { action: 'draft', ...input, ...(cv ?? {}) });

export const saveOutreachContact = (input: OutreachContactInput) =>
  call<OutreachContact>('POST', PATH, { action: 'save', ...input });

/** Move a contact along. "sent" starts the follow-up clock from `sentOn`, the phone's own day. */
export const setOutreachStatus = (id: string, status: OutreachStatus, sentOn: string) =>
  call<OutreachContact>('POST', PATH, { action: 'status', id, status, sentOn });

export const deleteOutreachContact = (id: string) => call<{ ok: true }>('POST', PATH, { action: 'delete', id });
