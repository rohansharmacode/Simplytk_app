import type {
  DocumentKind,
  InterviewKind,
  Likelihood,
  LikelyDocument,
  LikelyQuestion,
  LikelyQuestionsResult,
  QuestionBasis,
  QuestionCategory,
  SavedLikelyQuestions,
} from '@/lib/likely-questions-api';
import type { AiQuota } from '@/lib/site-api';

/**
 * Likely Questions: the questions one student is likely to be asked in one interview. They
 * say what the interview is for, add what they applied with (a CV, a personal statement, a
 * cover letter, a pitch deck, the job description), and the site searches the web for what
 * that interview asks, then writes the questions. Labels, limits and wording follow the
 * site's src/lib/likely-questions.ts and its page, so the two read the same.
 */

export type InterviewKindDef = {
  label: string;
  /** The organisation field's label and example. */
  organisation: string;
  organisationExample: string;
  /** The role field's example. */
  roleExample: string;
};

export const INTERVIEW_KINDS: Record<InterviewKind, InterviewKindDef> = {
  job: {
    label: 'Job or internship',
    organisation: 'Firm',
    organisationExample: 'Goldman Sachs',
    roleExample: 'Summer analyst, investment banking, London. Superday.',
  },
  university: {
    label: 'University',
    organisation: 'University and college',
    organisationExample: 'University of Oxford, Balliol College',
    roleExample: 'PPE. December admissions interview.',
  },
  investor: {
    label: 'Investor pitch',
    organisation: 'Investor, fund or programme',
    organisationExample: 'Seedcamp',
    roleExample: 'Pre-seed round for a B2B software startup. First partner meeting.',
  },
  other: {
    label: 'Something else',
    organisation: 'Organisation',
    organisationExample: 'Rhodes Trust',
    roleExample: 'Rhodes Scholarship, final interview.',
  },
};

export const INTERVIEW_KIND_OPTIONS = (Object.keys(INTERVIEW_KINDS) as InterviewKind[]).map((key) => ({
  key,
  label: INTERVIEW_KINDS[key].label,
}));

export const DOCUMENT_KINDS: Record<DocumentKind, { label: string }> = {
  cv: { label: 'CV' },
  personal_statement: { label: 'Personal statement' },
  cover_letter: { label: 'Cover letter' },
  pitch_deck: { label: 'Pitch deck' },
  job_description: { label: 'Job or course description' },
  other: { label: 'Other notes' },
};

export const DOCUMENT_KIND_OPTIONS = (Object.keys(DOCUMENT_KINDS) as DocumentKind[]).map((key) => ({
  key,
  label: DOCUMENT_KINDS[key].label,
}));

/** The document offered first for each kind of interview. */
export const SUGGESTED_DOCUMENTS: Record<InterviewKind, DocumentKind> = {
  job: 'cv',
  university: 'personal_statement',
  investor: 'pitch_deck',
  other: 'cv',
};

export const LQ_ORGANISATION_MAX = 120;
export const LQ_ROLE_MIN = 3;
export const LQ_ROLE_MAX = 300;
export const LQ_NOTES_MAX = 1000;
export const LQ_MAX_DOCUMENTS = 5;
/** One document's text, after it is read. */
export const LQ_DOCUMENT_MAX_CHARS = 20_000;
/** Shortest pasted document worth reading. */
export const LQ_DOCUMENT_MIN_CHARS = 80;

/** What the AI Interviewer takes as its focus and its job description (the site's custom-interview.ts). */
export const INTERVIEWER_FOCUS_MAX = 1500;
export const INTERVIEWER_JOB_MAX = 8000;

/** Files over this size are refused by the site, so the app refuses them first. */
export const DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;

/** PDF, Word, PowerPoint and plain text: the files the site reads. */
export const DOCUMENT_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
];

export function isDocumentFile(name: string): boolean {
  return /\.(pdf|docx|pptx|txt)$/i.test(name.trim());
}

