import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import { documentFileProblem, DOCUMENT_TYPES, isListId } from '@/lib/likely-questions';
import { SITE_ORIGIN } from '@/lib/site';
import { accessToken, call, SiteApiMissing, type AiQuota, type AiTier, type UploadedFile } from '@/lib/site-api';

/**
 * Likely Questions on simplytk.com, through GET, POST and DELETE /api/app/likely-questions
 * (docs/native-app-api.md in the site's repo). The shapes are the site's own, from its
 * src/lib/likely-questions.ts.
 */

const PATH = '/api/app/likely-questions';

export type InterviewKind = 'job' | 'university' | 'investor' | 'other';

export type DocumentKind = 'cv' | 'personal_statement' | 'cover_letter' | 'pitch_deck' | 'job_description' | 'other';

export type QuestionCategory = 'opening' | 'motivation' | 'documents' | 'knowledge' | 'commercial' | 'behavioural' | 'curveball';

export type Likelihood = 'high' | 'medium' | 'low';

/** Where a question comes from. */
export type QuestionBasis = 'reported' | 'news' | 'documents' | 'role';

export type LikelyQuestion = {
  question: string;
  category: QuestionCategory;
  likelihood: Likelihood;
  basis: QuestionBasis;
  /** The document it is drawn from, when the basis is "documents". */
  document: DocumentKind | null;
  /** Why it is likely to come up. Carries [n] markers into the sources. */
  why: string;
  /** What a strong answer covers, for this candidate. */
  approach: string;
  /** What an interviewer is likely to ask next. */
  followUps: string[];
  /** The sources behind it, numbered from 1. */
  sources: number[];
};

/** A web page the research read, numbered from 1 in the order it is first cited. */
export type LikelySource = { url: string; title: string; domain: string };

export type LikelyQuestionsResult = {
  /** The saved list's id, or null when the site could not save it. */
  id: string | null;
  title: string;
  kind: InterviewKind;
  organisation: string;
  role: string;
  /** What this interview is likely to be like. May carry [n] markers. */
  summary: string;
  /** Its format and stages, as reported. May carry [n] markers; empty when unknown. */
  format: string;
  lookFor: string[];
  news: string[];
  questions: LikelyQuestion[];
  sources: LikelySource[];
  /** Whether the web was searched for this list, and why not when it wasn't. */
  researched: boolean;
  researchNote: string;
  searches: number;
  consulted: number;
  /** The documents it was written from: kinds and names only. */
  documents: { kind: DocumentKind; name: string }[];
  tier: AiTier;
  createdAt: string;
};

/** A saved list, as the setup screen lists it. */
export type SavedLikelyQuestions = { id: string; title: string; questions: number; createdAt: string };

export type LikelyQuestionsState = {
  quota: AiQuota;
  /** Whether the web is searched for each list. */
  research: boolean;
  saved: SavedLikelyQuestions[];
};

/** A document as a run sends it: the text the site read from a file, or pasted. */
export type LikelyDocument = { kind: DocumentKind; name: string; text: string };

export type ReadDocument = { name: string; text: string; words: number };

export type LikelyRequest = {
  kind: InterviewKind;
  organisation: string;
  role: string;
  notes: string;
  documents: LikelyDocument[];
};

export const getLikelyQuestions = () => call<LikelyQuestionsState>('GET', PATH);

export const getLikelyList = (id: string) => call<LikelyQuestionsResult>('GET', `${PATH}?id=${encodeURIComponent(id)}`);

export const deleteLikelyList = (id: string) => call<{ ok: true }>('DELETE', `${PATH}?id=${encodeURIComponent(id)}`);

/** The site reads one file's text and keeps nothing; the app holds it until the run. */
export const readDocument = (kind: DocumentKind, file: UploadedFile) =>
  call<ReadDocument>('POST', PATH, { action: 'read', kind, ...file });

/** A run's connection ended before its reply: the list may still have been written and saved. */
export class RunLost extends Error {
  constructor() {
    super('The connection dropped before your list arrived.');
    this.name = 'RunLost';
  }
}