/** Why a picked file can't be sent, in the site's words, or null when it can. */
export function documentFileProblem(name: string, size: number | null | undefined, label: string): string | null {
  if (!isDocumentFile(name)) return `${label} needs to be a PDF, Word, PowerPoint or text file. Or paste the text instead.`;
  if (size != null && size > DOCUMENT_MAX_BYTES) return 'That file is over 5 MB. Export a smaller PDF, or paste the text instead.';
  return null;
}

/** "Your pitch deck": how the site names a document in its messages. */
export function documentLabel(kind: DocumentKind): string {
  return `Your ${DOCUMENT_KINDS[kind].label.toLowerCase()}`;
}

/** "your CV", "the job description": a document in a sentence. */
export function documentPhrase(kind: DocumentKind): string {
  if (kind === 'cv') return 'your CV';
  if (kind === 'job_description') return 'the job description';
  if (kind === 'other') return 'your notes';
  return `your ${DOCUMENT_KINDS[kind].label.toLowerCase()}`;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** A document the student added, as the screen holds it. */
export type HeldDocument = LikelyDocument & { id: string; words: number };

/** "CV, 1,234 words". */
export function documentDetail(doc: Pick<HeldDocument, 'kind' | 'words'>): string {
  return `${DOCUMENT_KINDS[doc.kind].label}, ${doc.words.toLocaleString('en-GB')} ${doc.words === 1 ? 'word' : 'words'}`;
}

/** Pasted text as a document, or why it can't be one yet. */
export function pastedDocument(
  kind: DocumentKind,
  text: string,
): { ok: true; document: Omit<HeldDocument, 'id'> } | { ok: false; error: string } {
  const trimmed = text.trim();
  if (trimmed.length < LQ_DOCUMENT_MIN_CHARS) return { ok: false, error: 'That is too short to ask about. Paste the whole document.' };
  return {
    ok: true,
    document: {
      kind,
      name: `Pasted ${DOCUMENT_KINDS[kind].label.toLowerCase()}`,
      text: trimmed.slice(0, LQ_DOCUMENT_MAX_CHARS),
      words: countWords(trimmed),
    },
  };
}

/** The documents with one more added, unless there are already as many as a run takes. */
export function withDocument(documents: HeldDocument[], document: Omit<HeldDocument, 'id'>, id: string): HeldDocument[] {
  if (documents.length >= LQ_MAX_DOCUMENTS) return documents;
  return [...documents, { ...document, id }];
}

/** No list left today: the site hides its run button then. */
export function quotaUsedUp(quota: AiQuota): boolean {
  return !quota.pass && quota.credits <= 0 && quota.freeLeft <= 0 && quota.quickLeft <= 0;
}

/** A run needs to know what the interview is for. */
export function roleReady(role: string): boolean {
  return role.trim().length >= LQ_ROLE_MIN;
}

/** "Summer analyst at Goldman Sachs". */
export function interviewSubject(role: string, organisation: string): string {
  return [role.trim(), organisation.trim()].filter(Boolean).join(' at ');
}

/** What the screen says while a run works, and which line it is on after `seconds`. */
export function runSteps(research: boolean, subject: string, seconds: number): { steps: string[]; current: number } {
  if (!research) return { steps: ['Writing your questions from the role and your documents'], current: 0 };
  return {
    steps: [
      `Searching the web for ${subject || 'this interview'}`,
      'Reading interview reports, the format and recent news',
      'Writing your questions from the research and your documents',
    ],
    current: seconds < 25 ? 0 : seconds < 50 ? 1 : 2,
  };
}

export const QUESTION_CATEGORIES: QuestionCategory[] = [
  'opening',
  'motivation',
  'documents',
  'knowledge',
  'commercial',
  'behavioural',
  'curveball',
];

/** A category's heading, which depends a little on the kind of interview. */
export function categoryLabel(category: QuestionCategory, kind: InterviewKind): string {
  switch (category) {
    case 'opening':
      return 'Opening questions';
    case 'motivation':
      return kind === 'investor' ? 'Why this, why you, why now' : 'Motivation';
    case 'documents':
      return 'About what you sent';
    case 'knowledge':
      if (kind === 'university') return 'Subject knowledge';
      if (kind === 'investor') return 'Product and technology';
      return 'Technical knowledge';
    case 'commercial':
      if (kind === 'university') return 'Wider reading and current affairs';
      if (kind === 'investor') return 'Market, numbers and competition';
      return 'Commercial awareness and news';
    case 'behavioural':
      return kind === 'investor' ? 'Team and founders' : 'Behavioural and competency';
    case 'curveball':
      return 'Curveballs';
  }
}

export const LIKELIHOOD_LABELS: Record<Likelihood, string> = {
  high: 'Very likely',
  medium: 'Likely',
  low: 'Possible',
};

export const BASIS_LABELS: Record<QuestionBasis, string> = {
  reported: 'Reported by candidates',
  news: 'From recent news',
  documents: 'From what you sent',
  role: 'Standard for this interview',
};

/** Where a question comes from, naming the document when it is drawn from one. */
export function basisLabel(question: Pick<LikelyQuestion, 'basis' | 'document'>): string {
  if (question.basis === 'documents' && question.document) return `From ${documentPhrase(question.document)}`;
  return BASIS_LABELS[question.basis] ?? BASIS_LABELS.role;
}

/** Only a web address is ever a link. */
export function safeHref(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

/** A piece of text with its [n] source markers picked out, for rendering. */
export type CitedPart = { text: string } | { source: number };

/** Splits text on its [n] markers. Numbers outside 1..sourceCount are dropped. */
export function citedParts(text: string, sourceCount: number): CitedPart[] {
  const parts: CitedPart[] = [];
  let last = 0;
  for (const match of text.matchAll(/\s?\[(\d{1,2})\]/g)) {
    const n = Number(match[1]);
    const at = match.index ?? 0;
    if (at > last) parts.push({ text: text.slice(last, at) });
    if (n >= 1 && n <= sourceCount) parts.push({ source: n });
    last = at + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** The sources a question lists that its "why" doesn't already cite. */
export function extraSources(question: Pick<LikelyQuestion, 'why' | 'sources'>, sourceCount: number): number[] {
  const cited = new Set(citedParts(question.why, sourceCount).flatMap((part) => ('source' in part ? [part.source] : [])));
  return question.sources.filter((n) => !cited.has(n) && n >= 1 && n <= sourceCount);
}

/** The questions to prepare first: the very likely ones, reported ones ahead. */
export function prepareFirst(questions: LikelyQuestion[], max = 8): LikelyQuestion[] {
  const rank: Record<QuestionBasis, number> = { reported: 0, documents: 1, news: 2, role: 3 };
  return questions
    .filter((q) => q.likelihood === 'high')
    .map((q, i) => ({ q, i }))
    .sort((a, b) => (rank[a.q.basis] ?? 3) - (rank[b.q.basis] ?? 3) || a.i - b.i)
    .slice(0, max)
    .map(({ q }) => q);
}

export type QuestionGroup = { category: QuestionCategory; label: string; items: LikelyQuestion[]; start: number };

/** The questions grouped as an interviewer moves through them, numbered straight through. */
export function questionGroups(result: Pick<LikelyQuestionsResult, 'questions' | 'kind'>): QuestionGroup[] {
  const groups: QuestionGroup[] = [];
  let start = 1;
  for (const category of QUESTION_CATEGORIES) {
    const items = result.questions.filter((q) => q.category === category);
    if (!items.length) continue;
    groups.push({ category, label: categoryLabel(category, result.kind), items, start });
    start += items.length;
  }
  return groups;
}

/** Whether the list has anything for "What to expect". */
export function hasExpectations(result: Pick<LikelyQuestionsResult, 'format' | 'lookFor' | 'news'>): boolean {
  return Boolean(result.format) || result.lookFor.length > 0 || result.news.length > 0;
}

/** How the list was made: checked against the web, or why it wasn't. */
export function researchLine(
  result: Pick<LikelyQuestionsResult, 'researched' | 'researchNote' | 'searches' | 'consulted' | 'documents'>,
): string {
  if (result.researched) {
    const searches = `${result.searches} ${result.searches === 1 ? 'search' : 'searches'}`;
    const documents = result.documents.length > 0 ? ' and your documents' : '';
    return `Checked against ${result.consulted} web pages in ${searches}, then written from that research${documents}.`;
  }
  return result.researchNote || 'Written from the role and your documents, without a web search.';
}

/**
 * The list as plain text, for the clipboard: grouped as on the screen, with the sources'
 * addresses at the end. The same text the site copies.
 */
export function questionsAsText(result: LikelyQuestionsResult): string {
  const lines: string[] = [result.title, ''];
  if (result.summary) lines.push(result.summary, '');
  let n = 0;
  for (const group of questionGroups(result)) {
    lines.push(group.label.toUpperCase());
    for (const q of group.items) {
      n += 1;
      lines.push(`${n}. ${q.question} (${LIKELIHOOD_LABELS[q.likelihood]})`);
      if (q.why) lines.push(`   Why: ${q.why}`);
      if (q.approach) lines.push(`   How to answer: ${q.approach}`);
      for (const followUp of q.followUps) lines.push(`   Then: ${followUp}`);
    }
    lines.push('');
  }
  if (result.sources.length > 0) {
    lines.push('SOURCES');
    result.sources.forEach((source, i) => lines.push(`[${i + 1}] ${source.title}: ${source.url}`));
  }
  return lines.join('\n').trim();
}

/** What the AI Interviewer is asked to cover when the list is handed to it, as on the site. */
export function interviewerFocus(result: LikelyQuestionsResult, max = INTERVIEWER_FOCUS_MAX): string {
  const subject = [result.role, result.organisation].filter(Boolean).join(' at ');
  let text = `Interview me for ${subject}. Ask the questions most likely to come up, starting with these:`;
  for (const q of prepareFirst(result.questions, 12).concat(result.questions)) {
    const line = ` ${q.question}`;
    if (text.includes(line)) continue;
    if (text.length + line.length > max) break;
    text += line;
  }
  return text.slice(0, max);
}

/** "6 Dec 2026", or "" for a date that can't be read. */
export function formatListDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "30 questions, 6 Dec 2026". */
export function savedDetail(saved: Pick<SavedLikelyQuestions, 'questions' | 'createdAt'>): string {
  const count = `${saved.questions} ${saved.questions === 1 ? 'question' : 'questions'}`;
  const date = formatListDate(saved.createdAt);
  return date ? `${count}, ${date}` : count;
}

/** How far the phone's clock may be from the site's when matching a saved list to a run. */
const CLOCK_SLACK_MS = 5 * 60_000;

/**
 * The list a run saved, found after its connection dropped: the newest saved list that
 * wasn't there when the run started at `startedAt`, and wasn't made well before it (on the
 * website, say). Null when there is none.
 */
export function newSavedList(
  before: string[],
  after: SavedLikelyQuestions[],
  startedAt: number,
): SavedLikelyQuestions | null {
  const known = new Set(before);
  const fresh = after.filter(
    (saved) => !known.has(saved.id) && Date.parse(saved.createdAt) >= startedAt - CLOCK_SLACK_MS,
  );
  if (!fresh.length) return null;
  return fresh.reduce((newest, saved) => (Date.parse(saved.createdAt) > Date.parse(newest.createdAt) ? saved : newest));
}

/** A saved list's id, as the site makes them. */
export function isListId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