/**
 * Longer than the site's own deadline for a run (web research, then up to 150 seconds of
 * writing), so the phone never gives up first.
 */
const RUN_TIMEOUT_MS = 240_000;

/**
 * Searches the web and writes the list, which takes one to two minutes. Sent with
 * XMLHttpRequest rather than fetch so it can carry its own timeout: iOS otherwise drops a
 * request that has had no reply for 60 seconds. Throws RunLost when the connection ends
 * without the site's reply, the site's message when it refuses, and SiteApiMissing before
 * the route is live.
 */
export async function predictLikelyQuestions(input: LikelyRequest): Promise<LikelyQuestionsResult> {
  const token = await accessToken();
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `${SITE_ORIGIN}${PATH}`);
    request.timeout = RUN_TIMEOUT_MS;
    request.setRequestHeader('Accept', 'application/json');
    request.setRequestHeader('Content-Type', 'application/json');
    if (token) request.setRequestHeader('Authorization', `Bearer ${token}`);
    request.onload = () => {
      // A path the site doesn't serve renders its HTML 404 page rather than JSON.
      const isJson = (request.getResponseHeader('content-type') ?? '').includes('application/json');
      if (request.status === 404 && !isJson) {
        reject(new SiteApiMissing(PATH));
        return;
      }
      // No reply at all, or a gateway that gave up waiting (502, 504, 524) with its own page,
      // while the site may still finish and save the list.
      if (request.status === 0 || (request.status >= 500 && !isJson)) {
        reject(new RunLost());
        return;
      }
      let payload: unknown = null;
      if (isJson) {
        try {
          payload = JSON.parse(request.responseText);
        } catch {
          payload = null;
        }
      }
      if (request.status < 200 || request.status >= 300) {
        const message =
          payload && typeof payload === 'object' && typeof (payload as { error?: unknown }).error === 'string'
            ? (payload as { error: string }).error
            : `Request failed (${request.status})`;
        reject(new Error(message));
        return;
      }
      if (!payload || typeof payload !== 'object') {
        reject(new RunLost());
        return;
      }
      resolve(payload as LikelyQuestionsResult);
    };
    request.onerror = () => reject(new RunLost());
    request.ontimeout = () => reject(new RunLost());
    request.send(JSON.stringify({ action: 'predict', ...input }));
  });
}

/**
 * Lets the student pick a document from Files (or Drive, or wherever), read as base64 for
 * the site to turn into text. Null when they back out; throws a message they can act on.
 * `label` names the document in it, like "Your pitch deck".
 */
export async function pickDocument(label: string): Promise<UploadedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: DOCUMENT_TYPES, copyToCacheDirectory: true });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  const problem = documentFileProblem(asset.name, asset.size, label);
  if (problem) throw new Error(problem);
  const fileBase64 = await new File(asset.uri).base64();
  return { fileName: asset.name, fileBase64 };
}

// ---- Lists made this visit ---------------------------------------------------------------

type Kept = { result: LikelyQuestionsResult; jobDescription: string };

/**
 * The lists made since the app opened, by id, so the list screen shows one at once and can
 * hand its job description to the AI Interviewer, as the site does for a list made on the
 * page. A list the site could not save lives only here, under a made-up key.
 */
const kept = new Map<string, Kept>();
let unsaved = 0;

/** Keeps a list just made and returns the key the list screen opens it by. */
export function keepList(result: LikelyQuestionsResult, jobDescription: string): string {
  const key = result.id ?? `unsaved-${++unsaved}`;
  kept.set(key, { result, jobDescription });
  return key;
}

/** The job description behind a list made this visit, or "". */
export function jobDescriptionFor(key: string): string {
  return kept.get(key)?.jobDescription ?? '';
}

/** One list: from this visit if it was made here, else from the account. */
export async function loadList(key: string): Promise<LikelyQuestionsResult> {
  const own = kept.get(key);
  if (own) return own.result;
  if (!isListId(key)) throw new Error('That list wasn’t saved, so it can’t be opened again. Make a new one.');
  return getLikelyList(key);
}

/** Forgets a deleted list. */
export function forgetList(id: string) {
  kept.delete(id);
}
